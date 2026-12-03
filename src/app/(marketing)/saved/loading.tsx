import { PropertyCardSkeletonGrid } from "@/components/properties/property-skeletons";

export default function SavedLoading() {
  return (
    <main className="min-h-screen bg-background pt-24 pb-24">
      <div className="w-full px-5 sm:px-8 lg:px-14">
        <div className="mb-8 space-y-2 border-b border-border pb-6">
          <div className="h-4 w-28 animate-pulse rounded-[2px] bg-secondary" />
          <div className="h-9 w-64 animate-pulse rounded-[2px] bg-secondary" />
        </div>
        <PropertyCardSkeletonGrid count={3} />
      </div>
    </main>
  );
}
