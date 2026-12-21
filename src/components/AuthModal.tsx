import { ArrowRight, Heart, Loader2, Mail, Package, ShieldCheck, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { errorMessage } from "~/lib/utils";
import { isCustomerAccountsEnabled, signIn } from "~/shopify/requests/auth";

type Props = {
  closeModal: () => void;
};

const benefits = [
  { icon: Package, text: "Track your orders in one place" },
  { icon: Heart, text: "Keep your details ready for next time" },
  { icon: ShieldCheck, text: "No password to remember. We email you a code." },
];

/**
 * Sign-in / sign-up. Both go through Shopify's secure hosted page, where the
 * customer enters a one-time code sent to their email.
 */
export default function AuthModal({ closeModal }: Props) {
  const [email, setEmail] = useState("");
  const [redirecting, setRedirecting] = useState(false);
  const [error, setError] = useState("");
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    emailRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => e.key === "Escape" && closeModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [closeModal]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const value = email.trim();
    if (value && !/^\S+@\S+\.\S+$/.test(value)) {
      setError("Please enter a valid email address.");
      return;
    }

    setRedirecting(true);
    try {
      await signIn({ email: value || undefined });
      // The browser is now leaving for Shopify's sign-in page.
    } catch (err) {
      setError(errorMessage(err));
      setRedirecting(false);
    }
  };

  return (
    <div
      onClick={closeModal}
      className="fixed inset-0 z-99999999 bg-near-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-6 animate-in fade-in"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full sm:max-w-3xl max-h-[92dvh] overflow-y-auto bg-background rounded-t-3xl sm:rounded-none shadow-2xl flex animate-in slide-in-from-bottom-8 sm:zoom-in-95"
      >
        {/* Brand panel (tablet and up) */}
        <div className="hidden sm:flex relative w-[42%] shrink-0">
          <img src="/img/loading-screen.jpg" alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-linear-to-t from-near-black/80 via-near-black/30 to-transparent" />
          <div className="relative mt-auto p-7 text-off-white">
            <img src="/img/koyalashes-logo.svg" alt="" className="w-14 h-auto mb-4" />
            <p className="font-dm-serif text-2xl leading-tight">Elevate your look.</p>
            <p className="text-sm text-off-white/80 mt-1">Wigs and lashes, made to turn heads.</p>
          </div>
        </div>

        <div className="w-full px-6 sm:px-9 pt-4 sm:pt-9 pb-8 sm:pb-9">
          {/* Drag handle on mobile */}
          <div className="sm:hidden mx-auto mb-5 h-1.5 w-12 rounded-full bg-grey" aria-hidden />

          <button
            type="button"
            onClick={closeModal}
            aria-label="Close"
            className="absolute top-4 right-4 w-9 h-9 grid place-content-center rounded-full hover:bg-input transition-colors"
          >
            <X size={20} className="text-near-black" />
          </button>

          <p className="text-xs uppercase tracking-[0.2em] text-primary mb-2">Sharn Anastacia account</p>
          <h2 id="auth-title" className="font-dm-serif text-3xl text-near-black">
            Sign in or create an account
          </h2>
          <p className="text-sm text-muted mt-2">
            Enter your email and we'll send you a one-time code. New here? Your account is created
            automatically.
          </p>

          {isCustomerAccountsEnabled ? (
            <form onSubmit={submit} className="mt-7 flex flex-col gap-4" noValidate>
              <label htmlFor="auth-email" className="flex flex-col gap-2">
                <span className="text-sm text-near-black">Email address</span>
                <span className="flex items-center gap-2.5 border border-input bg-white px-3.5 focus-within:border-primary transition-colors">
                  <Mail size={17} className="text-muted shrink-0" />
                  <input
                    ref={emailRef}
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? "auth-error" : undefined}
                    className="w-full py-3.5 bg-transparent outline-none text-near-black placeholder:text-muted"
                  />
                </span>
              </label>

              {error && (
                <p id="auth-error" role="alert" className="text-sm text-red-600">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={redirecting}
                className="flex items-center justify-center gap-2 bg-primary text-near-black px-6 py-3.5 hover:opacity-90 transition-opacity disabled:opacity-70"
              >
                {redirecting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Taking you to secure sign-in…
                  </>
                ) : (
                  <>
                    Continue
                    <ArrowRight size={18} />
                  </>
                )}
              </button>

              <p className="text-xs text-muted text-center">
                You'll finish signing in on a secure Shopify page, then come straight back here.
              </p>
            </form>
          ) : (
            <p className="mt-7 text-sm text-near-black bg-input/60 px-4 py-3.5">
              Customer accounts are coming soon. You can still shop and check out as a guest.
            </p>
          )}

          <ul className="mt-8 pt-6 border-t border-input flex flex-col gap-3.5">
            {benefits.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-near-black">
                <span className="w-8 h-8 shrink-0 rounded-full bg-primary/15 grid place-content-center">
                  <Icon size={16} className="text-primary" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
