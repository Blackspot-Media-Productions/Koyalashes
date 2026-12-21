import PageHero from "./PageHero";
import Button from "./Button";

type Props = {
  title?: string;
  message?: string;
};

export default function NotFound({
  title = "Page not found",
  message = "The page you're looking for doesn't exist or has moved.",
}: Props) {
  return (
    <div className="w-full bg-background">
      <PageHero title={title} />
      <section className="kl-container py-16 flex flex-col items-center gap-6 text-center">
        <p className="text-muted max-w-md">{message}</p>
        <Button as="link" to="/products" search={{}}>
          Browse products
        </Button>
      </section>
    </div>
  );
}
