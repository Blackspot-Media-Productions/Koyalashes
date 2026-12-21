import { createFileRoute, useRouter } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import PageHeader from "~/components/PageHeader";
import { routeHead } from "~/lib/head";
import { staticPageSeo } from "~/lib/seo";
import { errorMessage } from "~/lib/utils";
import { finishSignIn, signIn } from "~/shopify/requests/auth";
import { showToast } from "~/store/toast.store";

export const Route = createFileRoute("/account/callback")({
  head: () => routeHead(staticPageSeo("/account/callback")!),
  component: SignInCallback,
});

/** Shopify sends customers here after they sign in. */
function SignInCallback() {
  const router = useRouter();
  const [error, setError] = useState("");

  useEffect(() => {
    finishSignIn(new URLSearchParams(window.location.search))
      .then(({ returnTo, customer }) => {
        showToast(
          customer.firstName ? `Welcome back, ${customer.firstName}!` : "You're signed in.",
        );
        // returnTo may carry a query string (e.g. product filters), so replace the URL as-is.
        const safePath = returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : "/";
        router.history.replace(safePath === "/account/callback" ? "/" : safePath);
      })
      .catch((e) => setError(errorMessage(e)));
  }, [router]);

  return (
    <div className="w-full bg-background">
      <PageHeader title={error ? "Sign-in didn't work" : "Signing you in"} />
      <section className="kl-container pb-20 flex flex-col items-center gap-6 text-center">
        {error ? (
          <>
            <p className="text-muted max-w-md">{error}</p>
            <button
              type="button"
              onClick={() => signIn({ returnTo: "/account" }).catch((e) => setError(errorMessage(e)))}
              className="bg-primary text-near-black px-6 py-3.5"
            >
              Try signing in again
            </button>
          </>
        ) : (
          <>
            <Loader2 size={36} className="text-primary animate-spin" />
            <p className="text-muted">One moment while we finish signing you in…</p>
          </>
        )}
      </section>
    </div>
  );
}
