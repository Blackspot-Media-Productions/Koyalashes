/**
 * Customer Account API sign-in for a browser-only storefront (OAuth 2.0
 * public client with PKCE). Customers sign in on Shopify's hosted page with
 * their email and a one-time code; there are no passwords.
 *
 * Docs: https://shopify.dev/docs/api/customer
 */
import { env } from "~/lib/env";

const SCOPE = "openid email customer-account-api:full";
const SESSION_KEY = "koya-customer-session";
const PENDING_KEY = "koya-customer-login";
/** Refresh the access token this long before it expires. */
const REFRESH_MARGIN_MS = 60_000;

export const CALLBACK_PATH = "/account/callback";

export class CustomerAuthError extends Error {
  name = "CustomerAuthError";
}

type Session = {
  accessToken: string;
  refreshToken: string | null;
  idToken: string | null;
  expiresAt: number;
};

type PendingLogin = {
  state: string;
  nonce: string;
  codeVerifier: string;
  returnTo: string;
};

type Discovery = {
  authorizationEndpoint: string;
  tokenEndpoint: string;
  endSessionEndpoint: string;
  graphqlEndpoint: string;
};

export const isCustomerAccountsEnabled = Boolean(env.customerAccountClientId);

let discoveryPromise: Promise<Discovery> | null = null;

/** Reads the store's OAuth and GraphQL endpoints from Shopify's discovery documents. */
export function discover(): Promise<Discovery> {
  discoveryPromise ??= (async () => {
    const base = `https://${env.storeDomain}`;
    const [openId, customerApi] = await Promise.all([
      fetch(`${base}/.well-known/openid-configuration`).then((r) => r.json()),
      fetch(`${base}/.well-known/customer-account-api`).then((r) => r.json()),
    ]);
    return {
      authorizationEndpoint: openId.authorization_endpoint,
      tokenEndpoint: openId.token_endpoint,
      endSessionEndpoint: openId.end_session_endpoint,
      graphqlEndpoint: customerApi.graphql_api,
    };
  })().catch((error) => {
    discoveryPromise = null; // allow a retry
    throw error;
  });
  return discoveryPromise;
}

// ---------- PKCE helpers ----------

function randomString(bytes = 32) {
  const values = crypto.getRandomValues(new Uint8Array(bytes));
  return base64Url(values);
}

function base64Url(bytes: Uint8Array) {
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function codeChallenge(verifier: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return base64Url(new Uint8Array(digest));
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
}

// ---------- session storage ----------

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function saveSession(token: {
  access_token: string;
  refresh_token?: string;
  id_token?: string;
  expires_in: number;
}, previous?: Session | null) {
  const session: Session = {
    accessToken: token.access_token,
    refreshToken: token.refresh_token ?? previous?.refreshToken ?? null,
    idToken: token.id_token ?? previous?.idToken ?? null,
    expiresAt: Date.now() + token.expires_in * 1000,
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

export function hasSession() {
  return readSession() !== null;
}

// ---------- flows ----------

async function requestToken(params: Record<string, string>) {
  const { tokenEndpoint } = await discover();
  const response = await fetch(tokenEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env.customerAccountClientId, ...params }),
  });
  if (!response.ok) {
    throw new CustomerAuthError(
      response.status === 401 || response.status === 400
        ? "Sign-in could not be completed. Please try again."
        : "Couldn't reach Shopify to sign you in. Please try again.",
    );
  }
  return response.json();
}

/**
 * Sends the customer to Shopify's sign-in page. New customers get an account
 * created automatically, so this is also "sign up".
 */
export async function startLogin(options: { returnTo?: string; email?: string } = {}) {
  if (!isCustomerAccountsEnabled) {
    throw new CustomerAuthError("Customer accounts aren't available yet.");
  }

  const { authorizationEndpoint } = await discover();
  const pending: PendingLogin = {
    state: randomString(16),
    nonce: randomString(16),
    codeVerifier: randomString(48),
    returnTo: options.returnTo ?? window.location.pathname + window.location.search,
  };
  sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));

  const url = new URL(authorizationEndpoint);
  url.search = new URLSearchParams({
    client_id: env.customerAccountClientId,
    scope: SCOPE,
    response_type: "code",
    redirect_uri: window.location.origin + CALLBACK_PATH,
    state: pending.state,
    nonce: pending.nonce,
    code_challenge: await codeChallenge(pending.codeVerifier),
    code_challenge_method: "S256",
    ...(options.email ? { login_hint: options.email } : {}),
  }).toString();

  window.location.assign(url.toString());
}

let callbackPromise: Promise<string> | null = null;

/**
 * Completes sign-in on the callback page: checks the state, exchanges the code
 * for tokens and returns the path to send the customer back to.
 * Safe to call twice (React StrictMode); the code is only exchanged once.
 */
export function completeLogin(search: URLSearchParams): Promise<string> {
  callbackPromise ??= (async () => {
    const error = search.get("error");
    if (error) {
      throw new CustomerAuthError(
        error === "access_denied" ? "Sign-in was cancelled." : "Sign-in failed. Please try again.",
      );
    }

    const raw = sessionStorage.getItem(PENDING_KEY);
    const pending = raw ? (JSON.parse(raw) as PendingLogin) : null;
    const code = search.get("code");
    if (!pending || !code || search.get("state") !== pending.state) {
      throw new CustomerAuthError("This sign-in link has expired. Please sign in again.");
    }

    const token = await requestToken({
      grant_type: "authorization_code",
      redirect_uri: window.location.origin + CALLBACK_PATH,
      code,
      code_verifier: pending.codeVerifier,
    });

    const claims = token.id_token ? decodeJwtPayload(token.id_token) : null;
    if (claims && claims.nonce !== pending.nonce) {
      throw new CustomerAuthError("Sign-in could not be verified. Please try again.");
    }

    saveSession(token);
    sessionStorage.removeItem(PENDING_KEY);
    return pending.returnTo || "/";
  })();
  return callbackPromise;
}

let refreshPromise: Promise<Session | null> | null = null;

/** Returns a valid access token, refreshing it if needed, or null when signed out. */
export async function getAccessToken(): Promise<string | null> {
  const session = readSession();
  if (!session) return null;
  if (session.expiresAt - REFRESH_MARGIN_MS > Date.now()) return session.accessToken;

  if (!session.refreshToken) {
    clearSession();
    return null;
  }

  refreshPromise ??= requestToken({
    grant_type: "refresh_token",
    refresh_token: session.refreshToken,
  })
    .then((token) => saveSession(token, session))
    .catch(() => {
      clearSession();
      return null;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return (await refreshPromise)?.accessToken ?? null;
}

/** Ends the Shopify session too, then returns to the home page. */
export async function endShopifySession() {
  const session = readSession();
  clearSession();
  if (!session?.idToken) return;

  try {
    const { endSessionEndpoint } = await discover();
    const url = new URL(endSessionEndpoint);
    url.search = new URLSearchParams({
      id_token_hint: session.idToken,
      post_logout_redirect_uri: window.location.origin + "/",
    }).toString();
    window.location.assign(url.toString());
  } catch {
    // Local sign-out already happened; Shopify's session expires on its own.
  }
}
