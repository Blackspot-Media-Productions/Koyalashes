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
import Navbar from "~/components/Navbar";
import NotFound from "~/components/NotFound";
import Toast from "~/components/Toast";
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
    <>
      <Navbar />
      <main>
        <Outlet />
      </main>
      <Footer />
      <Toast />
      {import.meta.env.DEV && <TanStackRouterDevtools />}
    </>
  );
};

/** Shown when the store cannot be reached on first load (Navbar and Footer need its data). */
function RootError({ error, reset }: ErrorComponentProps) {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center gap-4 p-6 text-center bg-background">
      <img src="/img/koyalashes-logo.svg" alt="Koyalashes" className="w-20 h-auto" />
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
  // Store-wide data, the saved cart and the logged-in customer load once per visit.
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(collectionsQueryOptions),
      context.queryClient.ensureQueryData(storeFiltersQueryOptions),
      getCart().catch(() => null),
      restoreSession(),
    ]);
  },
  shouldReload: false,

  pendingComponent: () => (
    <div className="w-full h-dvh">
      <img
        src="/img/loading-screen.jpg"
        alt="Loading Koyalashes"
        className="w-full h-full object-cover bg-primary/20"
      />
    </div>
  ),
  pendingMs: 0,

  component: RootLayout,
  errorComponent: RootError,
  notFoundComponent: () => <NotFound />,
});
