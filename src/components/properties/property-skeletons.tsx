import { MotionPulse } from "@/components/motion/primitives";

export function PropertyCardSkeletonGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:gap-12">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex flex-col overflow-hidden rounded-xl bg-card"
        >
          <MotionPulse className="aspect-4/3 w-full bg-muted" />
          <div className="flex flex-1 flex-col justify-between p-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <MotionPulse className="h-5 w-28 rounded-lg bg-muted" />
                <MotionPulse className="h-4 w-16 rounded-lg bg-muted" />
              </div>
              <MotionPulse className="h-6 w-3/4 rounded-lg bg-muted" />
              <MotionPulse className="h-3.5 w-1/2 rounded-lg bg-muted/80" />
              <div className="border-t border-border/60 pt-3">
                <MotionPulse className="h-3.5 w-40 rounded-lg bg-muted" />
              </div>
            </div>

            <div className="mt-6 flex gap-2.5">
              <MotionPulse className="h-10 flex-1 rounded-lg bg-muted" />
              <MotionPulse className="size-10 rounded-lg bg-muted" />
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
      <div className="grid grid-cols-1 gap-3 overflow-hidden rounded-lg md:grid-cols-3">
        <MotionPulse className="aspect-4/3 h-full w-full bg-muted md:col-span-2" />
        <div className="hidden grid-rows-2 gap-3 md:grid">
          <MotionPulse className="h-full w-full bg-muted/80" />
          <MotionPulse className="h-full w-full bg-muted/80" />
        </div>
      </div>
      <div className="flex items-center gap-2 overflow-hidden">
        {Array.from({ length: 4 }).map((_, i) => (
          <MotionPulse
            key={i}
            className="h-12 w-16 shrink-0 rounded-lg bg-muted"
          />
        ))}
      </div>
    </div>
  );
}
