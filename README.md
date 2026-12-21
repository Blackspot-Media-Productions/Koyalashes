# Sharn Anastacia storefront

A headless Shopify storefront for Sharn Anastacia, built with React, TanStack Router,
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
| `pnpm typecheck` | Type-check the app, the Vercel function and the tests |
| `pnpm test` | Run the unit tests (Vitest) |
| `pnpm tunnel` | Open an ngrok HTTPS tunnel to the dev server |

GitHub Actions (`.github/workflows/ci.yml`) runs lint, type-check, tests and
build on every push to `main` and every pull request.

TypeScript is pinned to 6.0 because typescript-eslint does not support
TypeScript 7 yet (it supports `<6.1`). Move to 7 once it does.

## Project structure

```
api/
  seo.ts            Vercel function: page <head> tags, robots.txt, sitemap.xml
tests/              Tests for the Vercel function
src/
  app/              Page components (Home, Products, Product)
  components/       Shared UI (Navbar, CartDrawer, ProductCard, ...)
  components/ui/    Low-level UI pieces (Drawer, Slider, TextField, ...)
  hooks/            React hooks
  lib/              Config, env, Shopify client, shared types, query options,
                    SEO (seo.ts, shared with the Vercel function)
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
- **Home page category tabs.** "Explore our collections" has a tab per category.
  The chosen tab sets all three sections below it:
  - **Collections:** up to three collections holding that category's products,
    the ones with most of them first (`featured` and `best-sellers` are left
    out). A category with no collections shows three of its products instead.
  - **Our favourites:** that category's best sellers, then its newest products,
    in-stock products first.
  - **Spotlight:** an in-stock product from that category in `featured`, else
    any in-stock product from it.

  A product only counts towards a category once it has that category in Shopify.
- **Badges.** "Sold out", then "Best seller" (in `best-sellers`), then "New"
  (published in the last 30 days, set by `NEW_PRODUCT_DAYS`).
- **About, FAQs and Contact pages.** Online Store > Pages, with the handles
  `about`, `faqs` and `contact`.
- **Privacy, Terms and Refund pages.** Settings > Policies.

A page or policy that hasn't been created yet shows a "being updated" message.

## Site settings

These live in `src/lib/config.ts`. Anything left empty stays hidden, so the
site never shows a made-up promise.

| Setting | What it does |
| --- | --- |
| `BRAND_NAME`, `BRAND_TAGLINE` | Shop name and the footer tagline. |
| `ANNOUNCEMENT` | Text for the thin bar above the navbar, e.g. a delivery offer. Empty hides the bar. |
| `STORE_PROMISES` | The delivery, dispatch and returns promises under the home hero and beside "Add to cart". Fill in each `detail` (e.g. "Free over £50") to show it. The strip appears once at least one besides "Secure checkout" is filled in. |
| `SOCIAL_LINKS` | Instagram, TikTok and email. Filled-in links show as icons in the footer; an Instagram link also adds an Instagram section to the home page. |
| `CATEGORY_ALIASES` | Friendly names, home page photos and short descriptions for each Shopify category. |

The logo file is still `public/img/koyalashes-logo.svg`. Replace that file
(keeping the name, or updating the references) when the new logo is ready.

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

Shopify does not accept `localhost` or `http` URLs, so test sign-in locally
through an ngrok HTTPS tunnel (see below).

### Local development with ngrok

1. Install ngrok and connect your account once:
   `ngrok config add-authtoken <token from dashboard.ngrok.com>`.
2. Run `pnpm dev` in one terminal and `pnpm tunnel` in another.
3. Open the `https://….ngrok-free.dev` address ngrok prints. Free accounts get
   one fixed domain, so it stays the same every time. On the first visit, click
   "Visit Site" on ngrok's warning page.
4. Register that domain in Shopify admin once, in addition to the production
   domain (Shopify allows several): callback `https://<ngrok-domain>/account/callback`,
   JavaScript origin `https://<ngrok-domain>`, logout `https://<ngrok-domain>/`.

`vite.config.ts` already allows ngrok domains. Pages load more slowly through
the tunnel because Vite serves many small files in development; use plain
`localhost:5173` for anything that doesn't need sign-in.

How it works: `src/shopify/customer-account/auth.ts` handles the OAuth flow and
token refresh (tokens are kept in `localStorage`); `api.ts` calls the Customer
Account API for the profile, name updates and orders. The account page is
`/account`.

## SEO

Every page has its own title, description, social preview (Open Graph and
Twitter tags), canonical URL and, for products, schema.org `Product` data.
Titles and descriptions come from `src/lib/seo.ts`; product and page details
come from Shopify, so a better product description in Shopify admin also
gives a better search snippet.

- **In the browser**, each route's `head` option feeds `SeoHead`, which updates
  the tags as people navigate.
- **On Vercel**, `api/seo.ts` serves each page's HTML with those tags already
  in it, because link previews (WhatsApp, Instagram, iMessage) and some
  crawlers never run JavaScript. It also returns real 404s for missing pages
  and serves `/robots.txt` and `/sitemap.xml` (every product, from Shopify).
  Responses are cached at Vercel's edge for 5 minutes. If Shopify can't be
  reached, pages still load with the default tags.

The page content itself still renders in the browser. Google runs JavaScript
and indexes it; full server rendering would mean moving to TanStack Start.

After the first deploy, submit `https://<your-domain>/sitemap.xml` in Google
Search Console.

## Deploying

The site deploys to Vercel. Add the environment variables above under Project
Settings > Environment Variables before deploying. The Vercel function reads
the same `VITE_SHOPIFY_*` variables at runtime.

`vercel.json` sends page requests to `api/seo.ts` (built files under `/assets`
and `/img` are served directly) and bundles `dist/index.html` with the
function. Check a preview deployment before promoting it to production:

- open a product page and use "View page source": the `<title>` and `og:`
  tags should name the product
- `/robots.txt` and `/sitemap.xml` load
- a made-up URL shows the not-found page

If preview deployments use Vercel Authentication and the function can't read
`dist/index.html`, turn on "Protection Bypass for Automation" so it can fetch
the page instead.
