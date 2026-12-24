import Link from "next/link";
import { Mail } from "lucide-react";
import { InstagramIcon, WhatsAppIcon } from "@/components/common";
import { Button } from "@/components/ui/button";
import { FOOTER_SECTIONS } from "@/data";
import { siteConfig } from "@/config/site";
import { MotionStagger, MotionStaggerItem } from "@/components/motion/reveal";
import { HairlineRule } from "@/components/motion/scroll-choreography";
import { FooterWordmark } from "./footer-wordmark";

export function Footer() {
  return (
    <footer className="relative bg-background px-5 pt-12 pb-20 sm:px-8 sm:pt-20 sm:pb-10 lg:px-14">
      <HairlineRule
        orientation="horizontal"
        origin="left"
        duration={0.95}
        className="w-full"
      />

      <div className="w-full">
        <MotionStagger
          stagger={0.06}
          className="grid grid-cols-1 gap-x-10 gap-y-10 py-12 sm:grid-cols-2 lg:grid-cols-12 lg:py-16"
        >
          <MotionStaggerItem
            y={12}
            scale={1}
            className="sm:col-span-2 lg:col-span-5"
          >
            <div className="flex flex-col gap-6">
              <p className="max-w-sm text-[15px] leading-relaxed font-normal text-muted-foreground">
                {siteConfig.tagline}
              </p>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon-sm"
                  className="rounded-xs"
                  render={
                    <a
                      href={`https://wa.me/${siteConfig.contact.whatsappNumber}?text=${encodeURIComponent(siteConfig.contact.whatsappMessage)}`}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="WhatsApp"
                    />
                  }
                >
                  <WhatsAppIcon />
                </Button>
                <Button
                  variant="outline"
                  size="icon-sm"
                  className="rounded-xs"
                  render={
                    <a
                      href={siteConfig.social.instagram}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Instagram"
                    />
                  }
                >
                  <InstagramIcon />
                </Button>
                <Button
                  variant="outline"
                  size="icon-sm"
                  className="rounded-xs"
                  render={
                    <a
                      href={`mailto:${siteConfig.contact.email}`}
                      aria-label="Email"
                    />
                  }
                >
                  <Mail className="size-4" />
                </Button>
              </div>
            </div>
          </MotionStaggerItem>

          {FOOTER_SECTIONS.map(({ title, links }) => (
            <MotionStaggerItem
              key={title}
              y={12}
              scale={1}
              className="sm:col-span-1 lg:col-span-2"
            >
              <div className="flex flex-col gap-4">
                <p className="text-xs font-semibold tracking-wider text-foreground uppercase">
                  {title}
                </p>
                <ul className="flex flex-col gap-3">
                  {links.map(({ title: linkTitle, href }) => (
                    <li key={linkTitle}>
                      <Link
                        href={href}
                        className="arch-link-draw text-sm font-normal text-muted-foreground hover:text-foreground"
                      >
                        {linkTitle}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </MotionStaggerItem>
          ))}

          <MotionStaggerItem
            y={12}
            scale={1}
            className="sm:col-span-2 lg:col-span-3"
          >
            <div className="flex flex-col gap-4">
              <p className="text-xs font-semibold tracking-wider text-foreground uppercase">
                Private Advisory
              </p>
              <ul className="flex flex-col gap-3">
                <li>
                  <p className="text-sm font-normal text-muted-foreground">
                    {siteConfig.contact.address}
                  </p>
                </li>
                <li>
                  <a
                    href={`mailto:${siteConfig.contact.email}`}
                    className="arch-link-draw text-sm font-normal text-muted-foreground hover:text-foreground"
                  >
                    {siteConfig.contact.email}
                  </a>
                </li>
                <li>
                  <a
                    href={`tel:${siteConfig.contact.phone.replace(/[^0-9+]/g, "")}`}
                    className="arch-link-draw text-sm font-normal text-muted-foreground tabular-nums hover:text-foreground"
                  >
                    {siteConfig.contact.phone}
                  </a>
                </li>
              </ul>
            </div>
          </MotionStaggerItem>
        </MotionStagger>

        {/* Monumental Staggered Architectural Wordmark Finale */}
        <FooterWordmark />

        <HairlineRule orientation="horizontal" origin="center" delay={0.1} />

        <div className="flex flex-col items-center justify-between gap-2 pt-6 pb-2 text-center text-xs text-muted-foreground sm:flex-row sm:pr-20 sm:pb-0 sm:text-left">
          <p>
            © {siteConfig.copyrightYear} {siteConfig.name}. All Rights Reserved.
          </p>
          <p className="max-w-[calc(100%-6rem)] sm:max-w-none">
            Ontario · British Columbia · Quebec · Alberta
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
