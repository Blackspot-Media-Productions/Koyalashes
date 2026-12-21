import { useAtom } from "jotai";
import { CheckCircle2, AlertCircle, X } from "lucide-react";
import { useEffect } from "react";
import { toastAtom } from "~/store/toast.store";

const DURATION_MS = 4000;

export default function Toast() {
  const [toast, setToast] = useAtom(toastAtom);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), DURATION_MS);
    return () => clearTimeout(timer);
  }, [toast, setToast]);

  if (!toast) return null;
  const Icon = toast.tone === "success" ? CheckCircle2 : AlertCircle;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed z-999999999 bottom-5 left-1/2 -translate-x-1/2 w-[calc(100%-2.5rem)] max-w-sm bg-near-black text-off-white px-4 py-3.5 flex items-center gap-3 shadow-xl animate-in fade-in slide-in-from-bottom-4"
    >
      <Icon size={20} className={toast.tone === "success" ? "text-primary" : "text-red-400"} />
      <p className="text-sm flex-1">{toast.message}</p>
      <button type="button" onClick={() => setToast(null)} aria-label="Dismiss">
        <X size={16} className="text-grey" />
      </button>
    </div>
  );
}
