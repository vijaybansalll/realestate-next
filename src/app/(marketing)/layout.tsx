import { Suspense } from "react";
import { Navbar, Footer, SmoothScroll, WhatsAppButton } from "@/components/layout";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { CompareTrayBar } from "@/components/properties/compare-tray-bar";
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
        {children}
        <CompareTrayBar />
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