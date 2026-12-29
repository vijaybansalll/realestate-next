"use client";

import { useState } from "react";
import { motion } from "motion/react";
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
import { MorphText } from "@/components/motion/morph-text";
import {
  ArchArrow,
  ARCH_WIPE_BG_VARIANTS,
} from "@/components/motion/arch-interactions";
import { NAV_ITEMS } from "@/data";
import type { NavItem } from "@/types";
import { cn } from "@/lib/utils";

const MotionLink = motion.create(Link);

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
              <MotionLink
                key={item.title}
                href={item.href}
                onClick={() => setOpen(false)}
                initial="rest"
                whileHover="hover"
                whileFocus="hover"
                className="group flex items-center justify-between py-4 font-heading text-2xl font-normal tracking-[-0.02em] text-foreground hover:text-accent"
              >
                <span className="flex items-center gap-2.5">
                  {item.href === "/admin" && (
                    <Shield className="size-4 text-accent" />
                  )}
                  <TextRollLabel>{item.title}</TextRollLabel>
                </span>
                <ArchArrow>
                  <ArrowUpRight className="size-5 text-muted-foreground group-hover:text-accent" />
                </ArchArrow>
              </MotionLink>
            ))}
            <MotionLink
              href="/saved"
              onClick={() => setOpen(false)}
              initial="rest"
              whileHover="hover"
              whileFocus="hover"
              className="group flex items-center justify-between py-4 font-heading text-2xl font-normal tracking-[-0.02em] text-foreground hover:text-accent"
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
                  <MorphText>
                    {savedCount > 0 ? `Saved (${savedCount})` : "Saved"}
                  </MorphText>
                </TextRollLabel>
              </span>
              <ArchArrow>
                <ArrowUpRight className="size-5 text-muted-foreground group-hover:text-accent" />
              </ArchArrow>
            </MotionLink>
          </nav>
        </div>

        <div className="space-y-4 border-t border-border pt-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Appearance
            </span>
            <ThemeToggle showLabel />
          </div>
          <MotionLink
            href="/contact-us"
            onClick={() => setOpen(false)}
            initial="rest"
            whileHover="hover"
            whileFocus="hover"
            whileTap={{ scale: 0.975 }}
            className="relative isolate inline-flex min-h-11 w-full items-center justify-center gap-2 overflow-hidden rounded-xs bg-primary px-5 py-2.5 text-xs font-medium tracking-wide text-primary-foreground hover:text-accent-foreground focus-visible:text-accent-foreground"
          >
            <motion.span
              aria-hidden="true"
              variants={ARCH_WIPE_BG_VARIANTS}
              className="pointer-events-none absolute inset-0 -z-10 bg-accent"
            />
            <TextRollLabel>Private Inquiry</TextRollLabel>
            <ArchArrow>
              <ArrowUpRight className="size-4" />
            </ArchArrow>
          </MotionLink>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default NavigationSheet;
