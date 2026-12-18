import type { ReactNode } from "react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";

/** Current page segment shown in the header - pass a nav item or `{ title, icon? }`. */
export type AppBreadcrumbPage = {
  title: string;
  icon?: ReactNode;
};

export function AppBreadcrumbs({ page }: { page?: AppBreadcrumbPage | null }) {
  if (!page?.title) {
    return null;
  }

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbPage className="flex max-w-32.5 items-center gap-1.5 truncate text-xs sm:max-w-xs sm:gap-2 sm:text-sm md:max-w-md [&>svg]:size-3.5">
            {page.icon}
            <span className="truncate">{page.title}</span>
          </BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}
