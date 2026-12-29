import { PropertyCardSkeletonGrid } from "@/components/properties/property-skeletons";
import { MotionPulse } from "@/components/motion/primitives";

export default function SavedLoading() {
  return (
    <main className="min-h-screen bg-background pb-24">
      <section
        data-page-hero="true"
        className="relative flex min-h-[38svh] items-end bg-black px-5 pt-32 pb-10 sm:min-h-[44svh] sm:px-8 sm:pt-36 sm:pb-12 lg:px-14"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-linear-to-b from-black/70 via-black/35 to-transparent sm:h-40"
        />
        <div className="space-y-2">
          <MotionPulse className="h-4 w-28 rounded-lg bg-white/15" />
          <MotionPulse className="h-9 w-64 rounded-lg bg-white/20" />
        </div>
      </section>
      <div className="w-full px-5 pt-10 sm:px-8 sm:pt-14 lg:px-14">
        <PropertyCardSkeletonGrid count={3} />
      </div>
    </main>
  );
}
