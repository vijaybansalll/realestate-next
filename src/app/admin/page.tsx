import type { Metadata } from "next";
import { AdminOverview } from "@/components/admin/admin-overview";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: `Overview | Private Office | ${siteConfig.name}`,
  description: `Private office overview for ${siteConfig.name} portfolio and inquiries.`,
};

export default function AdminPage() {
  return <AdminOverview />;
}
