import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useAtomValue } from "jotai";
import { Menu, Search, ShoppingBag, User2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { BRAND_NAME } from "~/lib/config";
import { useStoreFilters } from "~/lib/queries";
import { signOut } from "~/shopify/requests/auth";
import { showToast } from "~/store/toast.store";
import { customerAtom } from "~/store/auth.store";
import { cartAtom } from "~/store/cart.store";
import AuthModal from "./AuthModal";
import CartDrawer from "./CartDrawer";
import Drawer from "./ui/Drawer";

function DesktopLinks() {
  const { categories } = useStoreFilters();
  const linkClassName = "py-2.5 hover:underline underline-offset-8 decoration-1";
  return (
    <div className="hidden lg:flex items-center gap-x-8 text-[15px]">
      {categories.map((category) => (
        <Link key={category.slug} to="/products" search={{ productType: category.slug }} className={linkClassName}>
          {category.label}
        </Link>
      ))}
      <Link to="/products" search={{}} className={linkClassName}>
        Shop all
      </Link>
      <Link to="/contact" className={linkClassName}>
        Support
      </Link>
    </div>
  );
}

function SearchBar({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const [text, setText] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    navigate({ to: "/products", search: { q: text.trim() } });
    onClose();
  };

  return (
    <div className="fixed inset-x-0 top-0 z-99999 bg-background shadow-lg">
      <form onSubmit={submit} className="kl-container flex items-center gap-3 py-5">
        <Search size={20} className="text-near-black shrink-0" />
        <input
          autoFocus
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && onClose()}
          placeholder="Search wigs, lashes and more"
          aria-label="Search products"
          className="w-full bg-transparent outline-none text-near-black placeholder:text-muted py-2"
        />
        <button type="button" onClick={onClose} aria-label="Close search">
          <X size={22} className="text-near-black" />
        </button>
      </form>
    </div>
  );
}

function AccountMenu({ onSignIn }: { onSignIn: () => void }) {
  const customer = useAtomValue(customerAtom);
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close when clicking anywhere outside the menu.
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [open]);

  if (!customer) {
    return (
      <button type="button" onClick={onSignIn} aria-label="Sign in" className="p-2.5">
        <User2 size={22} strokeWidth={1.6} />
      </button>
    );
  }

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Account menu"
        aria-expanded={open}
        className="p-2.5"
      >
        <User2 size={22} strokeWidth={1.6} />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-64 text-near-black max-w-[calc(100vw-2rem)] flex flex-col gap-y-2 p-4 bg-white shadow-lg">
          <div className="flex gap-x-3 border-b border-input pb-4">
            <span className="shrink-0 w-9 h-9 bg-grey rounded-full grid place-content-center">
              <User2 size={20} className="text-muted" />
            </span>
            <div className="min-w-0">
              <p className="truncate">{customer.displayName}</p>
              <span className="text-sm text-muted block truncate">{customer.email}</span>
            </div>
          </div>

          <Link
            to="/account"
            onClick={() => setOpen(false)}
            className="rounded text-sm text-near-black hover:bg-input py-1.5 px-3"
          >
            My account &amp; orders
          </Link>
          <button
            type="button"
            disabled={loggingOut}
            onClick={async () => {
              setLoggingOut(true);
              await signOut();
              showToast("You’ve been signed out.");
              setLoggingOut(false);
              setOpen(false);
            }}
            className="rounded text-red-500 text-sm text-left hover:bg-red-100 py-1.5 px-3"
          >
            {loggingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      )}
    </div>
  );
}

