"use client";

import { useCallback, useEffect, useRef, useState, Suspense } from "react";
import { Bookmark } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLenis } from "lenis/react";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { checkAuthStatus } from "@/app/(auth)/login/actions";
import { useVisitorPreferences } from "@/lib/visitor-preferences";
import { NavMenu } from "./nav-menu";
import { NavigationSheet } from "./navigation-sheet";
import { NavbarSearchModal, NavbarSearchTrigger } from "./navbar-search";
import { cn } from "@/lib/utils";

interface NavbarProps {
  initialAuthenticated?: boolean;
}

function NavbarContent({ initialAuthenticated = false }: NavbarProps) {
  const pathname = usePathname();
  const headerRef = useRef<HTMLElement>(null);
  const lastAuthCheckAtRef = useRef<number>(0);
  const prevPathRef = useRef<string>(pathname);
  const [isLoggedIn, setIsLoggedIn] = useState(initialAuthenticated);
  const [hasScrolledPastHero, setHasScrolledPastHero] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { savedIds } = useVisitorPreferences();
  const isHome = pathname === "/";

  const updateScrollState = useCallback(() => {
    if (!isHome) {
      setHasScrolledPastHero((prev) => (prev ? false : prev));
      return;
    }

    const hero = document.getElementById("walkthrough");
    if (!hero) {
      const next = window.scrollY > 20;
      setHasScrolledPastHero((prev) => (prev === next ? prev : next));
      return;
    }

    const headerHeight = headerRef.current?.offsetHeight ?? 80;
    const next = hero.getBoundingClientRect().bottom <= headerHeight;
    setHasScrolledPastHero((prev) => (prev === next ? prev : next));
  }, [isHome]);

  // Hook into Lenis for real-time 60fps scroll detection
  useLenis(updateScrollState);

  // Native resize fallback and initial state sync on route changes
  useEffect(() => {
    const sync = () => updateScrollState();
    const rafId = window.requestAnimationFrame(sync);
    window.addEventListener("resize", sync, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", sync);
    };
  }, [updateScrollState]);

  // Verify authentication status on mount and when crossing auth/admin routes
  useEffect(() => {
    const prevPath = prevPathRef.current;
    prevPathRef.current = pathname;
    const now = Date.now();
    const crossedAuthBoundary =
      prevPath.startsWith("/login") ||
      prevPath.startsWith("/admin") ||
      pathname.startsWith("/login") ||
      pathname.startsWith("/admin");

    if (
      lastAuthCheckAtRef.current > 0 &&
      !crossedAuthBoundary &&
      now - lastAuthCheckAtRef.current < 60_000
    ) {
      return;
    }

    let isMounted = true;
    lastAuthCheckAtRef.current = now;
    checkAuthStatus().then((authed) => {
      if (isMounted) {
        setIsLoggedIn(authed);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [pathname]);

  const isTransparent = isHome && !hasScrolledPastHero;

  return (
    <header
      ref={headerRef}
      className={cn(
        "fixed inset-x-0 top-0 z-50 h-16 transition-[background-color,border-color,backdrop-filter,color] duration-300 sm:h-20",
        isTransparent
          ? "border-b border-transparent bg-transparent [text-shadow:0_1px_8px_rgb(0_0_0_/_0.3)]"
          : "border-b border-border bg-background/95 backdrop-blur-md"
      )}
    >
      <div className="flex h-full w-full items-center justify-between gap-2 px-4 sm:gap-4 sm:px-8 lg:px-14">
        {/* Brand / Logo */}
        <div className="flex shrink-0 items-center">
          <Link
            href="/"
            className="group flex items-center gap-2 transition-opacity hover:opacity-90"
            aria-label="Home"
          >
            <Logo
              className={cn(
                "h-8 w-auto text-[1.35rem] transition-colors sm:h-9 sm:text-[1.65rem]",
                isTransparent ? "text-white" : "text-foreground"
              )}
            />
          </Link>
        </div>

        {/* Mobile Center Search Bar */}
        <div className="flex min-w-0 flex-1 justify-center px-1 md:hidden">
          <NavbarSearchTrigger
            variant="mobile"
            isTransparent={isTransparent}
            onClick={() => setSearchOpen(true)}
          />
        </div>

        {/* Desktop Navigation Menu + Search Bar After Content Menu */}
        <div className="hidden min-w-0 items-center justify-center gap-2 md:flex lg:gap-3">
          <NavMenu isScrolled={!isTransparent} isLoggedIn={isLoggedIn} />
          <NavbarSearchTrigger
            variant="desktop"
            isTransparent={isTransparent}
            onClick={() => setSearchOpen(true)}
          />
        </div>

        {/* Right Quiet Actions / Mobile Trigger */}
        <div className="flex shrink-0 items-center gap-3 sm:gap-4">
          <Link
            href="/saved"
            aria-label={`Saved properties (${savedIds.length})`}
            title="Saved Residences"
            className={cn(
              "inline-flex items-center gap-1.5 text-xs font-medium transition-colors",
              isTransparent
                ? "text-white/90 hover:text-white"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Bookmark
              className={cn(
                "size-3.5",
                savedIds.length > 0 &&
                  (isTransparent
                    ? "fill-white text-white"
                    : "fill-accent text-accent")
              )}
            />
            <span className="hidden lg:inline">Saved</span>
            {savedIds.length > 0 && (
              <span
                className={cn(
                  "text-[11px] font-medium",
                  isTransparent ? "text-white" : "text-accent"
                )}
              >
                ({savedIds.length})
              </span>
            )}
          </Link>

          <ThemeToggle
            isTransparent={isTransparent}
            className="hidden sm:inline-flex"
          />

          <Link
            href="/contact-us"
            className={cn(
              "hidden rounded-[4px] px-4 py-2 text-xs font-medium whitespace-nowrap transition-colors sm:inline-flex",
              isTransparent
                ? "border border-white/75 bg-transparent text-white hover:bg-white hover:text-[#171716] hover:[text-shadow:none]"
                : "bg-primary text-primary-foreground hover:opacity-90"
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

      <NavbarSearchModal open={searchOpen} onOpenChange={setSearchOpen} />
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
