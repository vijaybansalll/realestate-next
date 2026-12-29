"use client";

import { useCallback, useEffect, useRef, useState, Suspense } from "react";
import { Bookmark, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLenis } from "lenis/react";
import { Logo } from "@/components/layout/logo";
import { ScrollProgressRule } from "@/components/motion/scroll-choreography";
import { MorphNumber } from "@/components/motion/morph-text";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { useVisitorPreferences } from "@/lib/visitor-preferences";
import { NavigationSheet } from "./navigation-sheet";
import { NavbarSearchModal, NavbarSearchTrigger } from "./navbar-search";
import { cn } from "@/lib/utils";

interface NavbarProps {
  initialAuthenticated?: boolean;
}

const PRIMARY_LINKS = [
  { label: "Residences", href: "/properties" },
  { label: "Map", href: "/#locations-map" },
  { label: "How it works", href: "/#platform-showcase" },
] as const;

function NavbarContent({ initialAuthenticated = false }: NavbarProps) {
  const pathname = usePathname();
  const headerRef = useRef<HTMLElement>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(initialAuthenticated);
  const [hasHero, setHasHero] = useState(true);
  const [hasScrolledPastHero, setHasScrolledPastHero] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchVariant, setSearchVariant] = useState<"desktop" | "mobile">(
    "desktop"
  );
  const { savedIds } = useVisitorPreferences();

  const openSearchModal = useCallback((variant: "desktop" | "mobile") => {
    setSearchVariant(variant);
    setSearchOpen(true);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchVariant(window.innerWidth < 768 ? "mobile" : "desktop");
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
    const headerHeight = headerRef.current?.offsetHeight ?? 72;
    const next = hero.getBoundingClientRect().bottom <= headerHeight;
    setHasScrolledPastHero((prev) => (prev === next ? prev : next));
  }, []);

  useLenis(updateScrollState);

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
        "fixed inset-x-0 top-0 z-50 h-16 transition-[background-color,border-color,backdrop-filter,color,opacity] duration-300 sm:h-[72px]",
        isTransparent
          ? "border-b border-white/10 bg-gradient-to-b from-black/50 to-transparent [text-shadow:0_1px_10px_rgb(0_0_0/0.45)]"
          : "border-b border-border/80 bg-background/90 backdrop-blur-xl"
      )}
    >
      <div className="mx-auto flex h-full w-full max-w-[1440px] items-center justify-between gap-2 px-3.5 sm:gap-5 sm:px-8 lg:px-14">
        {/* Left: Brand + Quiet Primary Navigation */}
        <div className="flex shrink-0 items-center gap-7 lg:gap-9">
          <Link
            href="/"
            className="group flex items-center gap-2 transition-opacity hover:opacity-85"
            aria-label="Home"
          >
            <Logo
              className={cn(
                "h-6 w-auto text-[1.15rem] transition-colors sm:h-8 sm:text-[1.5rem]",
                isTransparent ? "text-white" : "text-foreground"
              )}
            />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 xl:flex"
          >
            {PRIMARY_LINKS.map((item) => {
              const isActive =
                item.href === "/properties"
                  ? pathname?.startsWith("/properties")
                  : false;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative text-[13px] font-medium whitespace-nowrap transition-colors",
                    isTransparent
                      ? isActive
                        ? "text-white"
                        : "text-white/80 hover:text-white"
                      : isActive
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-1 h-px bg-accent"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Center: Compact Search Trigger */}
        <div className="flex min-w-0 flex-1 items-center justify-center px-1 md:hidden">
          <NavbarSearchTrigger
            variant="mobile"
            isTransparent={isTransparent}
            hiddenForModal={searchOpen && searchVariant === "mobile"}
            onClick={() => openSearchModal("mobile")}
          />
        </div>

        <div className="hidden min-w-0 flex-1 items-center justify-center px-2 md:flex">
          <NavbarSearchTrigger
            variant="desktop"
            isTransparent={isTransparent}
            hiddenForModal={searchOpen && searchVariant === "desktop"}
            onClick={() => openSearchModal("desktop")}
            className="h-9 max-w-sm lg:max-w-md"
          />
        </div>

        {/* Right: Actions Cluster */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          {isLoggedIn && (
            <Link
              href="/admin"
              aria-label="Admin Portal"
              title="Admin Portal"
              className={cn(
                "hidden size-9 cursor-pointer items-center justify-center rounded-full border border-transparent transition-colors sm:inline-flex",
                isTransparent
                  ? "text-white hover:border-white/25 hover:bg-white/10"
                  : "text-foreground hover:border-border hover:bg-secondary"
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
            className={cn(
              "relative hidden size-9 cursor-pointer items-center justify-center rounded-full border border-transparent transition-colors sm:inline-flex",
              isTransparent
                ? "text-white hover:border-white/25 hover:bg-white/10"
                : "text-foreground hover:border-border hover:bg-secondary"
            )}
          >
            <Bookmark
              className={cn(
                "size-4 shrink-0 transition-colors",
                savedIds.length > 0
                  ? isTransparent
                    ? "fill-white text-white"
                    : "fill-accent text-accent"
                  : undefined
              )}
            />
            {savedIds.length > 0 && (
              <span
                className={cn(
                  "absolute top-1 right-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-1 text-[9px] font-semibold tabular-nums",
                  isTransparent
                    ? "bg-[#f0c446] text-[#0b0b0a]"
                    : "bg-accent text-accent-foreground"
                )}
              >
                <MorphNumber>{savedIds.length}</MorphNumber>
              </span>
            )}
          </Link>

          <ThemeToggle
            isTransparent={isTransparent}
            plain={true}
            className="hidden sm:inline-flex"
          />

          <Link
            href="/contact-us"
            className={cn(
              "hidden h-9 items-center rounded-full px-4 text-xs font-medium whitespace-nowrap transition-colors sm:inline-flex",
              isTransparent
                ? "border border-white/70 bg-white/10 text-white backdrop-blur-sm hover:bg-white hover:text-black hover:text-shadow-none"
                : "bg-foreground text-background hover:bg-accent hover:text-accent-foreground"
            )}
          >
            Private Inquiry
          </Link>

          <NavigationSheet
            isScrolled={!isTransparent}
            isLoggedIn={isLoggedIn}
            savedCount={savedIds.length}
            plainTrigger={true}
            onOpen={syncAuthStatus}
          />
        </div>
      </div>

      <NavbarSearchModal
        open={searchOpen}
        onOpenChange={setSearchOpen}
        bindShortcut={false}
        sourceVariant={searchVariant}
      />

      <ScrollProgressRule visible={!isTransparent} />
    </header>
  );
}

export function Navbar({ initialAuthenticated = false }: NavbarProps) {
  return (
    <Suspense
      fallback={
        <header className="fixed inset-x-0 top-0 z-50 h-16 border-b border-border/70 bg-background/95 backdrop-blur-md sm:h-[72px]">
          <div className="mx-auto flex h-full w-full max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-14">
            <Link
              href="/"
              className="group flex items-center gap-2"
              aria-label="Home"
            >
              <Logo className="h-7 w-auto text-foreground sm:h-8" />
            </Link>
          </div>
        </header>
      }
    >
      <NavbarContent initialAuthenticated={initialAuthenticated} />
    </Suspense>
  );
}

export default Navbar;
