import type { Metadata } from "next";
import { AppShell } from "@/components/admin";
import { PageTransition } from "@/components/layout/page-transition";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Private Office",
  description: `Manage ${siteConfig.name} listings and private office operations.`,
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="bg-background font-sans text-foreground [&_h1]:font-sans [&_h1]:tracking-tight [&_h2]:font-sans [&_h2]:tracking-tight">
      <AppShell>
        <PageTransition>{children}</PageTransition>
      </AppShell>
    </div>
  );
}
