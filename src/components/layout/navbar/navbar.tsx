"use client";

import { useEffect, useState, Suspense } from "react";
import { Bookmark } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLenis } from "lenis/react";
import { Logo } from "@/components/layout/logo";
import { checkAuthStatus } from "@/app/(auth)/login/actions";
import { useVisitorPreferences } from "@/lib/visitor-preferences";
import { NavMenu } from "./nav-menu";
import { NavigationSheet } from "./navigation-sheet";
import { cn } from "@/lib/utils";

interface NavbarProps {
  initialAuthenticated?: boolean;
}

function NavbarContent({ initialAuthenticated = false }: NavbarProps) {
  const [isLoggedIn, setIsLoggedIn] = useState(initialAuthenticated);
  const [isScrolled, setIsScrolled] = useState(false);
  const { savedIds } = useVisitorPreferences();
  const pathname = usePathname();

  // Hook into Lenis for real-time 60fps scroll position detection
  useLenis((lenis) => {
    setIsScrolled(lenis.scroll > 20);
  });

  // Native scroll listener fallback and initial state check on mount
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Re-verify authentication status on mount and when pathname changes
  useEffect(() => {
    let isMounted = true;
    checkAuthStatus().then((authed) => {
      if (isMounted) {
        setIsLoggedIn(authed);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [pathname]);

  const isHome = pathname === "/";
  const isTransparent = isHome && !isScrolled;

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-colors duration-200",
        isTransparent
          ? "h-16 border-b border-image-overlay-foreground/10 bg-image-overlay/65 backdrop-blur-md sm:h-20"
          : "h-16 border-b border-border bg-background/95 backdrop-blur-md sm:h-20"
      )}
    >
      <div className="flex h-full w-full items-center justify-between px-5 sm:px-8 lg:px-14">
        {/* Brand / Logo */}
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="group flex items-center gap-2 transition-opacity hover:opacity-90"
            aria-label="Home"
          >
            <Logo
              className={cn(
                "h-8 w-auto transition-colors sm:h-9",
                isTransparent
                  ? "text-image-overlay-foreground"
                  : "text-foreground"
              )}
            />
          </Link>
        </div>

        {/* Desktop Navigation Menu */}
        <div className="hidden items-center justify-center md:flex">
          <NavMenu isScrolled={!isTransparent} isLoggedIn={isLoggedIn} />
        </div>

        {/* Right Quiet Actions / Mobile Trigger (no theme toggle clutter) */}
        <div className="flex items-center gap-4">
          <Link
            href="/saved"
            aria-label={`Saved properties (${savedIds.length})`}
            title="Saved Residences"
            className={cn(
              "inline-flex items-center gap-1.5 text-xs font-medium transition-colors",
              isTransparent
                ? "text-image-overlay-foreground/90 hover:text-image-overlay-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Bookmark
              className={cn(
                "size-3.5",
                savedIds.length > 0 && "fill-accent text-accent"
              )}
            />
            <span className="hidden sm:inline">Saved</span>
            {savedIds.length > 0 && (
              <span className="text-[11px] font-medium text-accent">
                ({savedIds.length})
              </span>
            )}
          </Link>

          <Link
            href="/contact-us"
            className={cn(
              "hidden rounded-[4px] px-4 py-2 text-xs font-medium transition-opacity hover:opacity-90 sm:inline-flex",
              isTransparent
                ? "bg-image-overlay-foreground text-image-overlay"
                : "bg-primary text-primary-foreground"
            )}
          >
            Private Inquiry
          </Link>

          {/* Mobile Navigation Sheet */}
          <div className="md:hidden">
            <NavigationSheet
              isScrolled={!isTransparent}
              isLoggedIn={isLoggedIn}
            />
          </div>
        </div>
      </div>
    </header>
  );
}

export function Navbar({ initialAuthenticated = false }: NavbarProps) {
  return (
    <Suspense
      fallback={
        <header className="fixed inset-x-0 top-0 z-50 h-16 border-b border-border/70 bg-background/95 backdrop-blur-md sm:h-20">
          <div className="flex h-full w-full items-center justify-between px-5 sm:px-8 lg:px-14">
            <div className="flex items-center gap-8">
              <Link
                href="/"
                className="group flex items-center gap-2"
                aria-label="Home"
              >
                <Logo className="h-8 w-auto text-foreground sm:h-9" />
              </Link>
            </div>
          </div>
        </header>
      }
    >
      <NavbarContent initialAuthenticated={initialAuthenticated} />
    </Suspense>
  );
}

export default Navbar;
