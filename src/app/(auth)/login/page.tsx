import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth";
import { PageTransition } from "@/components/layout/page-transition";
import { MotionSpinner } from "@/components/motion/primitives";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Sign In",
  description: `Private office sign-in for ${siteConfig.name}`,
  robots: {
    index: false,
    follow: false,
  },
};

export default function LoginPage() {
  return (
    <PageTransition>
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">
            <MotionSpinner className="size-6 rounded-full border-2 border-accent border-t-transparent" />
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </PageTransition>
  );
}
