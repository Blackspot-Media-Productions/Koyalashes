import { Link } from "@tanstack/react-router";
import { useStoreFilters } from "~/lib/queries";

type FooterLink = {
  label: string;
  to: string;
  search?: Record<string, string>;
};

const staticGroups: { title: string; links: FooterLink[] }[] = [
  { title: "brand", links: [{ label: "About us", to: "/about" }] },
  {
    title: "support",
    links: [
      { label: "FAQs", to: "/faqs" },
      { label: "Contact us", to: "/contact" },
    ],
  },
  {
    title: "policy",
    links: [
      { label: "Privacy policy", to: "/privacy-policy" },
      { label: "Terms & Conditions", to: "/terms" },
      { label: "Refund policy", to: "/refund-policy" },
    ],
  },
];

export default function Footer() {
  const { categories } = useStoreFilters();

  const groups = [
    staticGroups[0],
    {
      title: "collection",
      links: categories.map((category) => ({
        label: category.label,
        to: "/products",
        search: { productType: category.slug },
      })),
    },
    ...staticGroups.slice(1),
  ];

  return (
    <footer className="w-full bg-near-black px-6 sm:px-12 lg:px-22.5 py-12 lg:py-15 flex flex-col lg:flex-row gap-10 lg:gap-x-24 xl:gap-x-42.5">
      <img
        src="/img/koyalashes-logo.svg"
        alt="Koyalashes"
        className="w-24 lg:w-[15%] lg:max-w-40 h-auto self-start"
      />
      <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-8">
        {groups.map((group) => (
          <div key={group.title} className="space-y-3.25">
            <h2 className="font-dm-serif text-primary text-lg uppercase">{group.title}</h2>
            <div className="flex flex-col gap-y-3.25">
              {group.links.map((link) => (
                <Link
                  key={link.label}
                  to={link.to}
                  search={link.search as never}
                  className="text-off-white hover:underline underline-offset-4"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </footer>
  );
}
