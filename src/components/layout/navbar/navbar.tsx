"use client";

import { useCallback, useEffect, useRef, useState, Suspense } from "react";
import dynamic from "next/dynamic";
import { Bookmark, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLenis } from "lenis/react";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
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
  const [isLoggedIn, setIsLoggedIn] = useState(initialAuthenticated);
  const [hasHero, setHasHero] = useState(true);
  const [hasScrolledPastHero, setHasScrolledPastHero] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [hasLoadedSearch, setHasLoadedSearch] = useState(false);
  const { savedIds } = useVisitorPreferences();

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
    const hero = document.querySelector<HTMLElement>("[data-page-hero]");
    if (!hero) {
      setHasHero(false);
      setHasScrolledPastHero(true);
      return;
    }

    setHasHero(true);
    const headerHeight = headerRef.current?.offsetHeight ?? 80;
    const next = hero.getBoundingClientRect().bottom <= headerHeight;
    setHasScrolledPastHero((prev) => (prev === next ? prev : next));
  }, []);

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
  }, [pathname, updateScrollState]);

  const syncAuthStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/session", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!res.ok) return;
      const json = (await res.json()) as { authenticated?: boolean };
      setIsLoggedIn(Boolean(json.authenticated));
    } catch {
      // Ignore transient network errors
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const refresh = () => {
      fetch("/api/auth/session", {
        cache: "no-store",
        credentials: "same-origin",
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((json: { authenticated?: boolean } | null) => {
          if (isMounted && json) {
            setIsLoggedIn(Boolean(json.authenticated));
          }
        })
        .catch(() => {});
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refresh();
      }
    };

    refresh();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      isMounted = false;
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [pathname]);

  const isTransparent = hasHero && !hasScrolledPastHero;

  return (
    <header
      ref={headerRef}
      className={cn(
        "fixed inset-x-0 top-0 z-50 h-16 transition-[background-color,border-color,backdrop-filter,color,opacity] duration-300 sm:h-20",
        isTransparent
          ? "border-b border-transparent bg-transparent dark:[text-shadow:0_1px_10px_rgb(0_0_0_/_0.5)]"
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
                isTransparent
                  ? "text-foreground dark:text-white"
                  : "text-foreground"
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

        {/* Right Quiet Actions & Hamburger Navigation Trigger */}
        <div className="flex shrink-0 items-center gap-3 sm:gap-4">
          {isLoggedIn && (
            <Link
              href="/admin"
              aria-label="Admin Portal"
              title="Admin Portal"
              className={cn(
                "hidden size-8 cursor-pointer items-center justify-center border-0 bg-transparent p-1 transition-colors sm:inline-flex",
                isTransparent
                  ? "text-foreground hover:text-accent dark:text-white dark:hover:text-white/75"
                  : "text-foreground hover:text-accent"
              )}
            >
              <User className="size-4 shrink-0" />
            </Link>
          )}

          <Link
            href="/saved"
            aria-label={`Saved properties (${savedIds.length})`}
            title={
              savedIds.length > 0
                ? `Saved Residences (${savedIds.length})`
                : "Saved Residences"
            }
            className="hidden size-8 cursor-pointer items-center justify-center border-0 bg-transparent p-1 transition-colors sm:inline-flex"
          >
            <Bookmark
              className={cn(
                "size-4 shrink-0 transition-colors",
                savedIds.length > 0
                  ? isTransparent
                    ? "fill-foreground text-foreground dark:fill-white dark:text-white"
                    : "fill-accent text-accent"
                  : isTransparent
                    ? "text-foreground hover:text-accent dark:text-white dark:hover:text-white/75"
                    : "text-foreground hover:text-accent"
              )}
            />
          </Link>

          <ThemeToggle
            isTransparent={isTransparent}
            plain={true}
            className="hidden sm:inline-flex"
          />

          <Link
            href="/contact-us"
            className={cn(
              "hidden rounded-[4px] px-4 py-2 text-xs font-medium whitespace-nowrap transition-colors sm:inline-flex",
              isTransparent
                ? "border border-[#242321]/55 bg-transparent text-foreground hover:bg-[#242321] hover:text-[#fbfaf7] dark:border-white/80 dark:text-white dark:hover:bg-white dark:hover:text-[#171716] dark:hover:[text-shadow:none]"
                : "bg-primary text-primary-foreground hover:opacity-90"
            )}
          >
            Private Inquiry
          </Link>

          {/* Hamburger Menu at the End of the Navbar */}
          <NavigationSheet
            isScrolled={!isTransparent}
            isLoggedIn={isLoggedIn}
            savedCount={savedIds.length}
            plainTrigger={true}
            onOpen={syncAuthStatus}
          />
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
