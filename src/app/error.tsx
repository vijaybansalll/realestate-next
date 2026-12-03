"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-24 text-center text-foreground transition-colors duration-200">
      <div className="mx-auto max-w-md space-y-5">
        <div className="mx-auto flex size-14 items-center justify-center rounded-[4px] border border-destructive/30 bg-destructive/10 text-destructive">
          <AlertTriangle className="size-6" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-normal tracking-tight sm:text-3xl">
            Something Went Wrong
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            An unexpected error interrupted this page. You can retry loading or
            return to the home portfolio.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Button variant="outline" size="sm" render={<Link href="/" />}>
            <Home className="mr-1.5 size-3.5" />
            Home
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
