"use client";

import { useState } from "react";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { ArrowUpRight, Bookmark, Menu, Shield } from "lucide-react";
import Link from "next/link";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { TextRollLabel } from "@/components/motion/scroll-choreography";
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
                      : "text-white hover:text-white/75"
                  )
                : cn(
                    "size-9 rounded-xs border",
                    isScrolled
                      ? "border-border bg-card text-foreground hover:bg-secondary"
                      : "border-white/40 bg-black/40 text-white backdrop-blur-md hover:bg-black/60"
                  )
            )}
          />
        }
      >
        <Menu className="size-5" />
      </SheetTrigger>

      <SheetContent
        side="right"
        className="flex h-full w-[88%] max-w-sm flex-col justify-between overflow-y-auto border-l border-border bg-popover px-6 py-7 text-popover-foreground"
      >
        <div>
          <div className="flex items-center justify-between border-b border-border pr-10 pb-6">
            <Link href="/" onClick={() => setOpen(false)}>
              <Logo className="h-8 w-auto text-foreground" />
            </Link>
          </div>

          <nav
            className="mt-6 flex flex-col divide-y divide-border/60"
            aria-label="Site Navigation"
          >
            {displayItems.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                onClick={() => setOpen(false)}
                className="arch-arrow-trigger arch-roll-trigger group flex items-center justify-between py-4 font-heading text-2xl font-normal tracking-[-0.02em] text-foreground transition-colors hover:text-accent"
              >
                <span className="flex items-center gap-2.5">
                  {item.href === "/admin" && (
                    <Shield className="size-4 text-accent" />
                  )}
                  <TextRollLabel>{item.title}</TextRollLabel>
                </span>
                <ArrowUpRight className="arch-arrow-icon size-5 text-muted-foreground group-hover:text-accent" />
              </Link>
            ))}
            <Link
              href="/saved"
              onClick={() => setOpen(false)}
              className="arch-arrow-trigger arch-roll-trigger group flex items-center justify-between py-4 font-heading text-2xl font-normal tracking-[-0.02em] text-foreground transition-colors hover:text-accent"
            >
              <span className="flex items-center gap-2.5">
                <Bookmark
                  className={cn(
                    "size-4",
                    savedCount > 0
                      ? "fill-accent text-accent"
                      : "text-muted-foreground"
                  )}
                />
                <TextRollLabel>
                  Saved{savedCount > 0 ? ` (${savedCount})` : ""}
                </TextRollLabel>
              </span>
              <ArrowUpRight className="arch-arrow-icon size-5 text-muted-foreground group-hover:text-accent" />
            </Link>
          </nav>
        </div>

        <div className="space-y-4 border-t border-border pt-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Appearance
            </span>
            <ThemeToggle showLabel />
          </div>
          <Link
            href="/contact-us"
            onClick={() => setOpen(false)}
            className="arch-btn-wipe arch-arrow-trigger arch-roll-trigger inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xs bg-primary px-5 py-2.5 text-xs font-medium tracking-wide text-primary-foreground"
          >
            <TextRollLabel>Private Inquiry</TextRollLabel>
            <ArrowUpRight className="arch-arrow-icon size-4" />
          </Link>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default NavigationSheet;
