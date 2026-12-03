"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, Bookmark, MessageSquare } from "lucide-react";
import { useVisitorPreferences } from "@/lib/visitor-preferences";
import { cn } from "@/lib/utils";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { savedIds } = useVisitorPreferences();

  const items = [
    {
      label: "Properties",
      href: "/properties",
      icon: Building2,
      active:
        pathname === "/properties" || pathname?.startsWith("/properties/"),
      badge: 0,
    },
    {
      label: "Saved",
      href: "/saved",
      icon: Bookmark,
      active: pathname === "/saved",
      badge: savedIds.length,
    },
    {
      label: "Contact",
      href: "/contact-us",
      icon: MessageSquare,
      active: pathname === "/contact-us",
      badge: 0,
    },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed inset-x-0 bottom-0 z-45 border-t border-border/70 bg-background/95 px-4 py-1.5 backdrop-blur-md md:hidden"
    >
      <div className="grid w-full grid-cols-3 gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                "relative flex min-h-10 flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1 text-[10px] font-medium transition-colors",
                item.active
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <span className="relative">
                <Icon className={cn("size-4", item.active && "text-accent")} />
                {item.badge > 0 && (
                  <span className="absolute -top-1 -right-2 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-primary px-1 text-[8px] font-semibold text-primary-foreground">
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                )}
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