function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { categories } = useStoreFilters();
  const linkClassName = "block py-3 border-b border-input text-near-black";

  return (
    <Drawer open={open} onClose={onClose} side="left" label="Menu" widthClassName="w-[85%] max-w-sm">
      <div className="h-full flex flex-col px-6">
        <div className="h-20 flex items-center justify-between border-b border-input">
          <span className="font-dm-serif text-2xl text-near-black">Menu</span>
          <button type="button" onClick={onClose} aria-label="Close menu">
            <X size={22} className="text-near-black" />
          </button>
        </div>

        <nav className="flex flex-col py-4 font-dm-serif text-xl">
          <Link to="/products" search={{}} onClick={onClose} className={linkClassName}>
            All products
          </Link>
          {categories.map((category) => (
            <Link
              key={category.slug}
              to="/products"
              search={{ productType: category.slug }}
              onClick={onClose}
              className={`${linkClassName} pl-4 font-dm-sans text-base`}
            >
              {category.label}
            </Link>
          ))}
          <Link to="/about" onClick={onClose} className={linkClassName}>
            About us
          </Link>
          <Link to="/contact" onClick={onClose} className={linkClassName}>
            Support
          </Link>
          <Link to="/account" onClick={onClose} className={linkClassName}>
            My account
          </Link>
        </nav>
      </div>
    </Drawer>
  );
}

export default function Navbar() {
  const customer = useAtomValue(customerAtom);
  const cart = useAtomValue(cartAtom);
  const cartCount = cart?.totalQuantity ?? 0;

  const [showCart, setShowCart] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const closeCart = useCallback(() => setShowCart(false), []);
  const closeMenu = useCallback(() => setShowMenu(false), []);
  const closeAuthModal = useCallback(() => setShowAuthModal(false), []);

  // Open the cart when something is added (not on the first load).
  const previousCount = useRef(cartCount);
  useEffect(() => {
    if (cartCount > previousCount.current) setShowCart(true);
    previousCount.current = cartCount;
  }, [cartCount]);

  // Close the sign-in modal once the customer is signed in.
  if (customer && showAuthModal) setShowAuthModal(false);

  // On the home page the navbar floats over the hero photo; elsewhere it is a solid bar.
  const { pathname } = useLocation();
  const overlay = pathname === "/";

  return (
    <>
      <nav
        className={
          overlay
            ? "absolute inset-x-0 top-0 z-999 text-off-white"
            : "relative z-999 bg-background border-b border-input text-near-black"
        }
      >
        <div className={`kl-container grid grid-cols-[1fr_auto_1fr] items-center ${overlay ? "py-3 lg:py-6" : "py-2.5 lg:py-3"}`}>
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => setShowMenu(true)}
              aria-label="Open menu"
              className="lg:hidden p-2.5 -ml-2.5"
            >
              <Menu size={24} strokeWidth={1.6} />
            </button>
            <DesktopLinks />
          </div>

          <Link to="/" className="justify-self-center" aria-label={`${BRAND_NAME} home`}>
            <img
              src="/img/koyalashes-logo.svg"
              alt={BRAND_NAME}
              width={102}
              height={97}
              className={overlay ? "w-14 sm:w-18 lg:w-22 h-auto" : "w-12 lg:w-16 h-auto"}
            />
          </Link>

          <div className="flex items-center justify-end gap-x-1 sm:gap-x-2 -mr-2.5">
            <button type="button" onClick={() => setShowSearch(true)} aria-label="Search" className="p-2.5">
              <Search size={22} strokeWidth={1.6} />
            </button>
            <div className="hidden sm:block">
              <AccountMenu onSignIn={() => setShowAuthModal(true)} />
            </div>
            <button
              type="button"
              onClick={() => setShowCart(true)}
              aria-label={`Open cart, ${cartCount} items`}
              className="relative p-2.5"
            >
              <ShoppingBag size={22} strokeWidth={1.6} />
              {cartCount > 0 && (
                <span className="absolute top-0.5 right-0 min-w-4.5 h-4.5 px-1 rounded-full bg-primary text-near-black text-[11px] font-medium grid place-content-center">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </nav>

      {showSearch && <SearchBar onClose={() => setShowSearch(false)} />}
      {!customer && showAuthModal && <AuthModal closeModal={closeAuthModal} />}
      <MobileMenu open={showMenu} onClose={closeMenu} />
      <CartDrawer open={showCart} onClose={closeCart} />
    </>
  );
}
