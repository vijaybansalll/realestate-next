import { PropertyCardSkeletonGrid } from "@/components/properties/property-skeletons";

export default function PropertiesLoading() {
  return (
    <main className="min-h-screen bg-background pb-20 text-foreground transition-colors duration-200">
      <section
        data-page-hero="true"
        className="relative mb-10 flex min-h-[56svh] items-end bg-[#171716] px-5 pt-36 pb-12 sm:min-h-[62svh] sm:px-8 sm:pb-16 lg:px-14 lg:pb-20"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#f5f3ef]/80 via-[#f5f3ef]/40 to-transparent sm:h-40 dark:from-black/70 dark:via-black/35 dark:to-transparent"
        />
        <div className="w-full max-w-3xl space-y-3">
          <div className="h-3.5 w-36 animate-pulse rounded-[2px] bg-white/15" />
          <div className="h-10 w-80 animate-pulse rounded-[2px] bg-white/20 sm:w-96" />
          <div className="h-4 max-w-xl animate-pulse rounded-[2px] bg-white/10" />
        </div>
      </section>

      <div className="w-full px-5 sm:px-8 lg:px-14">

        {/* Control Bar Skeleton */}
        <div className="mb-6 flex flex-col gap-4 border-y border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 items-center gap-3">
            <div className="h-9 w-64 animate-pulse rounded-[4px] bg-secondary" />
            <div className="h-9 w-24 animate-pulse rounded-[4px] bg-secondary" />
          </div>
          <div className="flex items-center gap-4">
            <div className="h-4 w-28 animate-pulse rounded-[4px] bg-secondary" />
            <div className="h-8 w-36 animate-pulse rounded-[4px] bg-secondary" />
          </div>
        </div>

        {/* Cards Grid Skeleton */}
        <PropertyCardSkeletonGrid count={6} />
      </div>
    </main>
  );
}
