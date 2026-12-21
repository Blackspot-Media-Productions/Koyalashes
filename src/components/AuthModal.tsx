import { Loader2, XCircle } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { errorMessage } from "~/lib/utils";
import { createCustomer, loginCustomer } from "~/shopify/requests/auth";
import Button from "./Button";
import TextField from "./ui/TextField";

type Props = {
  closeModal: () => void;
};

type Tab = "login" | "signup";

function formValue(form: FormData, key: string) {
  return ((form.get(key) as string | null) ?? "").trim();
}

export default function AuthModal({ closeModal }: Props) {
  const [tab, setTab] = useState<Tab>("login");
  const [acceptsMarketing, setAcceptsMarketing] = useState(false);
  const [inProgress, setInProgress] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => e.key === "Escape" && closeModal();
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeModal]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    const form = new FormData(e.currentTarget);
    const email = formValue(form, "email");
    const password = (form.get("password") as string | null) ?? "";
    const firstName = formValue(form, "firstName");
    const lastName = formValue(form, "lastName");

    const missing =
      !email || !password || (tab === "signup" && (!firstName || !lastName));
    if (missing) {
      setError("Please fill in all the fields.");
      return;
    }

    setInProgress(true);
    try {
      if (tab === "login") {
        await loginCustomer({ email, password });
      } else {
        await createCustomer({ email, password, firstName, lastName, acceptsMarketing });
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setInProgress(false);
    }
  };

  return (
    <div
      onClick={closeModal}
      className="w-full h-dvh bg-near-black/20 backdrop-blur-md fixed top-0 left-0 z-99999999 flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={tab === "login" ? "Sign in" : "Create an account"}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-white py-5 px-5 sm:px-6 rounded-2xl"
      >
        <div className="mb-8 flex items-center justify-between">
          <div className="w-fit flex border border-input p-1.5">
            {(["login", "signup"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setTab(option);
                  setError("");
                }}
                className={`w-22 sm:w-24 py-1.5 grid place-content-center ${
                  tab === option ? "bg-input" : "bg-white"
                }`}
              >
                <span className="text-sm">{option === "login" ? "Login" : "Sign up"}</span>
              </button>
            ))}
          </div>

          <button type="button" onClick={closeModal} aria-label="Close">
            <XCircle size={22} className="text-primary" />
          </button>
        </div>

        <h2 className="font-dm-serif text-xl">
          {tab === "login" ? "Sign in to continue" : "Create a new account"}
        </h2>
        <p className="text-sm text-muted">
          {tab === "login"
            ? "Enter your login details to continue."
            : "Fill in the form below to proceed."}
        </p>

        {error && <p className="text-red-600 text-sm mt-3">{error}</p>}

        <form key={tab} onSubmit={submit} className="mt-6 flex flex-col gap-y-4">
          {tab === "signup" && (
            <div className="flex flex-col sm:flex-row gap-4">
              <TextField id="first-name" name="firstName" placeholder="First name" />
              <TextField id="last-name" name="lastName" placeholder="Last name" />
            </div>
          )}
          <TextField type="email" id="email" name="email" placeholder="Email address" />
          <TextField type="password" id="password" name="password" placeholder="Password" />

          {tab === "signup" && (
            <div className="flex items-center gap-x-2">
              <input
                type="checkbox"
                id="accept-marketing"
                name="acceptsMarketing"
                className="accent-primary"
                checked={acceptsMarketing}
                onChange={(e) => setAcceptsMarketing(e.target.checked)}
              />
              <label htmlFor="accept-marketing" className="text-sm text-muted">
                Send me updates, discounts, and news via email.
              </label>
            </div>
          )}

          <Button type="submit" disabled={inProgress}>
            {inProgress ? (
              <Loader2 size={19} className="animate-spin" />
            ) : tab === "login" ? (
              "Sign in"
            ) : (
              "Create account"
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
