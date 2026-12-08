"use client";

import { useState } from "react";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { ArrowUpRight, Menu } from "lucide-react";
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
  items?: NavItem[];
}

export function NavigationSheet({
  isScrolled = false,
  isLoggedIn = false,
  items = NAV_ITEMS,
}: NavigationSheetProps) {
  const [open, setOpen] = useState(false);

  const displayItems = isLoggedIn
    ? [...items, { title: "Admin", href: "/admin" }]
    : items;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <VisuallyHidden>
        <SheetTitle>Navigation Menu</SheetTitle>
      </VisuallyHidden>

      <SheetTrigger
        render={
          <Button
            size="icon"
            variant="secondary"
            aria-label="Open menu"
            className={cn(
              "rounded-[4px] border transition-colors",
              isScrolled
                ? "border-border bg-card text-foreground hover:bg-secondary"
                : "border-white/35 bg-transparent text-white hover:bg-white/15"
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
            aria-label="Mobile Navigation"
          >
            {displayItems.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between rounded-[4px] px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <span>{item.title}</span>
                <ArrowUpRight className="size-4 text-muted-foreground" />
              </Link>
            ))}
            <Link
              href="/saved"
              onClick={() => setOpen(false)}
              className="flex items-center justify-between rounded-[4px] px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <span>Saved Properties</span>
              <ArrowUpRight className="size-4 text-muted-foreground" />
            </Link>
            <Link
              href="/compare"
              onClick={() => setOpen(false)}
              className="flex items-center justify-between rounded-[4px] px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <span>Compare Estates</span>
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
