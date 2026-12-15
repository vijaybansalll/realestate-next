"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "./theme-provider";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  isTransparent?: boolean;
  showLabel?: boolean;
  className?: string;
}

export function ThemeToggle({
  isTransparent = false,
  showLabel = false,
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
        "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[4px] border text-xs font-medium transition-colors",
        showLabel ? "h-9 px-3" : "size-9",
        isTransparent
          ? "border-white/40 bg-[#171716]/40 text-white backdrop-blur-md hover:border-white/70 hover:bg-[#171716]/60"
          : "border-border bg-card text-foreground hover:bg-secondary",
        className
      )}
    >
      {isDark ? (
        <Sun className="size-4 shrink-0 text-accent" />
      ) : (
        <Moon
          className={cn(
            "size-4 shrink-0",
            isTransparent ? "text-white" : "text-muted-foreground"
          )}
        />
      )}
      {showLabel && <span>{isDark ? "Light Mode" : "Dark Mode"}</span>}
    </button>
  );
}
