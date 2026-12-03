"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLenis } from "lenis/react";
import { Home, Building2, Bookmark, MessageSquare } from "lucide-react";
import { useVisitorPreferences } from "@/lib/visitor-preferences";
import { cn } from "@/lib/utils";

const SCROLL_DELTA_THRESHOLD = 4;
const TOP_PIN_THRESHOLD = 10;
const HERO_CLEARANCE_OFFSET = 80;

export function MobileBottomNav() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const { savedIds } = useVisitorPreferences();
  const [isVisible, setIsVisible] = useState(!isHome);
  const lastScrollYRef = useRef(0);

  const handleScrollPosition = useCallback(
    (currentY: number) => {
      const clampedY = Math.max(0, currentY);

      if (isHome) {
        const hero = document.getElementById("walkthrough");
        if (!hero || hero.getBoundingClientRect().bottom > HERO_CLEARANCE_OFFSET) {
          lastScrollYRef.current = clampedY;
          setIsVisible(false);
          return;
        }
      } else if (clampedY <= TOP_PIN_THRESHOLD) {
        lastScrollYRef.current = clampedY;
        setIsVisible(true);
        return;
      }

      const delta = clampedY - lastScrollYRef.current;
      if (delta > SCROLL_DELTA_THRESHOLD) {
        lastScrollYRef.current = clampedY;
        setIsVisible(false);
      } else if (delta < -SCROLL_DELTA_THRESHOLD) {
        lastScrollYRef.current = clampedY;
        setIsVisible(true);
      }
    },
    [isHome]
  );

  useLenis((lenis) => {
    handleScrollPosition(lenis.scroll);
  });

  useEffect(() => {
    lastScrollYRef.current = Math.max(0, window.scrollY);
    const rafId = window.requestAnimationFrame(() =>
      handleScrollPosition(window.scrollY)
    );

    const onNativeScroll = () => {
      handleScrollPosition(window.scrollY);
    };

    window.addEventListener("scroll", onNativeScroll, { passive: true });
    window.addEventListener("resize", onNativeScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onNativeScroll);
      window.removeEventListener("resize", onNativeScroll);
    };
  }, [pathname, handleScrollPosition]);

  const items = [
    {
      label: "Home",
      href: "/",
      icon: Home,
      active: pathname === "/",
      badge: 0,
    },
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
      aria-hidden={!isVisible}
      className={cn(
        "fixed inset-x-0 bottom-0 z-45 border-t border-border/70 bg-background/95 px-2 py-1.5 backdrop-blur-md transition-transform duration-300 ease-out will-change-transform motion-reduce:transition-none md:hidden",
        isVisible
          ? "translate-y-0"
          : "pointer-events-none translate-y-[110%]"
      )}
    >
      <div className="grid w-full grid-cols-4 gap-1">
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
