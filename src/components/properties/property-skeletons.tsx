export function PropertyCardSkeletonGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:gap-12">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex flex-col overflow-hidden rounded-[2px] bg-card"
        >
          <div className="aspect-[4/3] w-full animate-pulse bg-muted" />
          <div className="flex flex-1 flex-col justify-between p-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="h-5 w-28 animate-pulse rounded-[4px] bg-muted" />
                <div className="h-4 w-16 animate-pulse rounded-[4px] bg-muted" />
              </div>
              <div className="h-6 w-3/4 animate-pulse rounded-[4px] bg-muted" />
              <div className="h-3.5 w-1/2 animate-pulse rounded-[4px] bg-muted/80" />
              <div className="border-t border-border/60 pt-3">
                <div className="h-3.5 w-40 animate-pulse rounded-[4px] bg-muted" />
              </div>
            </div>

            <div className="mt-6 flex gap-2.5">
              <div className="h-10 flex-1 animate-pulse rounded-[4px] bg-muted" />
              <div className="size-10 animate-pulse rounded-[4px] bg-muted" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function PropertyGallerySkeleton() {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 overflow-hidden rounded-[2px] md:grid-cols-3">
        <div className="aspect-[4/3] h-full w-full animate-pulse bg-muted md:col-span-2" />
        <div className="hidden grid-rows-2 gap-3 md:grid">
          <div className="h-full w-full animate-pulse bg-muted/80" />
          <div className="h-full w-full animate-pulse bg-muted/80" />
        </div>
      </div>
      <div className="flex items-center gap-2 overflow-hidden">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-12 w-16 shrink-0 animate-pulse rounded-[2px] bg-muted"
          />
        ))}
      </div>
    </div>
  );
}
