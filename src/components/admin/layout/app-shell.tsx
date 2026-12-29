"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { MotionSpinner } from "@/components/motion/primitives";
import { AppHeader } from "./app-header";
import { AppSidebar } from "./app-sidebar";

function AppShellInner({
  children,
  pathname: customPathname,
}: {
  children: React.ReactNode;
  pathname?: string;
}) {
  const currentPath = usePathname();
  const activePath = customPathname || currentPath || "/admin";

  return (
    <SidebarProvider>
      <AppSidebar pathname={activePath} />
      <SidebarInset className="min-h-screen max-w-full overflow-x-hidden bg-background p-4 text-foreground transition-colors duration-200 sm:p-6 lg:p-8">
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6">
          <AppHeader pathname={activePath} />
          <div className="flex flex-1 flex-col gap-6">{children}</div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

export function AppShell({
  children,
  pathname,
}: {
  children: React.ReactNode;
  pathname?: string;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background p-8 text-foreground">
          <div className="flex items-center gap-3 text-muted-foreground">
            <MotionSpinner className="size-5 rounded-full border-2 border-accent border-t-transparent" />
            <span className="text-xs">Loading private office...</span>
          </div>
        </div>
      }
    >
      <AppShellInner pathname={pathname}>{children}</AppShellInner>
    </Suspense>
  );
}

export default AppShell;
