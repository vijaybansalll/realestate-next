import { SimpleLoaderSpinner } from "@/components/layout/page-loader";

export default function RootLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background text-foreground">
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center gap-3"
      >
        <SimpleLoaderSpinner />
        <span className="text-xs tracking-[0.18em] text-muted-foreground uppercase">
          Loading
        </span>
      </div>
    </main>
  );
}
