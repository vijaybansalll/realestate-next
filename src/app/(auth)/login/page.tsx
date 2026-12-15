import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth";
import { PageTransition } from "@/components/layout/page-transition";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: `Sign In | ${siteConfig.name}`,
  description: `Private office sign-in for ${siteConfig.name}`,
};

export default function LoginPage() {
  return (
    <PageTransition>
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-accent border-t-transparent" />
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </PageTransition>
  );
}
