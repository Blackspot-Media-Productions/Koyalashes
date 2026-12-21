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

The app stops with a clear error on startup if a required variable is missing.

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

## Deploying

The site deploys to Vercel. `vercel.json` rewrites every path to the app so
deep links work. Add the environment variables above under Project Settings >
Environment Variables before deploying.
