"use client";

import { useState, useLayoutEffect, useRef } from "react";
import { Liquid, LiquidItem } from "@/components/motion/liquid";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface LiquidPurposeSelectorProps {
  value: "all" | "buy" | "rent";
  onChange: (value: "all" | "buy" | "rent") => void;
  className?: string;
}

export function LiquidPurposeSelector({
  value,
  onChange,
  className,
}: LiquidPurposeSelectorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(400);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      if (el.offsetWidth > 0) setContainerWidth(el.offsetWidth);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const items = [
    { id: "all", label: "All Properties" },
    { id: "buy", label: "For Sale" },
    { id: "rent", label: "For Lease" },
  ] as const;

  const activeIndex = items.findIndex((i) => i.id === value);
  const padding = 4;
  const innerWidth = Math.max(120, containerWidth - padding * 2);
  const itemWidth = Math.floor(innerWidth / items.length);
  const height = 36;
  const x = padding + (activeIndex >= 0 ? activeIndex : 0) * itemWidth;

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative isolate w-full rounded-[4px] border border-border bg-secondary/50 p-1 select-none",
        className
      )}
    >
      <Liquid
        blur={4}
        contrast={14}
        fill="currentColor"
        edgeColor="#8A704B"
        edgeOpacity={0.2}
        edgeWidth={1}
        className="h-9 w-full text-secondary"
      >
        <LiquidItem
          x={x}
          y={0}
          width={itemWidth}
          height={height}
          radius={4}
          transition={{ duration: 240, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="size-full rounded-[3px] border border-border bg-card" />
        </LiquidItem>
      </Liquid>

      {/* Clickable tabs */}
      <div className="absolute inset-1 z-20 grid grid-cols-3">
        {items.map((item) => {
          const isSelected = item.id === value;
          return (
            <Button
              key={item.id}
              type="button"
              variant="secondary"
              onClick={() => onChange(item.id)}
              className={cn(
                "h-full border-0 bg-transparent text-xs shadow-none hover:bg-transparent",
                isSelected
                  ? "font-medium text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {item.label}
            </Button>
          );
        })}
      </div>
    </div>
  );
}

export default LiquidPurposeSelector;
