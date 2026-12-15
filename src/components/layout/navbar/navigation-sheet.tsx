"use client";

import { useState } from "react";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { ArrowUpRight, Bookmark, Menu, Shield } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { NAV_ITEMS } from "@/data";
import type { NavItem } from "@/types";
import { cn } from "@/lib/utils";

interface NavigationSheetProps {
  isScrolled?: boolean;
  isLoggedIn?: boolean;
  savedCount?: number;
  plainTrigger?: boolean;
  items?: NavItem[];
  onOpen?: () => void;
}

export function NavigationSheet({
  isScrolled = false,
  isLoggedIn = false,
  savedCount = 0,
  plainTrigger = true,
  items = NAV_ITEMS,
  onOpen,
}: NavigationSheetProps) {
  const [open, setOpen] = useState(false);

  const displayItems = isLoggedIn
    ? [...items, { title: "Admin", href: "/admin" }]
    : items;

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      onOpen?.();
    }
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <VisuallyHidden>
        <SheetTitle>Navigation Menu</SheetTitle>
      </VisuallyHidden>

      <SheetTrigger
        render={
          <button
            type="button"
            aria-label="Open navigation menu"
            className={cn(
              "inline-flex cursor-pointer items-center justify-center transition-colors",
              plainTrigger
                ? cn(
                    "size-8 border-0 bg-transparent p-1 shadow-none",
                    isScrolled
                      ? "text-foreground hover:text-accent"
                      : "text-foreground hover:text-accent dark:text-white dark:hover:text-white/75"
                  )
                : cn(
                    "size-9 rounded-[4px] border",
                    isScrolled
                      ? "border-border bg-card text-foreground hover:bg-secondary"
                      : "border-white/40 bg-[#171716]/40 text-white backdrop-blur-md hover:bg-[#171716]/60"
                  )
            )}
          />
        }
      >
        <Menu className="size-5" />
      </SheetTrigger>

      <SheetContent
        side="right"
        className="flex h-full w-[85%] max-w-xs flex-col justify-between overflow-y-auto border-l border-border bg-popover px-5 py-6 text-popover-foreground"
      >
        <div>
          <div className="flex items-center justify-between border-b border-border pr-8 pb-5">
            <Link href="/" onClick={() => setOpen(false)}>
              <Logo className="h-8 w-auto text-foreground" />
            </Link>
          </div>

          <nav
            className="mt-6 flex flex-col gap-1"
            aria-label="Site Navigation"
          >
            {displayItems.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between rounded-[4px] px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <span className="flex items-center gap-2">
                  {item.href === "/admin" && (
                    <Shield className="size-3.5 text-accent" />
                  )}
                  <span>{item.title}</span>
                </span>
                <ArrowUpRight className="size-4 text-muted-foreground" />
              </Link>
            ))}
            <Link
              href="/saved"
              onClick={() => setOpen(false)}
              className="flex items-center justify-between rounded-[4px] px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <span className="flex items-center gap-2">
                <Bookmark
                  className={cn(
                    "size-3.5",
                    savedCount > 0 ? "fill-accent text-accent" : ""
                  )}
                />
                <span>Saved Items{savedCount > 0 ? ` (${savedCount})` : ""}</span>
              </span>
              <ArrowUpRight className="size-4 text-muted-foreground" />
            </Link>
          </nav>
        </div>

        <div className="space-y-3 border-t border-border pt-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Appearance
            </span>
            <ThemeToggle showLabel />
          </div>
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            render={<Link href="/#contact" onClick={() => setOpen(false)} />}
          >
            <span>Get in touch</span>
            <ArrowUpRight className="size-4" />
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default NavigationSheet;
