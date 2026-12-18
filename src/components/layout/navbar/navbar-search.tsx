"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Building2,
  CornerDownLeft,
  MapPin,
  Search,
  X,
} from "lucide-react";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import {
  MOTION_EASE,
  MOTION_SPRING,
  MotionLayoutPill,
} from "@/components/motion/reveal";
import { useProperties } from "@/hooks";
import { LOCATION_OPTIONS } from "@/components/properties/constants";
import { buildPropertiesSearchHref } from "@/components/properties/use-property-filters";
import { formatShortPrice } from "@/lib/geo";
import { triggerLadderNavigation } from "@/lib/transition-chrome";
import type { Property } from "@/types";
import { cn } from "@/lib/utils";

const PURPOSE_OPTIONS = [
  { value: "all", label: "All" },
  { value: "buy", label: "Buy" },
  { value: "rent", label: "Rent" },
] as const;

type ModalActionItem =
  | { kind: "apply-search"; id: string }
  | { kind: "area"; id: string; value: string; label: string }
  | { kind: "property"; id: string; property: Property };

export interface NavbarSearchTriggerProps {
  variant: "desktop" | "mobile";
  isTransparent: boolean;
  hiddenForModal?: boolean;
  onClick: () => void;
  className?: string;
}

export function NavbarSearchTrigger({
  variant,
  isTransparent,
  hiddenForModal = false,
  onClick,
  className,
}: NavbarSearchTriggerProps) {
  const isMobile = variant === "mobile";
  const sizeClassName = isMobile
    ? "h-9 w-full max-w-xs px-3 text-xs"
    : "h-10 w-full max-w-md px-4 text-xs sm:text-sm lg:max-w-xl";

  const isDesktopMorph = variant === "desktop";

  if (hiddenForModal && isDesktopMorph) {
    return (
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none opacity-0",
          sizeClassName,
          className
        )}
      />
    );
  }

  return (
    <motion.button
      type="button"
      layoutId={isDesktopMorph ? "header-search-morph-desktop" : undefined}
      transition={MOTION_SPRING}
      style={isDesktopMorph ? { borderRadius: 20 } : undefined}
      onClick={onClick}
      aria-label="Open property search"
      className={cn(
        "group flex cursor-pointer items-center justify-between gap-2 rounded-full border text-left transition-colors",
        sizeClassName,
        hiddenForModal && "pointer-events-none opacity-0",
        isTransparent
          ? "border-white/40 bg-black/45 text-white hover:border-white/70 hover:bg-black/60 md:backdrop-blur-md"
          : "border-border bg-card text-foreground hover:border-foreground/50 hover:bg-secondary/60",
        className
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        <Search
          className={cn(
            "size-3.5 shrink-0",
            isTransparent ? "text-white/90" : "text-foreground"
          )}
        />
        <span
          className={cn(
            "truncate",
            isTransparent
              ? "text-white/85 group-hover:text-white"
              : "text-muted-foreground group-hover:text-foreground"
          )}
        >
          {isMobile ? "Search..." : "Search properties..."}
        </span>
      </span>

      {!isMobile && (
        <KbdGroup className="hidden shrink-0 lg:inline-flex">
          <Kbd
            className={cn(
              "border px-1 text-[10px]",
              isTransparent
                ? "border-white/25 bg-white/10 text-white/90"
                : "border-border bg-secondary/80 text-muted-foreground"
            )}
          >
            Cmd+K
          </Kbd>
        </KbdGroup>
      )}
    </motion.button>
  );
}

export interface NavbarSearchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bindShortcut?: boolean;
  sourceVariant?: "desktop" | "mobile";
}

