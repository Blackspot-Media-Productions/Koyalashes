import type { ReactNode } from "react";

type Props = {
  title: string;
  /** Small gold label above the title. */
  eyebrow?: string;
  children?: ReactNode;
};

/** Plain text header for inner pages (the navbar sits above it on a solid background). */
export default function PageHeader({ title, eyebrow, children }: Props) {
  return (
    <header className="kl-container pt-10 pb-8 lg:pt-16 lg:pb-12 text-center flex flex-col items-center gap-3">
      {eyebrow && <p className="text-xs tracking-[0.2em] uppercase text-gold-dark">{eyebrow}</p>}
      <h1 className="font-dm-serif text-4xl sm:text-5xl lg:text-6xl text-near-black">{title}</h1>
      {children}
    </header>
  );
}
