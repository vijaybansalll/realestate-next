import { PropertyCardSkeletonGrid } from "@/components/properties/property-skeletons";

export default function PropertiesLoading() {
  return (
    <main className="min-h-screen bg-background pt-24 pb-20 text-foreground transition-colors duration-200">
      <div className="w-full px-5 sm:px-8 lg:px-14">
        {/* Breadcrumb Skeleton */}
        <div className="mb-6 flex items-center gap-2">
          <div className="h-3.5 w-12 animate-pulse rounded-[4px] bg-secondary" />
          <span className="text-muted-foreground">/</span>
          <div className="h-3.5 w-24 animate-pulse rounded-[4px] bg-secondary" />
        </div>

        {/* Header Skeleton */}
        <div className="mb-8 flex flex-col gap-4 border-b border-border pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="h-4 w-28 animate-pulse rounded-[4px] bg-secondary" />
              <div className="h-4 w-32 animate-pulse rounded-full bg-secondary" />
            </div>
            <div className="h-10 w-80 animate-pulse rounded-[2px] bg-secondary sm:w-96" />
            <div className="h-4 max-w-xl animate-pulse rounded-[2px] bg-secondary/70" />
          </div>
          <div className="hidden h-8 w-36 animate-pulse rounded-[4px] bg-secondary sm:block" />
        </div>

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
