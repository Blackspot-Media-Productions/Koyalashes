type Props = {
  title?: string;
  /** Tailwind height classes; the navbar overlays the top of this banner. */
  className?: string;
};

/** Image banner at the top of inner pages; gives the white navbar a dark background. */
export default function PageHero({ title, className = "h-44 sm:h-52" }: Props) {
  return (
    <section className={`relative ${className}`}>
      <img
        src="/img/hero-image.jpg"
        alt=""
        className="bg-muted w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-black/40">
        {title && (
          <div className="kl-container h-full flex flex-col items-center justify-end">
            <h1 className="text-off-white text-3xl sm:text-4xl lg:text-5xl font-dm-serif mb-10 lg:mb-16 text-center">
              {title}
            </h1>
          </div>
        )}
      </div>
    </section>
  );
}
