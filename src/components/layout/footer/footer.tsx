import Link from "next/link";
import { Mail } from "lucide-react";
import { InstagramIcon, WhatsAppIcon } from "@/components/common";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { FOOTER_SECTIONS } from "@/data";
import { siteConfig } from "@/config/site";
import {
  MotionReveal,
  MotionStagger,
  MotionStaggerItem,
} from "@/components/motion/reveal";

export function Footer() {
  return (
    <footer className="cv-auto border-t border-border bg-card py-8 sm:py-10">
      <div className="w-full px-5 sm:px-8 lg:px-14">
        <div className="flex flex-col gap-6 sm:gap-10">
          <MotionStagger
            stagger={0.07}
            className="grid grid-cols-1 gap-x-10 gap-y-10 py-8 sm:grid-cols-2 sm:py-12 lg:grid-cols-12"
          >
            <MotionStaggerItem
              y={14}
              scale={1}
              className="sm:col-span-2 lg:col-span-5"
            >
              <div className="flex flex-col gap-6">
                {/* Brand Logo */}
                <Link
                  href="/"
                  className="flex items-center gap-2"
                  aria-label={siteConfig.name}
                >
                  <Logo className="h-8 w-auto text-foreground sm:h-9" />
                </Link>

                <p className="max-w-sm text-sm leading-relaxed font-normal text-muted-foreground">
                  {siteConfig.tagline}
                </p>

                {/* Social links */}
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon-sm"
                    className="rounded-lg"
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
                    className="rounded-lg"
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
                    className="rounded-lg"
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
                y={14}
                scale={1}
                className="sm:col-span-1 lg:col-span-2"
              >
                <div className="flex flex-col gap-4">
                  <p className="text-sm font-semibold tracking-wider text-foreground uppercase">
                    {title}
                  </p>
                  <ul className="flex flex-col gap-3">
                    {links.map(({ title: linkTitle, href }) => (
                      <li key={linkTitle}>
                        <Link
                          href={href}
                          className="text-sm font-normal text-muted-foreground transition-colors hover:text-foreground"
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
              y={14}
              scale={1}
              className="sm:col-span-2 lg:col-span-3"
            >
              <div className="flex flex-col gap-4">
                <p className="text-sm font-semibold tracking-wider text-foreground uppercase">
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
                      className="text-sm font-normal text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {siteConfig.contact.email}
                    </a>
                  </li>
                  <li>
                    <a
                      href={`tel:${siteConfig.contact.phone.replace(/[^0-9+]/g, "")}`}
                      className="text-sm font-normal text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {siteConfig.contact.phone}
                    </a>
                  </li>
                </ul>
              </div>
            </MotionStaggerItem>
          </MotionStagger>
          <Separator orientation="horizontal" />
          <MotionReveal delay={0.12}>
            <p className="text-center text-xs font-normal text-muted-foreground">
              © {siteConfig.copyrightYear} {siteConfig.name}. All Rights
              Reserved.
            </p>
          </MotionReveal>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
