import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import {
  PlusCircleIcon,
  BuildingIcon,
  CompassIcon,
  HomeIcon,
  ChevronRightIcon,
  MailIcon,
} from "lucide-react";

const actions = [
  {
    title: "Add New Listing",
    description: "Upload photos & create property listing.",
    href: "/admin/properties/new",
    icon: <PlusCircleIcon aria-hidden="true" className="text-accent" />,
  },
  {
    title: "Properties Directory",
    description: "Manage listings, pricing, and bulk updates.",
    href: "/admin/properties",
    icon: <BuildingIcon aria-hidden="true" className="text-muted-foreground" />,
  },
  {
    title: "Email Templates & Communications",
    description: "Preview and configure concierge emails.",
    href: "/admin/emails",
    icon: <MailIcon aria-hidden="true" className="text-muted-foreground" />,
  },
  {
    title: "Public Properties Catalog",
    description: "Browse the live CN Estates listing catalog.",
    href: "/properties",
    icon: <CompassIcon aria-hidden="true" className="text-muted-foreground" />,
  },
  {
    title: "CN Estates Website",
    description: "View the public homepage experience.",
    href: "/",
    icon: <HomeIcon aria-hidden="true" className="text-muted-foreground" />,
  },
] as const;

export function QuickActions() {
  return (
    <Card className="border-border bg-card shadow-none">
      <CardHeader className="border-b border-border pb-3">
        <CardTitle className="font-sans text-sm font-semibold text-foreground">
          Private Office Shortcuts
        </CardTitle>
        <CardDescription className="text-xs text-muted-foreground">
          Direct navigation across office tools.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ItemGroup className="gap-0">
          {actions.map((a) => (
            <Item
              key={a.title}
              size="sm"
              render={
                <Link
                  href={a.href}
                  className="rounded-[4px] transition-colors hover:bg-secondary/70"
                />
              }
            >
              <ItemMedia variant="icon">{a.icon}</ItemMedia>
              <ItemContent>
                <ItemTitle className="text-xs font-semibold text-foreground">
                  {a.title}
                </ItemTitle>
                <ItemDescription className="line-clamp-1 text-xs text-muted-foreground">
                  {a.description}
                </ItemDescription>
              </ItemContent>
              <ItemActions>
                <ChevronRightIcon
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground"
                />
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
      </CardContent>
    </Card>
  );
}
