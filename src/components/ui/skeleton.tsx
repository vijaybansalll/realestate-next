"use client";

import { motion, useReducedMotion, type HTMLMotionProps } from "motion/react";
import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: HTMLMotionProps<"div">) {
  const reducedMotion = Boolean(useReducedMotion());
  return (
    <motion.div
      data-slot="skeleton"
      className={cn("rounded-lg bg-muted/80", className)}
      animate={reducedMotion ? undefined : { opacity: [1, 0.45, 1] }}
      transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
      {...props}
    />
  );
}

export { Skeleton };
