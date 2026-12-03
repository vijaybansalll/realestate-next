import { PropertyGallerySkeleton } from "@/components/properties/property-skeletons";

export default function PropertyDetailLoading() {
  return (
    <main className="min-h-screen bg-background pt-24 pb-20 text-foreground transition-colors duration-200">
      <div className="w-full px-5 sm:px-8 lg:px-14">
        {/* Navigation & Breadcrumb Skeleton */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="h-8 w-32 animate-pulse rounded-[4px] border border-border bg-card" />

          <div className="flex items-center gap-2">
            <div className="h-3.5 w-10 animate-pulse rounded-[2px] bg-secondary" />
            <span className="text-muted-foreground">/</span>
            <div className="h-3.5 w-14 animate-pulse rounded-[2px] bg-secondary" />
            <span className="text-muted-foreground">/</span>
            <div className="h-3.5 w-28 animate-pulse rounded-[2px] bg-secondary" />
          </div>
        </div>

        {/* Title Header Bar Skeleton */}
        <div className="mb-6 flex flex-col justify-between gap-4 border-b border-border pb-6 md:flex-row md:items-end">
          <div className="space-y-3">
            {/* Badges */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="h-6 w-24 animate-pulse rounded-full bg-secondary" />
              <div className="h-6 w-32 animate-pulse rounded-full bg-secondary" />
              <div className="h-6 w-20 animate-pulse rounded-full bg-secondary" />
            </div>

            {/* Title */}
            <div className="h-9 w-72 animate-pulse rounded-[2px] bg-secondary sm:w-96 md:h-10" />

            {/* Location */}
            <div className="h-4 w-48 animate-pulse rounded-[2px] bg-secondary/80" />
          </div>

          {/* Pricing & Area */}
          <div className="flex flex-row items-baseline justify-between gap-4 border-t border-border pt-4 md:flex-col md:items-end md:border-t-0 md:pt-0">
            <div className="space-y-1 md:text-right">
              <div className="h-3.5 w-20 animate-pulse rounded-[2px] bg-secondary md:ml-auto" />
              <div className="h-8 w-36 animate-pulse rounded-[2px] bg-secondary sm:h-9 md:ml-auto" />
            </div>
            <div className="h-6 w-28 animate-pulse rounded-[4px] bg-secondary" />
          </div>
        </div>

        {/* Gallery & Thumbnail Skeleton */}
        <div className="mb-12">
          <PropertyGallerySkeleton />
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
