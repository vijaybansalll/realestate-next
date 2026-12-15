import { Suspense } from "react";
import { Navbar } from "@/components/layout/navbar/navbar";
import { Footer } from "@/components/layout/footer/footer";
import { SmoothScroll } from "@/components/layout/smooth-scroll";
import { WhatsAppButton } from "@/components/layout/whatsapp-button";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { PageTransition } from "@/components/layout/page-transition";
import { ConsentBanner } from "@/components/privacy/consent-banner";

export default function MarketingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <SmoothScroll>
      <div className="pb-16 md:pb-0">
        <Suspense fallback={<div className="h-16 sm:h-20" />}>
          <Navbar />
        </Suspense>
        <PageTransition>{children}</PageTransition>
        <ConsentBanner />
        <Footer />
        <Suspense fallback={null}>
          <WhatsAppButton />
        </Suspense>
        <Suspense fallback={null}>
          <MobileBottomNav />
        </Suspense>
      </div>
    </SmoothScroll>
  );
}