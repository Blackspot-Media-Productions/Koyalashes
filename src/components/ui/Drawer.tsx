import { useEffect, type ReactNode } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  side: "left" | "right";
  label: string;
  children: ReactNode;
  /** Tailwind width classes for the panel. */
  widthClassName?: string;
};

/** Slide-in panel with a backdrop. Closes on backdrop click or Escape, and locks page scroll. */
export default function Drawer({
  open,
  onClose,
  side,
  label,
  children,
  widthClassName = "w-full sm:max-w-md",
}: Props) {
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const sideClassName = side === "right" ? "right-0" : "left-0";
  const hiddenTransform = side === "right" ? "translate-x-full" : "-translate-x-full";

  return (
    <div
      className={`fixed inset-0 z-99999 ${open ? "visible" : "invisible"}`}
      aria-hidden={!open}
    >
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-near-black/60 transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={`absolute top-0 ${sideClassName} h-dvh ${widthClassName} bg-background shadow-xl transition-transform duration-300 ${
          open ? "translate-x-0" : hiddenTransform
        }`}
      >
        {children}
      </div>
    </div>
  );
}
