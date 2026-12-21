import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  Outlet,
  useLocation,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { useEffect } from "react";
import Footer from "~/components/Footer";
import NavigationProgress from "~/components/NavigationProgress";
import Navbar from "~/components/Navbar";
import NotFound from "~/components/NotFound";
import SeoHead from "~/components/SeoHead";
import Toast from "~/components/Toast";
import { ANNOUNCEMENT } from "~/lib/config";
import { collectionsQueryOptions, storeFiltersQueryOptions } from "~/lib/queries";
import { errorMessage } from "~/lib/utils";
import { restoreSession } from "~/shopify/requests/auth";
import { getCart } from "~/shopify/requests/cart";

export interface KRouterContext {
  queryClient: QueryClient;
}

const RootLayout = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scroll({ top: 0, behavior: "smooth" });
  }, [pathname]);

  return (
    // Full-height column so short pages keep the footer at the bottom.
    <div className="min-h-dvh flex flex-col bg-background">
      <SeoHead />
      <NavigationProgress />
      {ANNOUNCEMENT && (
        <p className="bg-near-black text-gold-light text-[11px] sm:text-xs tracking-[0.08em] uppercase text-center px-4 py-2.5">
          {ANNOUNCEMENT}
        </p>
      )}
      {/* The navbar is positioned within this wrapper, below the announcement bar. */}
      <div className="relative flex-1 flex flex-col">
        <Navbar />
        <main className="flex-1">
          <Outlet />
        </main>
      </div>
      <Footer />
      <Toast />
      {import.meta.env.DEV && <TanStackRouterDevtools />}
    </div>
  );
};

/** Shown when the store cannot be reached on first load (Navbar and Footer need its data). */
function RootError({ error, reset }: ErrorComponentProps) {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center gap-4 p-6 text-center bg-background">
      <img src="/img/koyalashes-logo.svg" alt="Sharn Anastacia" className="w-20 h-auto" />
      <h1 className="font-dm-serif text-3xl text-near-black">We couldn't load the store</h1>
      <p className="text-muted max-w-md">{errorMessage(error)}</p>
      <button
        type="button"
        onClick={() => {
          reset();
          window.location.reload();
        }}
        className="bg-primary text-near-black px-6 py-3"
      >
        Try again
      </button>
    </div>
  );
}

export const Route = createRootRouteWithContext<KRouterContext>()({
  // Store-wide data and the signed-in customer load once per visit, before the first page.
  // restoreSession makes no request for visitors who aren't signed in.
  loader: async ({ context }) => {
    // The saved cart isn't needed to show the page: it fills in the cart icon when it arrives.
    void getCart().catch(() => null);
    await Promise.all([
      // A copy saved on an earlier visit is used straight away; if it is out of date,
      // a fresh one is fetched in the background.
      context.queryClient.ensureQueryData({ ...collectionsQueryOptions, revalidateIfStale: true }),
      context.queryClient.ensureQueryData({ ...storeFiltersQueryOptions, revalidateIfStale: true }),
      restoreSession(),
    ]);
  },
  shouldReload: false,

  pendingComponent: () => (
    <div className="w-full h-dvh">
      <img
        src="/img/loading-screen.jpg"
        alt="Loading Sharn Anastacia"
        className="w-full h-full object-cover bg-primary/20"
      />
    </div>
  ),
  pendingMs: 0,

  component: RootLayout,
  errorComponent: RootError,
  notFoundComponent: () => <NotFound />,
});
