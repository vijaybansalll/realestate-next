"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PropertiesError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log error to monitoring service in production
    console.error("Properties route error:", error);
  }, [error]);

  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center bg-background px-4 py-24 text-center text-foreground transition-colors duration-200">
      <div className="mx-auto max-w-md">
        <div className="mb-4 inline-flex size-14 items-center justify-center rounded-[4px] border border-destructive/30 bg-destructive/10 text-destructive">
          <AlertTriangle className="size-6" />
        </div>
        <h2 className="text-2xl font-normal tracking-tight text-foreground">
          Unable to Load Estates
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
          An unexpected error occurred while fetching the properties catalog.
          Please try again or return to the main walkthrough.
        </p>

        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="secondary" size="sm" render={<Link href="/" />}>
            <Home className="mr-1.5 size-3.5" />
            Home Walkthrough
          </Button>
          <Button variant="primary" size="sm" onClick={() => reset()}>
            <RotateCcw className="mr-1.5 size-3.5" />
            Try Again
          </Button>
        </div>
      </div>
    </main>
  );
}
