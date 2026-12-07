"use client";

import Link from "next/link";
import React from "react";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "@/data";
import type { NavItem } from "@/types";

interface NavMenuProps {
  className?: string;
  isScrolled?: boolean;
  isLoggedIn?: boolean;
  items?: NavItem[];
}

export function NavMenu({
  className,
  isScrolled = false,
  isLoggedIn = false,
  items = NAV_ITEMS,
}: NavMenuProps) {
  const displayItems = isLoggedIn
    ? [...items, { title: "Admin", href: "/admin" }]
    : items;

  return (
    <nav
      className={cn("flex items-center", className)}
      aria-label="Main Navigation"
    >
      <ul className="m-0 flex list-none items-center gap-0.5 p-0 lg:gap-1.5">
        {displayItems.map((item) => (
          <li key={item.title}>
            <Link
              href={item.href}
              className={cn(
                "inline-flex items-center justify-center rounded-[4px] px-2.5 py-1.5 text-xs font-medium tracking-wide whitespace-nowrap transition-colors duration-200 select-none lg:px-3.5 lg:text-sm",
                isScrolled
                  ? "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
                  : "text-white/90 hover:bg-white/10 hover:text-white"
              )}
            >
              <span>{item.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default NavMenu;
