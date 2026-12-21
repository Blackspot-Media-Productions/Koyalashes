import { Clock, Lock, RotateCcw, Truck } from "lucide-react";
import { STORE_PROMISES } from "~/lib/config";

const ICONS = { delivery: Truck, dispatch: Clock, returns: RotateCcw, secure: Lock };

/** Store promises that have real details filled in (see STORE_PROMISES in config). */
function activePromises() {
  const promises = STORE_PROMISES.filter((promise) => promise.detail.trim());
  // "Secure checkout" alone looks bare; wait until a real promise is filled in.
  return promises.some((p) => p.icon !== "secure") ? promises : [];
}

/** The strip under the home page hero. */
export function PromiseStrip() {
  const promises = activePromises();
  if (promises.length === 0) return null;
  return (
    <section className="bg-white border-b border-input">
      <ul className="kl-container py-6 lg:py-7 flex flex-wrap gap-x-10 gap-y-5 justify-between">
        {promises.map(({ icon, title, detail }) => {
          const Icon = ICONS[icon];
          return (
            <li key={title} className="flex items-center gap-3.5 flex-[1_1_200px]">
              <Icon size={26} strokeWidth={1.5} className="text-gold-dark shrink-0" aria-hidden />
              <div>
                <p className="text-near-black font-medium">{title}</p>
                <p className="text-sm text-muted">{detail}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The compact row beside "Add to cart". */
export function PromiseRow() {
  const promises = activePromises();
  if (promises.length === 0) return null;
  return (
    <ul className="flex flex-wrap bg-white border border-input divide-x divide-input">
      {promises.map(({ icon, title, detail }) => {
        const Icon = ICONS[icon];
        return (
          <li key={title} className="flex-[1_1_120px] p-3.5 flex items-center gap-2.5 text-xs text-near-black">
            <Icon size={20} strokeWidth={1.5} className="text-gold-dark shrink-0" aria-hidden />
            <span>
              <span className="font-medium">{title}</span>
              <span className="block text-muted">{detail}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
