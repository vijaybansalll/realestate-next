"use client";

import { WhatsAppIcon } from "@/components/common";
import { usePastHero } from "@/hooks";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

interface WhatsAppButtonProps {
  phoneNumber?: string;
  message?: string;
  className?: string;
}

export function WhatsAppButton({
  phoneNumber = siteConfig.contact.whatsappNumber,
  message = siteConfig.contact.whatsappMessage,
  className,
}: WhatsAppButtonProps) {
  const isVisible = usePastHero();
  const whatsappUrl = `https://wa.me/${phoneNumber.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
    message
  )}`;

  return (
    <aside
      aria-label="Contact Concierge via WhatsApp"
      aria-hidden={!isVisible}
      className={cn(
        "fixed right-4 bottom-20 z-40 flex items-center gap-3 transition-[opacity,translate,scale] duration-300 ease-out motion-reduce:transition-none md:right-6 md:bottom-6",
        isVisible
          ? "translate-y-0 scale-100 opacity-100"
          : "pointer-events-none translate-y-3 scale-95 opacity-0",
        className
      )}
    >
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="group relative flex items-center justify-center rounded-full bg-[#25D366] p-3.5 text-white shadow-lg transition-all duration-300 hover:scale-110 hover:bg-[#20ba59] active:scale-95"
      >
        <WhatsAppIcon className="relative size-6" />

        {/* Tooltip on hover */}
        <span className="pointer-events-none absolute right-full mr-3 hidden rounded-[4px] border border-border bg-popover px-3 py-1.5 text-xs font-medium whitespace-nowrap text-popover-foreground shadow-lg transition-all duration-200 group-hover:block">
          Chat with Concierge
        </span>
      </a>
    </aside>
  );
}

export default WhatsAppButton;
