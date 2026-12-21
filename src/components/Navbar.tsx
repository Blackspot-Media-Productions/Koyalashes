import { Link, useNavigate } from "@tanstack/react-router";
import { useAtomValue } from "jotai";
import { ChevronDown, Menu, Search, ShoppingBag, User2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useStoreFilters } from "~/lib/queries";
import { signOut } from "~/shopify/requests/auth";
import { showToast } from "~/store/toast.store";
import { customerAtom } from "~/store/auth.store";
import { cartAtom } from "~/store/cart.store";
import AuthModal from "./AuthModal";
import CartDrawer from "./CartDrawer";
import Drawer from "./ui/Drawer";

function ProductsDropdown() {
  const { categories } = useStoreFilters();

  return (
    <div className="relative group">
      <div className="flex items-center gap-2.5 py-2.5 cursor-pointer">
        <Link to="/products" search={{}}>
          Products
        </Link>
        <ChevronDown size={20} />
      </div>

      <div className="hidden min-w-full w-max absolute bg-primary left-0 group-hover:flex group-focus-within:flex flex-col gap-y-2 px-3 py-2">
        {categories.map((category) => (
          <Link
            key={category.slug}
            to="/products"
            search={{ productType: category.slug }}
            className="font-dm-sans hover:underline underline-offset-4 text-near-black"
          >
            {category.label}
          </Link>
        ))}
      </div>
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
      <button type="button" onClick={onSignIn} aria-label="Sign in" className="pt-1">
        <User2 size={24} className="text-off-white" />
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
        className="pt-1"
      >
        <User2 size={24} className="text-off-white" />
      </button>

      {open && (
        <div className="absolute right-0 mt-4 w-64 max-w-[calc(100vw-2rem)] flex flex-col gap-y-2 p-4 bg-white shadow-lg">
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

  // Close the sign-in modal once the customer is logged in.
  useEffect(() => {
    if (customer) setShowAuthModal(false);
  }, [customer]);

  const cartButton = (
    <button
      type="button"
      onClick={() => setShowCart(true)}
      aria-label={`Open cart, ${cartCount} items`}
      className="relative pt-1"
    >
      <ShoppingBag size={24} className="text-off-white" />
      {cartCount > 0 && (
        <span className="absolute -top-1 -right-2 min-w-5 h-5 px-1 rounded-full bg-primary text-near-black text-xs grid place-content-center">
          {cartCount}
        </span>
      )}
    </button>
  );

  return (
    <>
      <nav className="absolute z-999 top-0 left-1/2 -translate-x-1/2 kl-container grid grid-cols-3 items-center py-4 lg:py-9">
        {/* Left: menu button on mobile, links on desktop */}
        <div className="flex items-center gap-x-5 font-dm-serif text-off-white">
          <button
            type="button"
            onClick={() => setShowMenu(true)}
            aria-label="Open menu"
            className="lg:hidden"
          >
            <Menu size={26} />
          </button>
          <div className="hidden lg:flex items-center gap-x-5">
            <ProductsDropdown />
            <Link to="/contact" className="py-2.5">
              Support
            </Link>
            <button type="button" onClick={() => setShowCart(true)} className="py-2.5">
              Cart{cartCount > 0 ? ` (${cartCount})` : ""}
            </button>
          </div>
        </div>

        {/* Logo */}
        <Link to="/" className="justify-self-center">
          <img
            src="/img/koyalashes-logo.svg"
            alt="Koyalashes home"
            width={102}
            height={97}
            className="w-16 h-auto sm:w-20 lg:w-25.5"
          />
        </Link>

        {/* Actions */}
        <div className="flex items-center justify-end gap-x-4 sm:gap-x-6">
          <button type="button" onClick={() => setShowSearch(true)} aria-label="Search" className="pt-1">
            <Search size={24} className="text-off-white" />
          </button>
          <AccountMenu onSignIn={() => setShowAuthModal(true)} />
          <div className="lg:hidden">{cartButton}</div>
        </div>
      </nav>

      {showSearch && <SearchBar onClose={() => setShowSearch(false)} />}
      {!customer && showAuthModal && <AuthModal closeModal={closeAuthModal} />}
      <MobileMenu open={showMenu} onClose={closeMenu} />
      <CartDrawer open={showCart} onClose={closeCart} />
    </>
  );
}
