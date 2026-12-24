import type React from "react";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

export interface LogoProps extends React.HTMLAttributes<HTMLSpanElement> {
  theme?: "light" | "dark";
}

/** A restrained, theme-aware wordmark driven by siteConfig. */
export function Logo({ className, ...props }: LogoProps) {
  const { theme: _theme, ...rest } = props;
  void _theme;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-heading text-[1.7rem] leading-none font-light tracking-[-0.02em] whitespace-nowrap text-current",
        className
      )}
      role="img"
      aria-label={siteConfig.name}
      {...rest}
    >
      {siteConfig.brandPrefix}{" "}
      <span className="inline-flex items-center font-heading leading-none font-light tracking-[-0.02em] whitespace-nowrap text-inherit opacity-70">
        {siteConfig.brandSuffix}
      </span>
    </span>
  );
}
