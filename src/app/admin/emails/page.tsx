import type { Metadata } from "next";
import { EmailPreviewClient } from "@/components/admin/email-preview";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: `Email Templates | Private Office | ${siteConfig.name}`,
  description: `Preview, customize, and test responsive email templates for ${siteConfig.name} client communications.`,
};

export default function AdminEmailsPage() {
  return <EmailPreviewClient />;
}
