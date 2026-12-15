"use client";

import { useCallback, useEffect, useRef, useState, Suspense } from "react";
import dynamic from "next/dynamic";
import { Bookmark } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLenis } from "lenis/react";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { checkAuthStatus } from "@/app/(auth)/login/actions";
import { useVisitorPreferences } from "@/lib/visitor-preferences";
import { NavigationSheet } from "./navigation-sheet";
import { NavbarSearchTrigger } from "./navbar-search";
import { cn } from "@/lib/utils";

const LazyNavbarSearchModal = dynamic(
  () => import("./navbar-search").then((mod) => mod.NavbarSearchModal),
  { ssr: false }
);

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
  const [hasLoadedSearch, setHasLoadedSearch] = useState(false);
  const { savedIds } = useVisitorPreferences();
  const isHome = pathname === "/";

  const openSearchModal = useCallback(() => {
    setHasLoadedSearch(true);
    setSearchOpen(true);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setHasLoadedSearch(true);
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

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

  // Verify authentication status lazily only when crossing auth boundaries or opening mobile sheet
  const syncAuthStatus = useCallback(() => {
    const now = Date.now();
    if (
      lastAuthCheckAtRef.current > 0 &&
      now - lastAuthCheckAtRef.current < 60_000
    ) {
      return;
    }
    lastAuthCheckAtRef.current = now;
    checkAuthStatus().then((authed) => {
      setIsLoggedIn(authed);
    });
  }, []);

  useEffect(() => {
    const prevPath = prevPathRef.current;
    prevPathRef.current = pathname;
    const crossedAuthBoundary =
      prevPath.startsWith("/login") ||
      prevPath.startsWith("/admin") ||
      pathname.startsWith("/login") ||
      pathname.startsWith("/admin");

    if (!crossedAuthBoundary) return;

    let isMounted = true;
    lastAuthCheckAtRef.current = Date.now();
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
        "fixed inset-x-0 top-0 z-50 h-16 transition-[background-color,border-color,backdrop-filter,color,opacity] duration-300 sm:h-20",
        isTransparent
          ? "border-b border-white/15 bg-gradient-to-b from-[#171716]/75 via-[#171716]/45 to-[#171716]/15 backdrop-blur-[6px] [text-shadow:0_1px_10px_rgb(0_0_0_/_0.45)]"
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
            onClick={openSearchModal}
          />
        </div>

        {/* Desktop Centered Wide Search Bar */}
        <div className="hidden min-w-0 flex-1 items-center justify-center px-4 md:flex">
          <NavbarSearchTrigger
            variant="desktop"
            isTransparent={isTransparent}
            onClick={openSearchModal}
          />
        </div>

        {/* Right Quiet Actions / Mobile Trigger */}
        <div className="flex shrink-0 items-center gap-3 sm:gap-4">
          <Link
            href="/saved"
            aria-label={`Saved properties (${savedIds.length})`}
            title={
              savedIds.length > 0
                ? `Saved Residences (${savedIds.length})`
                : "Saved Residences"
            }
            className={cn(
              "inline-flex size-9 cursor-pointer items-center justify-center rounded-[4px] border transition-colors",
              isTransparent
                ? "border-white/40 bg-[#171716]/40 text-white backdrop-blur-md hover:border-white/70 hover:bg-[#171716]/60"
                : "border-border bg-card text-foreground hover:bg-secondary"
            )}
          >
            <Bookmark
              className={cn(
                "size-4 shrink-0",
                savedIds.length > 0
                  ? isTransparent
                    ? "fill-white text-white"
                    : "fill-accent text-accent"
                  : isTransparent
                    ? "text-white"
                    : "text-muted-foreground"
              )}
            />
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
                ? "border border-white/80 bg-[#171716]/40 text-white backdrop-blur-md hover:bg-white hover:text-[#171716] hover:[text-shadow:none]"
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
              onOpen={syncAuthStatus}
            />
          </div>
        </div>
      </div>

      {hasLoadedSearch && (
        <LazyNavbarSearchModal
          open={searchOpen}
          onOpenChange={setSearchOpen}
          bindShortcut={false}
        />
      )}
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
