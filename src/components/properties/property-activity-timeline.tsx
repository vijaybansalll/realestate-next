import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Sparkles,
  Tag,
} from "lucide-react";
import type { Property } from "@/types";
import {
  buildListingActivityTimeline,
  evaluateListingFreshness,
  resolveListingStatus,
} from "@/lib/freshness";
import { ListingStatusBadge } from "./listing-freshness-badge";

export function PropertyActivityTimeline({ property }: { property: Property }) {
  const status = resolveListingStatus(property);
  const timeline = buildListingActivityTimeline(property);
  const referenceMs = new Date(
    timeline[0]?.dateIso ||
      property.updatedAt ||
      property.createdAt ||
      "2026-12-01T00:00:00Z"
  ).getTime();
  const freshness = evaluateListingFreshness(property, referenceMs);

  return (
    <section
      aria-label="Listing activity and status history"
      className="rounded-[6px] border border-border bg-card p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
            <CalendarClock className="size-3.5 text-accent" />
            Activity &amp; Status History
          </span>
          <h2 className="mt-1 font-heading text-2xl font-normal tracking-tight text-foreground">
            Listing Timeline
          </h2>
        </div>

        <ListingStatusBadge status={status} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 border-b border-border/70 pb-4 text-xs sm:grid-cols-3">
        <div>
          <span className="block text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
            Added
          </span>
          <span className="mt-0.5 block font-medium text-foreground">
            {freshness.createdDateFormatted}
          </span>
        </div>
        <div>
          <span className="block text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
            Last Updated
          </span>
          <span className="mt-0.5 block font-medium text-foreground">
            {freshness.updatedDateFormatted}
          </span>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <span className="block text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
            Current Offering
          </span>
          <span className="mt-0.5 block font-medium text-foreground">
            {property.formattedPrice}
          </span>
        </div>
      </div>

      {timeline.length === 0 ? (
        <p className="mt-4 text-xs text-muted-foreground">
          No historical price changes or status updates recorded yet.
        </p>
      ) : (
        <ol className="relative mt-5 space-y-5 border-l border-border pl-5">
          {timeline.map((event, idx) => {
            const isPriceDrop =
              event.type === "price-change" &&
              typeof event.price === "number" &&
              typeof event.previousPrice === "number" &&
              event.price < event.previousPrice;

            const Icon =
              event.type === "price-change"
                ? isPriceDrop
                  ? ArrowDownRight
                  : ArrowUpRight
                : event.type === "listed"
                  ? Sparkles
                  : event.type === "status-change"
                    ? Tag
                    : Clock;

            return (
              <li key={event.id} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute top-0.5 -left-6.75 flex size-3.5 items-center justify-center rounded-full border border-accent bg-card text-accent"
                >
                  {idx === 0 ? (
                    <CheckCircle2 className="size-2.5" />
                  ) : (
                    <Icon className="size-2.5" />
                  )}
                </span>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-medium text-foreground">
                    {event.title}
                  </p>
                  <span className="text-[11px] text-muted-foreground">
                    {event.dateFormatted}
                  </span>
                </div>
                {event.detail && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {event.detail}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
