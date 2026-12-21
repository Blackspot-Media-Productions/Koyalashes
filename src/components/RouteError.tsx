import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { errorMessage } from "~/lib/utils";
import PageHero from "./PageHero";

/** Error state for a single page; the navbar and footer stay usable. */
export default function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();

  return (
    <div className="w-full bg-background">
      <PageHero title="Something went wrong" />
      <section className="kl-container py-16 flex flex-col items-center gap-6 text-center">
        <p className="text-muted max-w-md">{errorMessage(error)}</p>
        <button
          type="button"
          onClick={() => {
            reset();
            router.invalidate();
          }}
          className="bg-primary text-near-black px-6 py-3.5"
        >
          Try again
        </button>
      </section>
    </div>
  );
}
