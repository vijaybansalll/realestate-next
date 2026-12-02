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
    <main className="flex min-h-screen flex-col items-center justify-center bg-neutral-50 px-4 py-24 text-center text-neutral-900 transition-colors duration-200 dark:bg-neutral-950 dark:text-neutral-100">
      <div className="mx-auto max-w-md space-y-5">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400">
          <AlertTriangle className="size-7" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Something Went Wrong
          </h1>
          <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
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
