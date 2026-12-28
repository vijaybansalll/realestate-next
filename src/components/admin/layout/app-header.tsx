"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import { AppBreadcrumbs } from "./app-breadcrumbs";
import { CustomSidebarTrigger } from "./custom-sidebar-trigger";
import { navLinks } from "./app-shared";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import {
  LayoutGridIcon,
  BuildingIcon,
  ExternalLink,
  Plus,
} from "lucide-react";

export function AppHeader({ pathname }: { pathname?: string }) {
  let activeItem = navLinks.find((item) => item.path === pathname);

  if (!activeItem && pathname?.includes("/edit")) {
    activeItem = {
      title: "Edit Property",
      icon: <BuildingIcon className="size-4" />,
    };
  } else if (!activeItem) {
    activeItem = navLinks.find(
      (item) =>
        item.path &&
        item.path !== "/" &&
        item.path !== "/admin" &&
        pathname?.startsWith(item.path)
    ) || { title: "Overview", icon: <LayoutGridIcon className="size-4" /> };
  }

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border/80 bg-background/90 pb-0 backdrop-blur-xl"
      )}
    >
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <CustomSidebarTrigger />
        <Separator
          className="h-4 opacity-60 data-[orientation=vertical]:self-center"
          orientation="vertical"
        />
        <AppBreadcrumbs page={activeItem} />
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Link
          href="/"
          target="_blank"
          className="hidden h-8 items-center gap-1.5 rounded-[5px] border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground sm:inline-flex"
        >
          <span>Live site</span>
          <ExternalLink className="size-3" />
        </Link>

        <Link
          href="/admin/properties/new"
          className="hidden h-8 items-center gap-1.5 rounded-[5px] bg-foreground px-3 text-xs font-medium text-background transition-colors hover:bg-accent hover:text-accent-foreground md:inline-flex"
        >
          <Plus className="size-3.5" />
          <span>New listing</span>
        </Link>

        <ThemeToggle />
      </div>
    </header>
  );
}
