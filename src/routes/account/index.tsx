import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useAtomValue, useSetAtom } from "jotai";
import { ExternalLink, KeyRound, Loader2, LogOut, Mail, Package } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import Button from "~/components/Button";
import PageHeader from "~/components/PageHeader";
import { routeHead } from "~/lib/head";
import { staticPageSeo } from "~/lib/seo";
import TextField from "~/components/ui/TextField";
import { errorMessage, formatMoney } from "~/lib/utils";
import { fetchOrders, updateCustomerName } from "~/shopify/customer-account/api";
import { isCustomerAccountsEnabled, signIn, signOut } from "~/shopify/requests/auth";
import { customerAtom } from "~/store/auth.store";
import { showToast } from "~/store/toast.store";

export const Route = createFileRoute("/account/")({
  head: () => routeHead(staticPageSeo("/account")!),
  component: AccountPage,
});

function Card(props: { title: string; icon: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`bg-white p-6 sm:p-8 ${props.className ?? ""}`}>
      <h2 className="flex items-center gap-3 font-dm-serif text-2xl text-near-black mb-6">
        <span className="w-9 h-9 rounded-full bg-primary/15 grid place-content-center">{props.icon}</span>
        {props.title}
      </h2>
      {props.children}
    </section>
  );
}

function titleCase(value: string | null) {
  return value ? value.toLowerCase().replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()) : "";
}

function SignedOut() {
  const [redirecting, setRedirecting] = useState(false);

  return (
    <section className="kl-container pb-20 flex flex-col items-center gap-5 text-center">
      <p className="text-muted max-w-md">
        {isCustomerAccountsEnabled
          ? "Sign in to see your orders and manage your details."
          : "Customer accounts are coming soon. You can still shop and check out as a guest."}
      </p>
      {isCustomerAccountsEnabled && (
        <Button
          disabled={redirecting}
          action={() => {
            setRedirecting(true);
            signIn({ returnTo: "/account" }).catch(() => setRedirecting(false));
          }}
        >
          {redirecting ? <Loader2 size={18} className="animate-spin" /> : "Sign in"}
        </Button>
      )}
    </section>
  );
}

function ProfileForm() {
  const customer = useAtomValue(customerAtom)!;
  const setCustomer = useSetAtom(customerAtom);
  const [firstName, setFirstName] = useState(customer.firstName);
  const [lastName, setLastName] = useState(customer.lastName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const changed = firstName.trim() !== customer.firstName || lastName.trim() !== customer.lastName;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!firstName.trim()) {
      setError("Please enter your first name.");
      return;
    }
    setSaving(true);
    try {
      const updated = await updateCustomerName({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      });
      setCustomer(updated);
      showToast("Your details have been saved.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <TextField label="First name" id="first-name" name="firstName" value={firstName} onChange={setFirstName} />
        <TextField label="Last name" id="last-name" name="lastName" value={lastName} onChange={setLastName} />
      </div>
      <div className="flex flex-col gap-3">
        <span className="text-sm text-near-black">Email</span>
        <p className="border border-input bg-off-white p-3 text-sm text-muted flex items-center gap-2.5">
          <Mail size={15} />
          {customer.email}
        </p>
        <span className="text-xs text-muted">Your email is how you sign in, so it can't be changed here.</span>
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <Button type="submit" disabled={saving || !changed} className="self-start">
        {saving ? <Loader2 size={18} className="animate-spin" /> : "Save changes"}
      </Button>
    </form>
  );
}

function Orders() {
  const { data: orders = [], isPending, error } = useQuery({
    queryKey: ["customer-orders"],
    queryFn: () => fetchOrders(),
  });

  if (isPending) {
    return (
      <div className="py-8 flex justify-center">
        <Loader2 size={28} className="text-primary animate-spin" />
      </div>
    );
  }
  if (error) return <p className="text-sm text-red-600">{errorMessage(error)}</p>;
  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="text-muted">You haven't placed any orders yet.</p>
        <Button as="link" to="/products" search={{}}>
          Start shopping
        </Button>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-input">
      {orders.map((order) => (
        <li key={order.id} className="py-5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-near-black">
              Order {order.name}
              <span className="text-muted text-sm">
                {" · "}
                {new Date(order.processedAt).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </p>
            <p className="text-sm text-muted truncate">
              {order.items.map((item) => `${item.quantity} × ${item.title}`).join(", ")}
            </p>
            <p className="text-xs text-muted mt-1">
              {[titleCase(order.financialStatus), titleCase(order.fulfillmentStatus)]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <span className="text-near-black">{formatMoney(order.totalPrice)}</span>
            <a
              href={order.statusPageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-primary underline underline-offset-4 flex items-center gap-1"
            >
              View order <ExternalLink size={13} />
            </a>
          </div>
        </li>
      ))}
    </ul>
  );
}

function AccountPage() {
  const customer = useAtomValue(customerAtom);
  const [signingOut, setSigningOut] = useState(false);

  return (
    <div className="w-full bg-background">
      <PageHeader eyebrow="My account" title={customer ? `Hi, ${customer.firstName || customer.displayName}` : "My account"} />

      {!customer ? (
        <SignedOut />
      ) : (
        <div className="kl-container pb-16 lg:pb-24 grid lg:grid-cols-[1fr_1.4fr] gap-6 items-start">
          <div className="flex flex-col gap-6">
            <Card title="Your details" icon={<Mail size={17} className="text-primary" />}>
              <ProfileForm />
            </Card>

            <Card title="Sign-in & security" icon={<KeyRound size={17} className="text-primary" />}>
              <p className="text-sm text-near-black leading-relaxed">
                Sharn Anastacia uses passwordless sign-in. Each time you sign in, we email a one-time code to{" "}
                <span className="font-medium">{customer.email}</span>, so there's no password to remember,
                reset or change.
              </p>
              <button
                type="button"
                disabled={signingOut}
                onClick={async () => {
                  setSigningOut(true);
                  await signOut();
                  showToast("You've been signed out.");
                  setSigningOut(false);
                }}
                className="mt-6 flex items-center gap-2 text-sm text-red-600 hover:underline underline-offset-4"
              >
                {signingOut ? <Loader2 size={15} className="animate-spin" /> : <LogOut size={15} />}
                Sign out
              </button>
            </Card>
          </div>

          <Card title="Order history" icon={<Package size={17} className="text-primary" />}>
            <Orders />
          </Card>
        </div>
      )}
    </div>
  );
}
