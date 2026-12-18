import Link from "next/link";
import { ArrowLeft, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-24 text-center text-foreground transition-colors duration-200">
      <div className="mx-auto max-w-md space-y-5">
        <div className="mx-auto flex size-14 items-center justify-center rounded-lg border border-border bg-card text-accent">
          <Building2 className="size-6" />
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-medium tracking-[0.22em] text-muted-foreground uppercase">
            404 - Residence Not Found
          </p>
          <h1 className="text-3xl font-normal tracking-tight sm:text-4xl">
            Page Unavailable
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            The architectural listing or page you requested could not be found
            or has been moved.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Button variant="outline" size="sm" render={<Link href="/" />}>
            <ArrowLeft className="mr-1.5 size-3.5" />
            Return Home
          </Button>
          <Button
            variant="primary"
            size="sm"
            render={<Link href="/properties" />}
          >
            Browse Estates
          </Button>
        </div>
      </div>
    </main>
  );
}
