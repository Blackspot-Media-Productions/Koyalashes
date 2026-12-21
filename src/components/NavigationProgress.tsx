import { useRouterState } from "@tanstack/react-router";

/** A thin gold bar at the top of the screen while the next page loads. */
export default function NavigationProgress() {
  const loading = useRouterState({ select: (s) => s.status === "pending" });
  if (!loading) return null;
  return (
    // Fades in after 150ms, so pages that open almost instantly don't flash it.
    <div
      role="progressbar"
      aria-label="Loading page"
      className="fixed inset-x-0 top-0 z-1000 h-0.75 overflow-hidden opacity-0 animate-[nav-progress-show_0s_150ms_forwards]"
    >
      <div className="h-full w-1/3 bg-primary animate-[nav-progress_1.1s_ease-in-out_infinite] motion-reduce:animate-none motion-reduce:w-full" />
    </div>
  );
}
