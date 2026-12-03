"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLenis } from "lenis/react";
import { useEffect, useRef } from "react";
import Image from "next/image";

import { cn } from "@/lib/utils";
import type { ShowcaseCard } from "@/types";
import { SHOWCASE_CARDS } from "@/data";

export interface StickyShowcaseProps {
  cards?: ShowcaseCard[];
  className?: string;
  containerClassName?: string;
  imageClassName?: string;
}

export function StickyShowcase({
  cards = SHOWCASE_CARDS,
  className,
  containerClassName,
  imageClassName,
}: StickyShowcaseProps) {
  const container = useRef<HTMLDivElement>(null);
  const stickyCardsRef = useRef<HTMLDivElement>(null);

  // Synchronize ScrollTrigger with Lenis smooth-scroll ticks
  useLenis(() => {
    ScrollTrigger.update();
  });

  // Multi-stage refresh to ensure ScrollTrigger coordinates are 100% accurate
  // even as upstream images, fonts, and dynamic heights finish loading.
  useEffect(() => {
    const refresh = () => {
      ScrollTrigger.refresh();
    };

    // Staged refreshes as surrounding layout settles
    const timer1 = setTimeout(refresh, 100);
    const timer2 = setTimeout(refresh, 500);
    const timer3 = setTimeout(refresh, 1200);

    // Refresh when all window assets finish loading
    window.addEventListener("load", refresh);
    window.addEventListener("resize", refresh);

    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(refresh).catch(() => {});
    }

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      window.removeEventListener("load", refresh);
      window.removeEventListener("resize", refresh);
    };
  }, []);

  useGSAP(
    () => {
      gsap.registerPlugin(ScrollTrigger);

      // Query DOM elements directly in container scope to prevent stale or empty refs
      const cardElements = gsap.utils.toArray<HTMLDivElement>(
        ".sticky-card-item",
        container.current
      );
      const totalCards = cardElements.length;

      if (totalCards === 0 || !stickyCardsRef.current) return;

      // Set guaranteed initial positions
      gsap.set(cardElements[0], { y: "0%", scale: 1, rotation: 0 });

      for (let i = 1; i < totalCards; i++) {
        gsap.set(cardElements[i], { y: "100%", scale: 1, rotation: 0 });
      }

      const scrollTimeline = gsap.timeline({
        scrollTrigger: {
          trigger: stickyCardsRef.current,
          start: "top top",
          end: () => `+=${window.innerHeight * (totalCards - 1)}`,
          pin: true,
          scrub: 0.5,
          pinSpacing: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      for (let i = 0; i < totalCards - 1; i++) {
        const currentCard = cardElements[i];
        const nextCard = cardElements[i + 1];
        const position = i;

        if (!currentCard || !nextCard) continue;

        scrollTimeline.to(
          currentCard,
          {
            scale: 0.85,
            rotation: i % 2 === 0 ? 3 : -3,
            duration: 1,
            ease: "none",
          },
          position
        );

        scrollTimeline.to(
          nextCard,
          {
            y: "0%",
            duration: 1,
            ease: "none",
          },
          position
        );
      }

      // Initial layout calculation
      ScrollTrigger.refresh();
    },
    { scope: container, dependencies: [cards] }
  );

  return (
    <div className={cn("relative w-full", className)} ref={container}>
      <div
        ref={stickyCardsRef}
        className="sticky-cards relative flex h-[100dvh] h-screen w-full items-center justify-center overflow-hidden px-4 pt-0 pb-6 sm:px-6 sm:pt-16 sm:pb-8 lg:px-8"
      >
        <div
          className={cn(
            "relative h-[80vh] max-h-[560px] w-full overflow-hidden sm:h-[70vh] sm:max-h-[640px] md:h-[75vh]",
            containerClassName
          )}
        >
          {cards.map((card, i) => (
            <div
              key={card.id}
              style={{
                zIndex: i + 1,
                transform: i === 0 ? "none" : "translate3d(0, 100%, 0)",
              }}
              className={cn(
                "sticky-card-item absolute inset-0 h-full w-full overflow-hidden rounded-[2px] bg-background will-change-transform",
                imageClassName
              )}
            >
              <Image
                src={card.image}
                alt={card.alt || card.title || `Property card ${i + 1}`}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 90vw, 1200px"
                loading="lazy"
                onLoad={() => ScrollTrigger.refresh()}
                className="pointer-events-none object-cover select-none"
                draggable={false}
              />
              {(card.title || card.subtitle) && (
                <div className="absolute inset-0 flex flex-col items-start justify-end bg-gradient-to-t from-foreground/70 via-foreground/10 to-transparent p-6 text-left select-none sm:p-10">
                  <div className="max-w-2xl">
                    {card.title && (
                      <h4 className="font-heading text-2xl font-normal tracking-tight text-background drop-shadow-[0_1px_8px_rgba(0,0,0,0.35)] sm:text-4xl md:text-5xl">
                        {card.title}
                      </h4>
                    )}
                    {card.subtitle && (
                      <p className="mt-3 max-w-xl text-sm leading-relaxed font-normal text-background/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.3)] sm:mt-4 sm:text-base md:text-lg">
                        {card.subtitle}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default StickyShowcase;
