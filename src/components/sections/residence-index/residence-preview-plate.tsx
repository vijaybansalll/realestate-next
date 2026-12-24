"use client";

import Image from "next/image";
import { AnimatePresence, motion, type MotionValue } from "motion/react";
import { ARCH_EASE } from "@/components/motion/motion-constants";
import type { Property } from "@/types";

/**
 * Floating spring-physics photographic preview plate shown over desktop mouse
 * pointers when inspecting rows inside the Residence Ledger.
 */
export function ResidencePreviewPlate({
  hovered,
  previewX,
  previewY,
  previewRotate,
}: {
  hovered: Property | null;
  previewX: MotionValue<number>;
  previewY: MotionValue<number>;
  previewRotate: MotionValue<number>;
}) {
  return (
    <motion.div
      aria-hidden="true"
      style={{
        x: previewX,
        y: previewY,
        rotate: previewRotate,
      }}
      className="pointer-events-none fixed top-0 left-0 z-40 hidden -translate-x-1/2 -translate-y-1/2 md:block"
    >
      <AnimatePresence mode="wait">
        {hovered && (
          <motion.div
            key={hovered.id}
            initial={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.28, ease: ARCH_EASE }}
            className="relative h-64 w-52 overflow-hidden rounded-xs border border-white/20 bg-black shadow-2xl"
          >
            <Image
              src={
                (Array.isArray(hovered.images) && hovered.images[0]) ||
                hovered.image ||
                "/images/canadian-wooden-house.jpg"
              }
              alt=""
              fill
              sizes="208px"
              unoptimized={
                Boolean(hovered.images?.[0]?.startsWith("data:")) ||
                Boolean(hovered.image?.startsWith("data:"))
              }
              className="object-cover"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/80 via-black/25 to-transparent p-3">
              <p className="truncate font-heading text-base leading-tight text-white">
                {hovered.title}
              </p>
              <p className="text-[11px] text-[#f0c446] tabular-nums">
                {hovered.formattedPrice}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
