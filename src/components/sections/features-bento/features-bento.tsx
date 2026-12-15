import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface BentoFeatureItem {
  title: string;
  image: string;
  href: string;
  spanClassName: string;
  sizes: string;
}

const BENTO_FEATURES: BentoFeatureItem[] = [
  {
    title: "Architectural Estates",
    image: "/images/estates/canyon-ridge-estate.jpg",
    href: "/properties?type=estate",
    spanClassName:
      "aspect-[4/3] sm:col-span-2 sm:aspect-[16/10] lg:col-span-2 lg:row-span-2 lg:aspect-auto",
    sizes: "(max-width: 1024px) 100vw, 50vw",
  },
  {
    title: "Sunlit Living Galleries",
    image: "/images/estates/limestone-living-gallery.jpg",
    href: "/properties?type=villa",
    spanClassName:
      "aspect-[4/3] sm:aspect-[4/3] lg:col-span-2 lg:row-span-1 lg:aspect-auto",
    sizes: "(max-width: 1024px) 50vw, 50vw",
  },
  {
    title: "Alpine Timber Retreats",
    image: "/images/estates/alpine-timber-retreat.jpg",
    href: "/properties?location=Aspen",
    spanClassName:
      "aspect-[4/3] sm:aspect-[4/3] lg:col-span-1 lg:row-span-1 lg:aspect-auto",
    sizes: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw",
  },
  {
    title: "Private Poolside Grounds",
    image: "/property-built-after.png",
    href: "/properties?type=villa",
    spanClassName:
      "aspect-[4/3] sm:aspect-[4/3] lg:col-span-1 lg:row-span-1 lg:aspect-auto",
    sizes: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw",
  },
  {
    title: "Bespoke Custom Homes",
    image: "/portfolio-custom-homes.jpg",
    href: "/properties?type=estate",
    spanClassName:
      "aspect-[4/3] sm:aspect-[4/3] lg:col-span-2 lg:row-span-1 lg:aspect-auto",
    sizes: "(max-width: 1024px) 50vw, 50vw",
  },
  {
    title: "Urban Townhouses",
    image: "/portfolio-townhouse.jpg",
    href: "/properties?type=townhouse",
    spanClassName:
      "aspect-[4/3] sm:col-span-2 sm:aspect-[16/10] lg:col-span-2 lg:row-span-1 lg:aspect-auto",
    sizes: "(max-width: 1024px) 100vw, 50vw",
  },
];

export function FeaturesBento() {
  return (
    <section
      aria-labelledby="bento-features-heading"
      className="cv-auto w-full px-5 py-16 sm:px-8 sm:py-24 lg:px-14"
    >
      <h2
        id="bento-features-heading"
        className="mb-8 font-heading text-3xl font-normal tracking-tight text-foreground sm:mb-10 sm:text-4xl"
      >
        Signature Spaces
      </h2>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:auto-rows-[230px] lg:grid-cols-4">
        {BENTO_FEATURES.map((item) => (
          <Link
            key={item.title}
            href={item.href}
            className={cn(
              "group relative overflow-hidden rounded-[2px] border border-border/70 bg-[#171716] focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none",
              item.spanClassName
            )}
          >
            <Image
              src={item.image}
              alt={item.title}
              fill
              sizes={item.sizes}
              className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#171716]/80 via-[#171716]/15 to-transparent transition-opacity duration-300 group-hover:opacity-90"
            />
            <h3 className="font-heading absolute inset-x-0 bottom-0 p-5 text-xl font-normal tracking-tight text-[#F1EEE8] sm:p-6 sm:text-2xl">
              {item.title}
            </h3>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default FeaturesBento;
