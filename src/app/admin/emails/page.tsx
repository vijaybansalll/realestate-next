import type { Metadata } from "next";
import { EmailPreviewClient } from "@/components/admin/email-preview";

export const metadata: Metadata = {
  title: "Email Templates | Private Office | CN Estates",
  description:
    "Preview, customize, and test responsive email templates for CN Estates client communications.",
};

export default function AdminEmailsPage() {
  return <EmailPreviewClient />;
}
