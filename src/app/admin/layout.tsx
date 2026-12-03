import { AppShell } from "@/components/admin";

export const metadata = {
  title: "Private Office | CN Estates",
  description: "Manage CN Estates listings, inquiries, and private office operations.",
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="bg-background font-sans text-foreground [&_h1]:font-sans [&_h1]:tracking-tight [&_h2]:font-sans [&_h2]:tracking-tight">
      <AppShell>{children}</AppShell>
    </div>
  );
}
