import type React from "react";
import { cn } from "@/lib/utils";

export interface LogoProps extends React.HTMLAttributes<HTMLSpanElement> {
  theme?: "light" | "dark";
}

/** A restrained, theme-aware CN Estates wordmark. */
export function Logo({ className, ...props }: LogoProps) {
  const { theme: _theme, ...rest } = props;
  void _theme;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-heading text-[1.65rem] leading-none font-medium tracking-[-0.045em] whitespace-nowrap text-current",
        className
      )}
      role="img"
      aria-label="CN Estates"
      {...rest}
    >
      CN{" "}
      <span className="inline-flex items-center font-heading text-[1.65rem] leading-none font-medium tracking-[-0.045em] whitespace-nowrap text-neutral-500">
        Estates
      </span>
    </span>
  );
}
