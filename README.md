# KoyaLashes storefront

A headless Shopify storefront for KoyaLashes, built with React, TanStack Router,
React Query, Jotai and Tailwind CSS. Product, cart and customer data come from
the Shopify Storefront API; checkout happens on Shopify.

## Getting started

Requirements: Node.js 24+ and pnpm.

```bash
pnpm install
cp .env.example .env.local   # then fill in the values
pnpm dev
```

### Environment variables

| Variable | Description |
| --- | --- |
| `VITE_SHOPIFY_STORE_DOMAIN` | Store domain only, e.g. `my-store.myshopify.com` |
| `VITE_SHOPIFY_STOREFRONT_TOKEN` | Public Storefront API access token |
| `VITE_SHOPIFY_API_VERSION` | Storefront API version, e.g. `2026-10` |
| `VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID` | Optional. Customer Account API client ID; sign-in shows as "coming soon" until it is set |

The app stops with a clear error on startup if a required variable is missing.
Vite builds these values into the site, so redeploy after changing them in Vercel.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the dev server |
| `pnpm build` | Type-check and build to `dist/` |
| `pnpm preview` | Serve the production build locally |
| `pnpm lint` | Run ESLint |

## Project structure

```
src/
  app/              Page components (Home, Products, Product)
  components/       Shared UI (Navbar, CartDrawer, ProductCard, ...)
  components/ui/    Low-level UI pieces (Drawer, Slider, TextField, ...)
  hooks/            React hooks
  lib/              Config, env, Shopify client, shared types, query options
  routes/           File-based routes (TanStack Router); routeTree.gen.ts is generated
  shopify/
    queries/        GraphQL query strings
    requests/       Functions that call Shopify and return app types
    types.ts        Raw Storefront API response shapes
    utils.ts        Conversion from Shopify shapes to app types
  store/            Jotai atoms for the cart and logged-in customer
```

## Managing content in Shopify

Most of the site is driven by the Shopify admin:

- **Categories and price filter.** Read from Shopify's product taxonomy. Give
  every product a category (Products > product > Category) so it appears under
  the right filter. Friendly names for categories live in
  `CATEGORY_ALIASES` in `src/lib/config.ts`.
- **Home page hero.** Products in the collection with the handle `featured`.
- **About, FAQs and Contact pages.** Online Store > Pages, with the handles
  `about`, `faqs` and `contact`.
- **Privacy, Terms and Refund pages.** Settings > Policies.

A page or policy that hasn't been created yet shows a "being updated" message.

## Customer accounts

Sign-in uses Shopify's [Customer Account API](https://shopify.dev/docs/api/customer)
as a public client with PKCE. Customers sign in on Shopify's hosted page with
their email and a one-time code, so there are no passwords to reset or change.
New customers get an account automatically.

One-time setup in Shopify admin:

1. Sales channels > Headless > your storefront > Customer Account API > Manage.
2. Under Application setup, choose the **Public** client type and add:
   - Callback URL: `https://<your-domain>/account/callback`
   - JavaScript origin: `https://<your-domain>`
   - Logout URL: `https://<your-domain>/`
3. Copy the client ID into `VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID` (locally and
   in Vercel), then redeploy.

Shopify does not accept `localhost` or `http` URLs. To test sign-in locally, run
the dev server behind an HTTPS tunnel (for example ngrok) and register the
tunnel URL as above.

How it works: `src/shopify/customer-account/auth.ts` handles the OAuth flow and
token refresh (tokens are kept in `localStorage`); `api.ts` calls the Customer
Account API for the profile, name updates and orders. The account page is
`/account`.

## Deploying

The site deploys to Vercel. `vercel.json` rewrites every path to the app so
deep links work. Add the environment variables above under Project Settings >
Environment Variables before deploying.
