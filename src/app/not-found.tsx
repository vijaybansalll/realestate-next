import Link from "next/link";
import { ArrowLeft, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-neutral-50 px-4 py-24 text-center text-neutral-900 transition-colors duration-200 dark:bg-neutral-950 dark:text-neutral-100">
      <div className="mx-auto max-w-md space-y-5">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400">
          <Building2 className="size-7" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-[0.25em] text-amber-500 uppercase dark:text-amber-400">
            404 • Residence Not Found
          </p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Page Unavailable
          </h1>
          <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
            The architectural listing or page you requested could not be found
            or has been moved.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Button variant="outline" size="sm" render={<Link href="/" />}>
            <ArrowLeft className="mr-1.5 size-3.5" />
            Return Home
          </Button>
          <Button variant="primary" size="sm" render={<Link href="/properties" />}>
            Browse Estates
          </Button>
        </div>
      </div>
    </main>
  );
}
