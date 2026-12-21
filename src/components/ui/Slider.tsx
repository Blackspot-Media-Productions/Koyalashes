import { useEffect, useState, type ReactNode } from "react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
  type CarouselOptions,
} from "~/shadcn/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";

type Props<T> = {
  data: T[];
  /** Returns a stable, unique React key for an item (usually its id). */
  itemKey: (item: T) => string;
  render: (item: T) => ReactNode;
  showDots?: boolean;
  carouselOpts?: Partial<CarouselOptions>;
  autoplay?: boolean;
  ciClassName?: string;
  ccClassName?: string;
};

export default function Slider<T>({ showDots = true, autoplay = false, ...props }: Props<T>) {
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);
  const [count, setCount] = useState(0);

  // Created once; useState (not a ref) so it can be read during render.
  const [plugin] = useState(() =>
    Autoplay({
      delay: 5000,
      stopOnInteraction: true,
      stopOnMouseEnter: false,
      active: autoplay,
      jump: false,
    }),
  );

  useEffect(() => {
    if (!api) return;

    const update = () => {
      setCount(api.scrollSnapList().length);
      setCurrent(api.selectedScrollSnap());
    };

    update();
    api.on("select", update);
    api.on("reInit", update);
    return () => {
      api.off("select", update);
      api.off("reInit", update);
    };
  }, [api]);

  return (
    <div className="relative">
      <Carousel
        setApi={setApi}
        opts={{ loop: autoplay, containScroll: "keepSnaps", ...props.carouselOpts }}
        plugins={[plugin]}
        onMouseEnter={plugin.stop}
        onMouseLeave={plugin.reset}
      >
        <CarouselContent className={props.ccClassName}>
          {props.data.map((item) => (
            <CarouselItem key={props.itemKey(item)} className={props.ciClassName}>
              {props.render(item)}
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      {showDots && count > 1 && (
        <div className="absolute bottom-[6vh] left-1/2 -translate-x-1/2 py-2 flex justify-center gap-2">
          {Array.from({ length: count }).map((_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => api?.scrollTo(index)}
              className={`h-2.5 w-2.5 rounded-full transition-colors ${
                index === current ? "bg-primary" : "bg-grey hover:bg-grey/70"
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
