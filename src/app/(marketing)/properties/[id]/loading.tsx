import { PropertyGallerySkeleton } from "@/components/properties/property-skeletons";

export default function PropertyDetailLoading() {
  return (
    <main className="min-h-screen bg-background pb-20 text-foreground transition-colors duration-200">
      {/* Gallery Skeleton First */}
      <div data-page-hero="true" className="relative bg-[#171716]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-gradient-to-b from-[#f5f3ef]/80 via-[#f5f3ef]/40 to-transparent sm:h-40 dark:from-black/70 dark:via-black/35 dark:to-transparent"
        />
        <PropertyGallerySkeleton />
      </div>

      <div className="w-full px-5 pt-6 sm:px-8 sm:pt-8 lg:px-14">
        {/* Breadcrumb & Title Header Skeleton Below Gallery */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="h-8 w-32 animate-pulse rounded-[4px] border border-border bg-card" />
          <div className="h-3.5 w-48 animate-pulse rounded-[2px] bg-secondary" />
        </div>

        <div className="mb-12 flex flex-col justify-between gap-4 border-b border-border pb-8 md:flex-row md:items-end">
          <div className="space-y-3">
            <div className="h-4 w-44 animate-pulse rounded-[2px] bg-secondary" />
            <div className="h-10 w-72 animate-pulse rounded-[2px] bg-secondary sm:w-96" />
            <div className="h-4 w-48 animate-pulse rounded-[2px] bg-secondary/80" />
          </div>
          <div className="space-y-2 md:text-right">
            <div className="h-3.5 w-20 animate-pulse rounded-[2px] bg-secondary md:ml-auto" />
            <div className="h-9 w-36 animate-pulse rounded-[2px] bg-secondary md:ml-auto" />
          </div>
        </div>

        {/* Main Two-Column Layout */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
          {/* Left Column: Overview & Specifications */}
          <div className="space-y-10 lg:col-span-2">
            {/* Overview Section Skeleton */}
            <div className="space-y-4 rounded-[2px] border border-border bg-card p-6 sm:p-8">
              <div className="h-6 w-52 animate-pulse rounded-[2px] bg-secondary" />
              <div className="space-y-2 pt-2">
                <div className="h-4 w-full animate-pulse rounded-[2px] bg-secondary/80" />
                <div className="h-4 w-[94%] animate-pulse rounded-[2px] bg-secondary/80" />
                <div className="h-4 w-[98%] animate-pulse rounded-[2px] bg-secondary/80" />
                <div className="h-4 w-3/4 animate-pulse rounded-[2px] bg-secondary/80" />
              </div>
            </div>

            {/* Specifications Grid Skeleton */}
            <div className="rounded-[2px] border border-border bg-card p-6 sm:p-8">
              <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
                <div className="h-6 w-64 animate-pulse rounded-[2px] bg-secondary" />
                <div className="h-4 w-28 animate-pulse rounded-[2px] bg-secondary/70" />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4">
                {Array.from({ length: 12 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="flex h-24 flex-col justify-between rounded-[2px] border border-border bg-secondary/40 p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="size-5 animate-pulse rounded-[2px] bg-secondary" />
                      <div className="size-3 animate-pulse rounded-full bg-secondary/70" />
                    </div>
                    <div className="mt-2 space-y-1.5">
                      <div className="h-3 w-16 animate-pulse rounded-[2px] bg-secondary/70" />
                      <div className="h-4 w-20 animate-pulse rounded-[2px] bg-secondary" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Sticky Inquiry Form Skeleton */}
          <div className="space-y-6 lg:col-span-1">
            <div className="rounded-[2px] border border-border bg-card p-6 sm:p-7">
              <div className="space-y-2 border-b border-border pb-4">
                <div className="h-3.5 w-24 animate-pulse rounded-[2px] bg-secondary" />
                <div className="h-6 w-48 animate-pulse rounded-[2px] bg-secondary" />
                <div className="h-3.5 w-full animate-pulse rounded-[2px] bg-secondary/70" />
              </div>

              {/* Input Skeletons */}
              <div className="mt-5 space-y-4">
                {Array.from({ length: 3 }).map((_, fIdx) => (
                  <div key={fIdx} className="space-y-1.5">
                    <div className="h-3 w-20 animate-pulse rounded-[2px] bg-secondary/80" />
                    <div className="h-10 w-full animate-pulse rounded-[4px] border border-border bg-secondary/40" />
                  </div>
                ))}

                <div className="pt-2">
                  <div className="h-11 w-full animate-pulse rounded-[4px] border border-border bg-secondary" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Similar Estates Section Skeleton */}
        <section className="mt-20 border-t border-border pt-12">
          <div className="mb-8 flex items-end justify-between">
            <div className="space-y-2">
              <div className="h-3 w-28 animate-pulse rounded-[2px] bg-secondary" />
              <div className="h-6 w-64 animate-pulse rounded-[2px] bg-secondary" />
            </div>
            <div className="h-4 w-32 animate-pulse rounded-[2px] bg-secondary" />
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, cIdx) => (
              <div
                key={cIdx}
                className="overflow-hidden rounded-[2px] border border-border bg-card"
              >
                <div className="aspect-[4/3] w-full animate-pulse bg-secondary" />
                <div className="space-y-3 p-5">
                  <div className="h-5 w-3/4 animate-pulse rounded-[2px] bg-secondary" />
                  <div className="h-4 w-1/2 animate-pulse rounded-[2px] bg-secondary/70" />
                  <div className="mt-4 h-8 w-full animate-pulse rounded-[4px] bg-secondary/50" />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
