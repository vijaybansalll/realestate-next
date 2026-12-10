"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { Grid3x3, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PropertyGridGalleryProps {
  images: string[];
  title: string;
  className?: string;
}

export function PropertyGridGallery({
  images = [],
  title,
  className,
}: PropertyGridGalleryProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  // Deliberate 3-photo architectural composition on the page; full filmstrip inside lightbox
  const displayImages =
    images.length > 0 ? images : ["/images/canadian-wooden-house.jpg"];
  const mosaicImages = displayImages.slice(0, 3);

  const openLightbox = (index: number) => {
    setActiveIdx(index);
    setLightboxOpen(true);
  };

  const closeLightbox = useCallback(() => {
    setLightboxOpen(false);
  }, []);

  const nextImage = useCallback(() => {
    setActiveIdx((prev) => (prev + 1) % displayImages.length);
  }, [displayImages.length]);

  const prevImage = useCallback(() => {
    setActiveIdx(
      (prev) => (prev - 1 + displayImages.length) % displayImages.length
    );
  }, [displayImages.length]);

  // Keyboard navigation for lightbox
  useEffect(() => {
    if (!lightboxOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight") nextImage();
      if (e.key === "ArrowLeft") prevImage();
    };

    window.addEventListener("keydown", handleKeyDown);
    // Prevent background scrolling while modal is open
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [lightboxOpen, closeLightbox, nextImage, prevImage]);

  return (
    <section
      tabIndex={0}
      aria-label={`${title} image gallery. Use left and right arrow keys to browse photos.`}
      onKeyDown={(e) => {
        if (lightboxOpen) return;
        if (e.key === "ArrowRight") {
          e.preventDefault();
          nextImage();
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          prevImage();
        }
      }}
      className={cn(
        "relative w-full select-none focus:outline-none",
        className
      )}
    >
      {/* Deliberate 3-Photo Editorial Gallery Grid (near-square corners, zero overlays) */}
      <div className="grid grid-cols-1 md:h-[min(66vw,760px)] md:grid-cols-3 md:gap-px">
        <div
          onClick={() => openLightbox(activeIdx)}
          className={cn(
            "group relative aspect-[4/3] w-full cursor-pointer overflow-hidden bg-muted md:aspect-auto md:h-full",
            mosaicImages.length > 1 ? "md:col-span-2" : "md:col-span-3"
          )}
        >
          <Image
            src={displayImages[activeIdx] || mosaicImages[0]}
            alt={`${title} - Photo ${activeIdx + 1}`}
            fill
            priority
            unoptimized={
              (displayImages[activeIdx] || mosaicImages[0]).startsWith("data:") ||
              (displayImages[activeIdx] || mosaicImages[0]).startsWith("blob:")
            }
            sizes="(max-width: 768px) 100vw, 66vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
            draggable={false}
          />
        </div>

        {mosaicImages.length > 1 && (
          <div className="hidden h-full grid-rows-2 gap-px md:grid">
            {mosaicImages.slice(1, 3).map((imgUrl, i) => {
              const actualIndex = i + 1;
              return (
                <div
                  key={`${imgUrl}-${actualIndex}`}
                  onClick={() => openLightbox(actualIndex)}
                  className="group relative h-full w-full cursor-pointer overflow-hidden bg-muted"
                >
                  <Image
                    src={imgUrl}
                    alt={`${title} - View ${actualIndex + 1}`}
                    fill
                    unoptimized={
                      imgUrl.startsWith("data:") || imgUrl.startsWith("blob:")
                    }
                    sizes="33vw"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                    draggable={false}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quiet Navigation Strip Below Photography */}
      <div className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8 lg:px-14">
        {displayImages.length > 1 ? (
          <div className="flex items-center gap-2 overflow-x-auto py-0.5">
            <button
              type="button"
              onClick={prevImage}
              aria-label="Previous gallery photo"
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border border-border text-foreground transition-colors hover:bg-secondary/70"
            >
              <ChevronLeft className="size-4" />
            </button>

            {displayImages.slice(0, 6).map((src, i) => (
              <button
                key={`${src}-inline-${i}`}
                type="button"
                onClick={() => setActiveIdx(i)}
                aria-label={`Select photo ${i + 1} of ${displayImages.length}`}
                aria-current={activeIdx === i ? "true" : undefined}
                className={cn(
                  "relative h-12 w-16 shrink-0 cursor-pointer overflow-hidden rounded-[2px] border transition-opacity",
                  activeIdx === i
                    ? "border-accent opacity-100"
                    : "border-border opacity-65 hover:opacity-100"
                )}
              >
                <Image
                  src={src}
                  alt={`${title} thumbnail ${i + 1}`}
                  fill
                  unoptimized={src.startsWith("data:") || src.startsWith("blob:")}
                  sizes="64px"
                  className="object-cover"
                  draggable={false}
                />
              </button>
            ))}

            <button
              type="button"
              onClick={nextImage}
              aria-label="Next gallery photo"
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border border-border text-foreground transition-colors hover:bg-secondary/70"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        ) : (
          <div />
        )}

        <button
          type="button"
          onClick={() => openLightbox(activeIdx)}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <Grid3x3 className="size-3.5 text-accent" />
          <span>
            {activeIdx + 1} of {displayImages.length} · Expand gallery
          </span>
        </button>
      </div>

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Estate Photo Gallery"
          className="fixed inset-0 z-50 flex animate-in flex-col bg-background/98 text-foreground backdrop-blur-xl duration-200 fade-in"
        >
          {/* Lightbox Top Header Bar */}
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold tracking-wider text-accent uppercase">
                Estate Gallery
              </span>
              <span className="text-xs text-muted-foreground">•</span>
              <span className="max-w-xs truncate text-sm font-medium text-foreground sm:max-w-md">
                {title}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <span className="rounded-[4px] border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                {activeIdx + 1} / {displayImages.length}
              </span>

              <button
                type="button"
                onClick={closeLightbox}
                aria-label="Close photo gallery"
                className="flex size-9 items-center justify-center rounded-[4px] border border-border bg-card text-foreground transition-colors hover:bg-secondary"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {/* Lightbox Main Stage */}
          <div className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-3 sm:px-12">
            {/* Previous Button */}
            <button
              type="button"
              onClick={prevImage}
              aria-label="Previous photo"
              className="absolute left-4 z-10 flex size-10 items-center justify-center rounded-[4px] border border-border bg-card/95 text-foreground shadow-md backdrop-blur-md transition-colors hover:border-accent hover:bg-secondary sm:left-6 sm:size-12"
            >
              <ChevronLeft className="size-6" />
            </button>

            {/* Current Active Image */}
            <div className="relative h-full w-full max-w-5xl">
              <Image
                src={displayImages[activeIdx]}
                alt={`${title} - Photo ${activeIdx + 1}`}
                fill
                priority
                unoptimized={
                  displayImages[activeIdx]?.startsWith("data:") ||
                  displayImages[activeIdx]?.startsWith("blob:")
                }
                sizes="100vw"
                className="object-contain"
                draggable={false}
              />
            </div>

            {/* Next Button */}
            <button
              type="button"
              onClick={nextImage}
              aria-label="Next photo"
              className="absolute right-4 z-10 flex size-10 items-center justify-center rounded-[4px] border border-border bg-card/95 text-foreground shadow-md backdrop-blur-md transition-colors hover:border-accent hover:bg-secondary sm:right-6 sm:size-12"
            >
              <ChevronRight className="size-6" />
            </button>
          </div>

          {/* Lightbox Bottom Thumbnail Filmstrip */}
          <div className="h-20 shrink-0 overflow-x-auto border-t border-border bg-card/95 px-4 py-2">
            <div className="flex h-full items-center justify-center gap-2">
              {displayImages.map((src, i) => (
                <button
                  key={`${src}-thumb-${i}`}
                  type="button"
                  onClick={() => setActiveIdx(i)}
                  aria-label={`Jump to photo ${i + 1}`}
                  className={cn(
                    "relative h-14 w-20 shrink-0 overflow-hidden rounded-[4px] border transition-all duration-200",
                    activeIdx === i
                      ? "border-accent ring-2 ring-accent/30"
                      : "border-border opacity-60 hover:opacity-100"
                  )}
                >
                  <Image
                    src={src}
                    alt={`Thumbnail ${i + 1}`}
                    fill
                    unoptimized={
                      src.startsWith("data:") || src.startsWith("blob:")
                    }
                    sizes="80px"
                    className="object-cover"
                    draggable={false}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default PropertyGridGallery;
