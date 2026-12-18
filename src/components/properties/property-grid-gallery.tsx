"use client";

import {
  useState,
  useEffect,
  useCallback,
  useRef,
  type TouchEvent,
} from "react";
import Image from "next/image";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { Grid3x3, ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { MOTION_EASE, MOTION_SPRING } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

export interface PropertyGridGalleryProps {
  images: string[];
  title: string;
  asHero?: boolean;
  className?: string;
}

export function PropertyGridGallery({
  images = [],
  title,
  asHero = false,
  className,
}: PropertyGridGalleryProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const galleryStageRef = useRef<HTMLDivElement | null>(null);
  const filmstripRef = useRef<HTMLDivElement | null>(null);
  const thumbnailRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const hasMountedThumbSyncRef = useRef(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const didSwipeRef = useRef(false);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: galleryStageRef,
    offset: ["start start", "end start"],
  });
  const primaryParallaxY = useTransform(heroScrollProgress, [0, 1], [0, 48]);
  const secondaryParallaxY = useTransform(heroScrollProgress, [0, 1], [0, 32]);
  const heroParallaxScale = useTransform(
    heroScrollProgress,
    [0, 1],
    [1.08, 1.02]
  );

  // Deliberate 3-photo architectural composition on the page; full filmstrip below & inside lightbox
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

  const handleTouchStart = useCallback((e: TouchEvent<HTMLElement>) => {
    if (e.touches.length !== 1) return;
    didSwipeRef.current = false;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  }, []);

  const handleTouchEnd = useCallback(
    (e: TouchEvent<HTMLElement>) => {
      const start = touchStartRef.current;
      touchStartRef.current = null;
      if (
        !start ||
        displayImages.length <= 1 ||
        e.changedTouches.length === 0
      ) {
        return;
      }

      const deltaX = e.changedTouches[0].clientX - start.x;
      const deltaY = e.changedTouches[0].clientY - start.y;

      if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
        didSwipeRef.current = true;
        if (deltaX < 0) {
          nextImage();
        } else {
          prevImage();
        }
      }
    },
    [displayImages.length, nextImage, prevImage]
  );

  // Keep active thumbnail centered horizontally inside the filmstrip without scrolling the page vertically
  useEffect(() => {
    if (!hasMountedThumbSyncRef.current) {
      hasMountedThumbSyncRef.current = true;
      return;
    }
    const container = filmstripRef.current;
    const activeThumb = thumbnailRefs.current[activeIdx];
    if (container && activeThumb) {
      const targetLeft =
        activeThumb.offsetLeft -
        container.clientWidth / 2 +
        activeThumb.clientWidth / 2;
      container.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: "smooth",
      });
    }
  }, [activeIdx]);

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
      {/* Editorial Gallery Stage - swipeable mobile carousel, 3-photo mosaic on desktop */}
      <div
        ref={galleryStageRef}
        data-page-hero={asHero ? "true" : undefined}
        className="relative grid grid-cols-1 overflow-hidden bg-black md:h-[min(66vw,760px)] md:grid-cols-3 md:gap-px"
      >
        {asHero && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-linear-to-b from-black/70 via-black/35 to-transparent sm:h-40"
          />
        )}
        <div
          onClick={() => {
            if (didSwipeRef.current) {
              didSwipeRef.current = false;
              return;
            }
            openLightbox(activeIdx);
          }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className={cn(
            "group relative aspect-4/3 w-full cursor-pointer touch-pan-y overflow-hidden bg-muted md:aspect-auto md:h-full",
            asHero && "min-h-84",
            mosaicImages.length > 1 ? "md:col-span-2" : "md:col-span-3"
          )}
        >
          <motion.div
            style={
              asHero && !prefersReducedMotion
                ? { y: primaryParallaxY, scale: heroParallaxScale }
                : undefined
            }
            className="relative h-full w-full transform-gpu will-change-transform"
          >
            <Image
              src={displayImages[activeIdx] || mosaicImages[0]}
              alt={`${title} - Photo ${activeIdx + 1}`}
              fill
              priority
              unoptimized={
                (displayImages[activeIdx] || mosaicImages[0]).startsWith(
                  "data:"
                ) ||
                (displayImages[activeIdx] || mosaicImages[0]).startsWith(
                  "blob:"
                )
              }
              sizes="(max-width: 768px) 100vw, 66vw"
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
              draggable={false}
            />
          </motion.div>

          {/* Mobile Carousel Controls & Counter Pill */}
          <div
            className={cn(
              "pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-3 md:hidden",
              asHero && "pt-20"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="pointer-events-auto rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                {activeIdx + 1} / {displayImages.length}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openLightbox(activeIdx);
                }}
                aria-label="Expand fullscreen gallery"
                className="pointer-events-auto flex size-9 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white backdrop-blur-sm transition-colors active:scale-95"
              >
                <Expand className="size-3.5" />
              </button>
            </div>

            {displayImages.length > 1 && (
              <>
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      prevImage();
                    }}
                    aria-label="Previous gallery photo"
                    className="pointer-events-auto flex size-10 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white shadow-sm backdrop-blur-sm transition-transform active:scale-95"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      nextImage();
                    }}
                    aria-label="Next gallery photo"
                    className="pointer-events-auto flex size-10 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white shadow-sm backdrop-blur-sm transition-transform active:scale-95"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>

                <div className="flex items-center justify-center gap-1.5 pb-0.5">
                  {displayImages.map((_, i) => (
                    <button
                      key={`dot-${i}`}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveIdx(i);
                      }}
                      aria-label={`Go to photo ${i + 1}`}
                      className={cn(
                        "pointer-events-auto h-1.5 rounded-full transition-all",
                        activeIdx === i ? "w-5 bg-white" : "w-1.5 bg-white/55"
                      )}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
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
                  <motion.div
                    style={
                      asHero && !prefersReducedMotion
                        ? { y: secondaryParallaxY, scale: heroParallaxScale }
                        : undefined
                    }
                    className="relative h-full w-full transform-gpu will-change-transform"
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
                  </motion.div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Scrollable Thumbnail Filmstrip Below Photography */}
      <div className="flex w-full flex-col gap-3 px-4 py-3.5 sm:px-8 md:flex-row md:items-center md:justify-between md:py-4 lg:px-14">
        {displayImages.length > 1 ? (
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <button
              type="button"
              onClick={prevImage}
              aria-label="Previous gallery photo"
              className="hidden size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border text-foreground transition-colors hover:bg-secondary/70 md:flex"
            >
              <ChevronLeft className="size-4" />
            </button>

            <div
              ref={filmstripRef}
              className="flex min-w-0 flex-1 snap-x snap-mandatory items-center gap-2 overflow-x-auto py-1"
            >
              {displayImages.map((src, i) => (
                <button
                  key={`${src}-inline-${i}`}
                  ref={(el) => {
                    thumbnailRefs.current[i] = el;
                  }}
                  type="button"
                  onClick={() => setActiveIdx(i)}
                  aria-label={`Select photo ${i + 1} of ${displayImages.length}`}
                  aria-current={activeIdx === i ? "true" : undefined}
                  className={cn(
                    "relative h-14 w-20 shrink-0 cursor-pointer snap-center overflow-hidden rounded-lg border transition-opacity",
                    activeIdx === i
                      ? "border-transparent opacity-100"
                      : "border-border opacity-65 hover:opacity-100"
                  )}
                >
                  <Image
                    src={src}
                    alt={`${title} thumbnail ${i + 1}`}
                    fill
                    unoptimized={
                      src.startsWith("data:") || src.startsWith("blob:")
                    }
                    sizes="80px"
                    className="object-cover"
                    draggable={false}
                  />
                  {activeIdx === i && (
                    <motion.span
                      layoutId="gallery-thumb-active-ring"
                      transition={MOTION_SPRING}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-lg ring-2 ring-accent ring-inset"
                    />
                  )}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={nextImage}
              aria-label="Next gallery photo"
              className="hidden size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border text-foreground transition-colors hover:bg-secondary/70 md:flex"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        ) : (
          <div className="hidden md:block" />
        )}

        <button
          type="button"
          onClick={() => openLightbox(activeIdx)}
          className="inline-flex w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-secondary/70 md:w-auto md:border-0 md:bg-transparent md:px-0 md:py-0 md:text-muted-foreground md:hover:bg-transparent md:hover:text-foreground"
        >
          <Grid3x3 className="size-3.5 text-accent" />
          <span>
            {activeIdx + 1} of {displayImages.length} - Expand gallery
          </span>
        </button>
      </div>

      {/* Fullscreen Lightbox Modal */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Estate Photo Gallery"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: MOTION_EASE }}
            className="fixed inset-0 z-50 flex flex-col bg-background/98 text-foreground backdrop-blur-xl"
          >
            {/* Lightbox Top Header Bar */}
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold tracking-wider text-accent uppercase">
                  Estate Gallery
                </span>
                <span className="text-xs text-muted-foreground">-</span>
                <span className="max-w-xs truncate text-sm font-medium text-foreground sm:max-w-md">
                  {title}
                </span>
              </div>

              <div className="flex items-center gap-4">
                <span className="rounded-lg border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                  {activeIdx + 1} / {displayImages.length}
                </span>

                <button
                  type="button"
                  onClick={closeLightbox}
                  aria-label="Close photo gallery"
                  className="flex size-9 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-secondary"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {/* Lightbox Main Stage */}
            <div
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="relative flex flex-1 touch-pan-y items-center justify-center overflow-hidden px-4 py-3 sm:px-12"
            >
              {/* Previous Button */}
              <button
                type="button"
                onClick={prevImage}
                aria-label="Previous photo"
                className="absolute left-4 z-10 flex size-10 items-center justify-center rounded-lg border border-border bg-card/95 text-foreground shadow-md backdrop-blur-md transition-colors hover:border-accent hover:bg-secondary sm:left-6 sm:size-12"
              >
                <ChevronLeft className="size-6" />
              </button>

              {/* Current Active Image */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={`lightbox-img-${activeIdx}`}
                  initial={{ opacity: 0, scale: 0.985 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.985 }}
                  transition={{ duration: 0.22, ease: MOTION_EASE }}
                  className="relative h-full w-full max-w-5xl"
                >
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
                </motion.div>
              </AnimatePresence>

              {/* Next Button */}
              <button
                type="button"
                onClick={nextImage}
                aria-label="Next photo"
                className="absolute right-4 z-10 flex size-10 items-center justify-center rounded-lg border border-border bg-card/95 text-foreground shadow-md backdrop-blur-md transition-colors hover:border-accent hover:bg-secondary sm:right-6 sm:size-12"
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
                      "relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border transition-all duration-200",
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
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export default PropertyGridGallery;