export function NavbarSearchModal({
  open,
  onOpenChange,
  bindShortcut = true,
  sourceVariant = "desktop",
}: NavbarSearchModalProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [query, setQuery] = useState("");
  const [purpose, setPurpose] = useState<"all" | "buy" | "rent">("all");
  const [activeIndex, setActiveIndex] = useState(0);

  const { properties } = useProperties({ enabled: open });

  // Global Cmd+K / Ctrl+K shortcut to toggle search modal
  useEffect(() => {
    if (!bindShortcut) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [bindShortcut, onOpenChange, open]);

  // Auto-focus search input after initial mobile open settles so keyboard resize does not stutter animation
  useEffect(() => {
    if (!open) return;
    const delayMs = sourceVariant === "mobile" ? 240 : 30;
    const id = window.setTimeout(() => {
      inputRef.current?.focus();
    }, delayMs);
    return () => window.clearTimeout(id);
  }, [open, sourceVariant]);

  const matchingProperties = useMemo(() => {
    const q = query.trim().toLowerCase();
    return properties.filter((p) => {
      if (purpose !== "all" && p.purpose !== purpose) return false;
      if (!q) return true;
      return (
        p.id.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q) ||
        p.type.toLowerCase().includes(q) ||
        p.size.toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q) ||
        Boolean(p.features?.some((f) => f.toLowerCase().includes(q)))
      );
    });
  }, [properties, purpose, query]);

  const matchingAreas = useMemo(() => {
    const q = query.trim().toLowerCase();
    const areas = LOCATION_OPTIONS.filter((opt) => opt.value !== "all");
    if (!q) return areas.slice(0, 4);
    return areas.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.value.toLowerCase().includes(q)
    );
  }, [query]);

  const actionItems = useMemo<ModalActionItem[]>(() => {
    const items: ModalActionItem[] = [
      { kind: "apply-search", id: "apply-search" },
    ];
    for (const prop of matchingProperties.slice(0, 5)) {
      items.push({ kind: "property", id: `prop-${prop.id}`, property: prop });
    }
    for (const area of matchingAreas) {
      items.push({
        kind: "area",
        id: `area-${area.value}`,
        value: area.value,
        label: area.label,
      });
    }
    return items;
  }, [matchingProperties, matchingAreas]);

  const clampedActiveIndex =
    actionItems.length > 0 ? Math.min(activeIndex, actionItems.length - 1) : 0;

  const navigateAndClose = useCallback(
    (href: string) => {
      onOpenChange(false);
      triggerLadderNavigation(href, () => router.push(href));
    },
    [onOpenChange, router]
  );

  const submitCatalogSearch = useCallback(() => {
    const href = buildPropertiesSearchHref({
      purpose,
      search: query,
    });
    navigateAndClose(href);
  }, [navigateAndClose, purpose, query]);

  const activateItem = useCallback(
    (item: ModalActionItem) => {
      if (item.kind === "apply-search") {
        submitCatalogSearch();
        return;
      }
      if (item.kind === "area") {
        navigateAndClose(
          buildPropertiesSearchHref({
            purpose,
            location: item.value,
          })
        );
        return;
      }
      navigateAndClose(`/properties/${item.property.id}`);
    },
    [navigateAndClose, purpose, submitCatalogSearch]
  );

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (actionItems.length > 0) {
        setActiveIndex((prev) => (prev + 1) % actionItems.length);
      }
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (actionItems.length > 0) {
        setActiveIndex(
          (prev) => (prev - 1 + actionItems.length) % actionItems.length
        );
      }
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const target = actionItems[clampedActiveIndex];
      if (target) {
        activateItem(target);
      } else {
        submitCatalogSearch();
      }
    }
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal keepMounted>
            <DialogPrimitive.Backdrop
              render={
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18, ease: MOTION_EASE }}
                />
              }
              className="fixed inset-0 z-50 bg-black/65 dark:bg-black/80"
            />
            <DialogPrimitive.Popup
              data-lenis-prevent
              aria-label="Search real estate"
              className="pointer-events-none fixed inset-0 z-50 flex items-start justify-center px-3 pt-4 outline-none sm:pt-[12vh]"
            >
              <motion.div
                layoutId={
                  sourceVariant === "desktop"
                    ? "header-search-morph-desktop"
                    : undefined
                }
                layoutDependency={open}
                initial={
                  sourceVariant === "mobile"
                    ? { opacity: 0, y: -22, scale: 0.94 }
                    : false
                }
                animate={
                  sourceVariant === "mobile"
                    ? { opacity: 1, y: 0, scale: 1 }
                    : undefined
                }
                exit={
                  sourceVariant === "mobile"
                    ? { opacity: 0, y: -16, scale: 0.96 }
                    : undefined
                }
                transition={{
                  type: "spring",
                  stiffness: 420,
                  damping: 34,
                  mass: 0.8,
                }}
                style={{
                  borderRadius: 10,
                  transformOrigin: "top center",
                }}
                className="pointer-events-auto flex h-[min(34rem,calc(100dvh-2rem))] w-full max-w-xl transform-gpu flex-col overflow-hidden border border-border bg-popover text-popover-foreground shadow-xl will-change-transform"
              >
                {/* Modal Header: Search Input */}
                <div className="flex shrink-0 items-center gap-2.5 border-b border-border px-4 py-3">
                  <Search className="size-4 shrink-0 text-accent" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setActiveIndex(0);
                    }}
                    onKeyDown={handleInputKeyDown}
                    placeholder="Search address, listing ID, neighbourhood, or estate..."
                    aria-label="Search real estate by address, listing ID, neighbourhood, or estate"
                    className="h-7 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("");
                        setActiveIndex(0);
                        inputRef.current?.focus();
                      }}
                      aria-label="Clear search"
                      className="cursor-pointer rounded-sm p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                  <DialogPrimitive.Close
                    aria-label="Close search modal"
                    className="cursor-pointer rounded-sm p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
                  >
                    <Kbd className="border border-border bg-secondary px-1.5 text-[10px]">
                      Esc
                    </Kbd>
                  </DialogPrimitive.Close>
                </div>

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.14, ease: MOTION_EASE }}
                  className="flex min-h-0 flex-1 flex-col overflow-hidden"
                >
                  {/* Purpose Quick Filters */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-secondary/35 px-4 py-2.5">
                    <div
                      role="group"
                      aria-label="Listing purpose"
                      className="inline-flex rounded-lg border border-border bg-background p-0.5"
                    >
                      {PURPOSE_OPTIONS.map((opt) => {
                        const isSelected = purpose === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => {
                              setPurpose(opt.value);
                              setActiveIndex(0);
                            }}
                            className={cn(
                              "relative cursor-pointer rounded-md px-3 py-1 text-xs font-medium transition-colors",
                              isSelected
                                ? "text-primary-foreground"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {isSelected && (
                              <MotionLayoutPill
                                layoutId="navbar-search-purpose-pill"
                                className="bg-primary"
                              />
                            )}
                            <span className="relative z-10">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Categorized Results List */}
                  <div
                    data-lenis-prevent
                    className="custom-scrollbar flex-1 overflow-y-auto p-2"
                  >
                    {/* Primary Action: Redirect to /properties with applied filters */}
                    <div className="mb-2">
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIndex(0)}
                        onClick={submitCatalogSearch}
                        className={cn(
                          "flex w-full cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2.5 text-left transition-colors",
                          clampedActiveIndex === 0
                            ? "bg-secondary text-foreground"
                            : "hover:bg-secondary/60"
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                            <Search className="size-3.5" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-foreground sm:text-sm">
                              {query.trim()
                                ? `Search "${query.trim()}" in Properties`
                                : "Browse Matching Properties"}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {matchingProperties.length}{" "}
                              {matchingProperties.length === 1
                                ? "residence"
                                : "residences"}{" "}
                              {purpose === "buy"
                                ? "for sale"
                                : purpose === "rent"
                                  ? "for rent"
                                  : "available"}
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-accent">
                          <span>View all</span>
                          <ArrowRight className="size-3.5" />
                        </span>
                      </button>
                    </div>

                    {/* Matching Residences */}
                    {matchingProperties.length > 0 && (
                      <div className="mb-2">
                        <p className="px-3 py-1.5 text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                          Residences
                        </p>
                        <div className="space-y-0.5">
                          {matchingProperties.slice(0, 5).map((prop, idx) => {
                            const itemIndex = 1 + idx;
                            const isActive = clampedActiveIndex === itemIndex;
                            return (
                              <button
                                key={prop.id}
                                type="button"
                                onMouseEnter={() => setActiveIndex(itemIndex)}
                                onClick={() =>
                                  navigateAndClose(`/properties/${prop.id}`)
                                }
                                className={cn(
                                  "flex w-full cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-left transition-colors",
                                  isActive
                                    ? "bg-secondary text-foreground"
                                    : "hover:bg-secondary/60"
                                )}
                              >
                                <div className="flex min-w-0 items-center gap-3">
                                  <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-secondary">
                                    {prop.image ? (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img
                                        src={prop.image}
                                        alt={prop.title}
                                        loading="lazy"
                                        decoding="async"
                                        className="h-full w-full object-cover"
                                      />
                                    ) : (
                                      <Building2 className="size-4 text-muted-foreground" />
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-medium text-foreground sm:text-sm">
                                      {prop.title}
                                    </p>
                                    <p className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                                      <MapPin className="size-3 shrink-0 text-accent" />
                                      <span className="truncate">
                                        {prop.location}
                                      </span>
                                    </p>
                                  </div>
                                </div>

                                <div className="shrink-0 text-right">
                                  <p className="font-mono text-xs font-semibold text-foreground">
                                    {formatShortPrice(
                                      prop.price,
                                      prop.purpose,
                                      prop.formattedPrice,
                                      prop.currency
                                    )}
                                  </p>
                                  <p className="text-[10px] text-muted-foreground uppercase">
                                    {prop.purpose === "buy" ? "Buy" : "Rent"}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Locations / Areas */}
                    {matchingAreas.length > 0 && (
                      <div>
                        <p className="px-3 py-1.5 text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                          Areas &amp; Regions
                        </p>
                        <div className="space-y-0.5">
                          {matchingAreas.map((area, idx) => {
                            const itemIndex =
                              1 + Math.min(matchingProperties.length, 5) + idx;
                            const isActive = clampedActiveIndex === itemIndex;
                            return (
                              <button
                                key={area.value}
                                type="button"
                                onMouseEnter={() => setActiveIndex(itemIndex)}
                                onClick={() =>
                                  navigateAndClose(
                                    buildPropertiesSearchHref({
                                      purpose,
                                      location: area.value,
                                    })
                                  )
                                }
                                className={cn(
                                  "flex w-full cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-left transition-colors",
                                  isActive
                                    ? "bg-secondary text-foreground"
                                    : "hover:bg-secondary/60"
                                )}
                              >
                                <span className="flex min-w-0 items-center gap-2.5">
                                  <MapPin className="size-3.5 shrink-0 text-accent" />
                                  <span className="truncate text-xs font-medium text-foreground sm:text-sm">
                                    {area.label}
                                  </span>
                                </span>
                                <span className="shrink-0 text-[11px] text-muted-foreground">
                                  Filter area
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {matchingProperties.length === 0 &&
                      matchingAreas.length === 0 && (
                        <div className="px-4 py-6 text-center text-xs text-muted-foreground">
                          Press{" "}
                          <strong className="font-medium text-foreground">
                            Enter
                          </strong>{" "}
                          to search &ldquo;{query.trim()}&rdquo; across the
                          properties catalog.
                        </div>
                      )}
                  </div>

                  {/* Modal Footer */}
                  <div className="flex items-center justify-between border-t border-border bg-secondary/35 px-4 py-2.5 text-[11px] text-muted-foreground">
                    <div className="hidden items-center gap-3 sm:flex">
                      <span className="inline-flex items-center gap-1">
                        <Kbd className="border border-border bg-background px-1 text-[10px]">
                          <ArrowUp className="size-2.5" />
                        </Kbd>
                        <Kbd className="border border-border bg-background px-1 text-[10px]">
                          <ArrowDown className="size-2.5" />
                        </Kbd>
                        Navigate
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Kbd className="border border-border bg-background px-1 text-[10px]">
                          <CornerDownLeft className="size-2.5" />
                        </Kbd>
                        Open
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={submitCatalogSearch}
                      className="ml-auto inline-flex cursor-pointer items-center gap-1.5 font-medium text-foreground hover:text-accent"
                    >
                      <span>Open filtered results</span>
                      <ArrowRight className="size-3.5" />
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            </DialogPrimitive.Popup>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}
