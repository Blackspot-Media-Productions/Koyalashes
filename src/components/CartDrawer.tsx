import { Link, useLocation } from "@tanstack/react-router";
import { useAtomValue } from "jotai";
import { Loader2, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { errorMessage, formatMoney } from "~/lib/utils";
import {
  removeCartItem,
  setDiscountCodes,
  updateCartQuantity,
} from "~/shopify/requests/cart";
import { sizedImage } from "~/lib/product";
import { cartAtom } from "~/store/cart.store";
import Button from "./Button";
import Drawer from "./ui/Drawer";
import TextField from "./ui/TextField";

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function CartDrawer({ open, onClose }: Props) {
  const cart = useAtomValue(cartAtom);
  const { pathname } = useLocation();
  const items = cart?.items ?? [];
  const hasItems = items.length > 0;

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [discountCode, setDiscountCode] = useState("");
  const [discountMessage, setDiscountMessage] = useState("");

  /** Runs one cart change at a time and shows any error in the drawer. */
  const run = async (change: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await change();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const applyDiscount = async (e: FormEvent) => {
    e.preventDefault();
    const code = discountCode.trim();
    if (!code) return;

    setDiscountMessage("");
    await run(async () => {
      const existing = cart?.discountCodes.map((d) => d.code) ?? [];
      const updated = await setDiscountCodes([...new Set([...existing, code])]);
      const applied = updated?.discountCodes.find(
        (d) => d.code.toLowerCase() === code.toLowerCase(),
      );
      if (applied?.applicable) {
        setDiscountCode("");
      } else {
        setDiscountMessage(`"${code}" can't be used with the items in your cart.`);
      }
    });
  };

  const removeDiscount = (code: string) =>
    run(() =>
      setDiscountCodes(
        (cart?.discountCodes ?? []).map((d) => d.code).filter((c) => c !== code),
      ),
    );

  return (
    <Drawer open={open} onClose={onClose} side="right" label="Your cart">
      <div className="h-full flex flex-col">
        <div className="shrink-0 h-20 sm:h-24 px-5 sm:px-8 flex items-center justify-between border-b border-input">
          <h2 className="font-dm-serif text-3xl sm:text-4xl text-near-black flex items-start gap-x-3">
            Your cart
            <span className="text-sm text-muted font-dm-sans mt-2">
              ({cart?.totalQuantity ?? 0})
            </span>
          </h2>
          <button type="button" onClick={onClose} aria-label="Close cart">
            <X size={22} className="text-near-black" />
          </button>
        </div>

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto no-scrollbar px-5 sm:px-8">
          {!hasItems && (
            <p className="text-muted text-center py-12">No items in cart yet.</p>
          )}

          {items.map((item) => {
            const options = item.merchandise.selectedOptions
              .filter((o) => o.value !== "Default Title")
              .map((o) => `${o.name}: ${o.value}`)
              .join(" · ");

            return (
              <div key={item.id} className="w-full py-6 border-b border-input flex gap-x-4">
                {item.merchandise.image && (
                  <img
                    src={sizedImage(item.merchandise.image.url, 240)}
                    alt={item.merchandise.image.altText || item.merchandise.product.title}
                    className="w-20 h-26 sm:w-26 sm:h-33 object-cover shrink-0"
                  />
                )}
                <div className="w-full flex flex-col gap-y-3 min-w-0">
                  <div className="flex justify-between gap-x-4">
                    <div className="flex flex-col gap-y-1 min-w-0">
                      <Link
                        to="/product/$slug"
                        params={{ slug: item.merchandise.product.handle }}
                        search={{}}
                        onClick={onClose}
                        className="hover:underline underline-offset-4"
                      >
                        {item.merchandise.product.title}
                      </Link>
                      {options && <span className="text-sm text-muted">{options}</span>}
                    </div>
                    <p className="shrink-0">{formatMoney(item.cost.totalAmount)}</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="w-27 px-3 h-9 border border-input flex items-center justify-between">
                      <button
                        type="button"
                        disabled={busy || item.quantity <= 1}
                        aria-label="Decrease quantity"
                        onClick={() => run(() => updateCartQuantity(item.id, item.quantity - 1))}
                        className="disabled:text-grey"
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        disabled={busy}
                        aria-label="Increase quantity"
                        onClick={() => run(() => updateCartQuantity(item.id, item.quantity + 1))}
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => run(() => removeCartItem(item.id))}
                      className="text-sm text-near-black underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="shrink-0 border-t border-input px-5 sm:px-8 py-6 bg-background">
          {error && <p className="text-sm text-red-600 mb-3">{error}</p>}

          {hasItems && (
            <div className="border-b border-input pb-5 mb-5">
              <form onSubmit={applyDiscount} className="flex items-end gap-x-3">
                <TextField
                  label="Discount code"
                  id="discount-code"
                  name="discount_code"
                  placeholder="Enter code"
                  value={discountCode}
                  onChange={setDiscountCode}
                />
                <Button
                  type="submit"
                  disabled={busy || discountCode.trim() === ""}
                  className="w-[41%] py-2.75"
                >
                  Apply
                </Button>
              </form>

              {discountMessage && (
                <p className="text-sm text-red-600 mt-2">{discountMessage}</p>
              )}

              {(cart?.discountCodes.length ?? 0) > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {cart?.discountCodes.map((d) => (
                    <span
                      key={d.code}
                      className={`text-sm px-2.5 py-1 flex items-center gap-1.5 border ${
                        d.applicable ? "border-primary" : "border-grey text-muted line-through"
                      }`}
                    >
                      {d.code}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => removeDiscount(d.code)}
                        aria-label={`Remove discount code ${d.code}`}
                      >
                        <X size={14} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between mb-1">
            <p className="text-lg text-near-black">Subtotal</p>
            <p className="text-lg text-near-black flex items-center gap-2">
              {busy && <Loader2 size={16} className="animate-spin" />}
              {formatMoney(cart?.subtotal)}
            </p>
          </div>
          <p className="text-xs text-muted mb-5">Shipping and taxes calculated at checkout.</p>

          <Button
            as="external"
            href={cart?.checkoutUrl ?? ""}
            disabled={!hasItems || busy}
            className="w-full"
          >
            Checkout
          </Button>

          <Button
            as="link"
            to="/products"
            action={(e) => {
              // Already browsing products: keep the current filters and just close.
              if (pathname === "/products") e.preventDefault();
              onClose();
            }}
            className="w-full mt-2 bg-transparent"
          >
            Continue shopping
          </Button>
        </div>
      </div>
    </Drawer>
  );
}
