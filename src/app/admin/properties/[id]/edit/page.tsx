import type { Metadata } from "next";
import { PropertyForm } from "@/components/admin/property-form";
import { siteConfig } from "@/config/site";

interface EditPropertyPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: EditPropertyPageProps): Promise<Metadata> {
  const { id } = await params;
  return {
    title: `Edit Estate (${id}) | Private Office | ${siteConfig.name}`,
  };
}

export default async function EditPropertyPage({
  params,
}: EditPropertyPageProps) {
  const { id } = await params;
  return <PropertyForm mode="edit" propertyId={id} />;
}
