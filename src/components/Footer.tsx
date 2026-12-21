import { Link } from "@tanstack/react-router";
import { Mail } from "lucide-react";
import type { ReactNode } from "react";
import { BRAND_NAME, BRAND_TAGLINE, SOCIAL_LINKS } from "~/lib/config";
import { useStoreFilters } from "~/lib/queries";

type FooterLink = { label: string; to: string; search?: Record<string, string> };

function InstagramIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.8" />
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M14 3v11a4 4 0 1 1-4-4" />
      <path d="M14 3c.5 2.5 2.5 4.5 5 5" />
    </svg>
  );
}

function SocialLink({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target={href.startsWith("mailto:") ? undefined : "_blank"}
      rel="noopener noreferrer"
      aria-label={label}
      className="w-11 h-11 rounded-full border border-off-white/30 grid place-content-center text-off-white hover:border-gold-light hover:text-gold-light transition-colors"
    >
      {children}
    </a>
  );
}

export default function Footer() {
  const { categories } = useStoreFilters();

  const groups: { title: string; links: FooterLink[] }[] = [
    {
      title: "Shop",
      links: [
        ...categories.map((c) => ({ label: c.label, to: "/products", search: { productType: c.slug } })),
        { label: "New in", to: "/products", search: { sortBy: "newest" } },
        { label: "Shop all", to: "/products", search: {} },
      ],
    },
    {
      title: "Help",
      links: [
        { label: "Contact us", to: "/contact" },
        { label: "FAQs", to: "/faqs" },
        { label: "Refund policy", to: "/refund-policy" },
        { label: "My account", to: "/account" },
      ],
    },
    {
      title: "About",
      links: [
        { label: "Our story", to: "/about" },
        { label: "Privacy policy", to: "/privacy-policy" },
        { label: "Terms & conditions", to: "/terms" },
      ],
    },
  ];

  const socials = [
    SOCIAL_LINKS.instagram && { href: SOCIAL_LINKS.instagram, label: "Instagram", icon: <InstagramIcon /> },
    SOCIAL_LINKS.tiktok && { href: SOCIAL_LINKS.tiktok, label: "TikTok", icon: <TikTokIcon /> },
    SOCIAL_LINKS.email && { href: `mailto:${SOCIAL_LINKS.email}`, label: "Email us", icon: <Mail size={18} strokeWidth={1.6} /> },
  ].filter(Boolean) as { href: string; label: string; icon: ReactNode }[];

  return (
    <footer className="w-full bg-[#0b0b0b] text-off-white">
      <div className="kl-container pt-14 lg:pt-18 pb-8 flex flex-col lg:flex-row gap-12">
        <div className="lg:w-[32%] flex flex-col gap-5">
          <img src="/img/koyalashes-logo.svg" alt={BRAND_NAME} className="w-20 lg:w-24 h-auto" />
          <p className="text-off-white/70 max-w-72">{BRAND_TAGLINE}</p>
          {socials.length > 0 && (
            <div className="flex gap-2.5">
              {socials.map((social) => (
                <SocialLink key={social.label} href={social.href} label={social.label}>
                  {social.icon}
                </SocialLink>
              ))}
            </div>
          )}
        </div>

        <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-10">
          {groups.map((group) => (
            <div key={group.title} className="flex flex-col gap-3.5">
              <h2 className="text-xs tracking-[0.16em] uppercase text-gold-light">{group.title}</h2>
              {group.links.map((link) => (
                <Link
                  key={link.label}
                  to={link.to}
                  search={link.search as never}
                  className="text-off-white hover:underline underline-offset-4 w-fit"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="kl-container py-6 border-t border-off-white/15 text-sm text-off-white/60">
        © {new Date().getFullYear()} {BRAND_NAME}. All rights reserved.
      </div>
    </footer>
  );
}
