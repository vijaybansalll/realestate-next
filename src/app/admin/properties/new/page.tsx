import type { Metadata } from "next";
import { PropertyForm } from "@/components/admin/property-form";

export const metadata: Metadata = {
  title: "Add New Estate | Private Office | CN Estates",
  description: "Create and publish a new property listing with high-resolution photography and architectural specifications.",
};

export default function NewPropertyPage() {
  return <PropertyForm mode="create" />;
}
