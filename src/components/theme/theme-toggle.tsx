"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "./theme-provider";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  isTransparent?: boolean;
  showLabel?: boolean;
  plain?: boolean;
  className?: string;
}

export function ThemeToggle({
  isTransparent = false,
  showLabel = false,
  plain = false,
  className,
}: ThemeToggleProps) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const isDark = mounted && resolvedTheme === "dark";
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-1.5 text-xs font-medium transition-colors",
        plain
          ? cn(
              "size-8 border-0 bg-transparent p-1 shadow-none",
              isTransparent
                ? "text-foreground hover:text-accent dark:text-white dark:hover:text-white/75"
                : "text-foreground hover:text-accent"
            )
          : cn(
              "rounded-[4px] border",
              showLabel ? "h-9 px-3" : "size-9",
              isTransparent
                ? "border-[#242321]/25 bg-[#f5f3ef]/60 text-foreground backdrop-blur-md hover:border-[#242321]/50 hover:bg-[#f5f3ef]/80 dark:border-white/40 dark:bg-[#171716]/40 dark:text-white dark:hover:border-white/70 dark:hover:bg-[#171716]/60"
                : "border-border bg-card text-foreground hover:bg-secondary"
            ),
        className
      )}
    >
      {isDark ? (
        <Sun
          className={cn(
            "size-4 shrink-0",
            plain
              ? isTransparent
                ? "text-foreground dark:text-white"
                : "text-foreground"
              : "text-accent"
          )}
        />
      ) : (
        <Moon
          className={cn(
            "size-4 shrink-0",
            isTransparent
              ? "text-foreground dark:text-white"
              : plain
                ? "text-foreground"
                : "text-muted-foreground"
          )}
        />
      )}
      {showLabel && <span>{isDark ? "Light Mode" : "Dark Mode"}</span>}
    </button>
  );
}
