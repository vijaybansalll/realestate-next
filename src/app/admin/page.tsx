import type { Metadata } from "next";
import { AdminOverview } from "@/components/admin/admin-overview";

export const metadata: Metadata = {
  title: "Overview | Private Office | CN Estates",
  description: "Private office overview for CN Estates portfolio and inquiries.",
};

export default function AdminPage() {
  return <AdminOverview />;
}
