import Link from "next/link";
import { Mail } from "lucide-react";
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

const WhatsAppIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M12.03 2C6.506 2 2.025 6.477 2.022 11.998a9.92 9.92 0 0 0 1.43 5.14L2 22l5.018-1.412A9.97 9.97 0 0 0 12.027 22h.004C17.552 22 22.03 17.523 22.033 12c.002-2.671-1.038-5.182-2.928-7.072A9.93 9.93 0 0 0 12.03 2m5.847 14.2c-.246.69-1.43 1.32-1.99 1.404-.508.076-1.152.108-1.858-.116a17.2 17.2 0 0 1-1.682-.622c-2.96-1.278-4.892-4.254-5.04-4.45-.148-.198-1.203-1.6-1.203-3.052s.761-2.164 1.032-2.46c.27-.295.59-.37.787-.37.197 0 .394.002.566.01.182.009.426-.069.666.508.246.592.838 2.043.912 2.19.074.148.123.32.025.518-.098.198-.147.32-.295.493-.148.172-.31.385-.443.517-.148.148-.302.309-.13.605.172.295.766 1.264 1.646 2.049 1.13 1.008 2.083 1.32 2.378 1.468.296.148.468.123.64-.074.173-.197.739-.862.936-1.158.197-.295.394-.246.665-.148.271.099 1.723.813 2.018.96.296.149.493.223.567.346.073.123.073.715-.173 1.404"
      fill="currentColor"
    />
  </svg>
);

const InstagramIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <g clipPath="url(#footer01-instagram-clip)">
      <path
        d="M12 2.162c3.204 0 3.584.012 4.849.07 1.17.054 1.805.249 2.228.413.56.218.96.478 1.38.898s.68.82.898 1.38c.164.423.36 1.058.413 2.228.058 1.265.07 1.645.07 4.849s-.012 3.584-.07 4.849c-.053 1.17-.249 1.805-.413 2.228a3.7 3.7 0 0 1-.898 1.38c-.42.42-.82.68-1.38.898-.423.164-1.058.36-2.228.413-1.265.058-1.645.07-4.849.07s-3.584-.012-4.849-.07c-1.17-.053-1.805-.249-2.228-.413a3.7 3.7 0 0 1-1.38-.898c-.42-.42-.68-.82-.898-1.38-.164-.423-.36-1.058-.413-2.228-.058-1.265-.07-1.645-.07-4.849s.012-3.584.07-4.849c.054-1.17.249-1.805.413-2.228.218-.56.478-.96.898-1.38s.82-.68 1.38-.898c.423-.164 1.058-.36 2.228-.413 1.265-.058 1.645-.07 4.849-.07M12 0C8.741 0 8.332.014 7.052.072 5.775.131 4.902.333 4.14.63a5.9 5.9 0 0 0-2.126 1.384A5.9 5.9 0 0 0 .63 4.14c-.297.763-.5 1.635-.558 2.912C.014 8.332 0 8.741 0 12s.014 3.668.072 4.948c.059 1.277.261 2.15.558 2.912.307.79.717 1.459 1.384 2.126A5.9 5.9 0 0 0 4.14 23.37c.763.297 1.635.5 2.912.558C8.332 23.986 8.741 24 12 24s3.668-.014 4.948-.072c1.277-.059 2.15-.261 2.912-.558a5.9 5.9 0 0 0 2.126-1.384 5.9 5.9 0 0 0 1.384-2.126c.297-.763.5-1.635.558-2.912.058-1.28.072-1.689.072-4.948s-.014-3.668-.072-4.948c-.059-1.277-.261-2.15-.558-2.912a5.9 5.9 0 0 0-1.384-2.126A5.9 5.9 0 0 0 19.86.63c-.763-.297-1.635-.5-2.912-.558C15.668.014 15.259 0 12 0m0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324M12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8m7.846-10.406a1.44 1.44 0 1 1-2.88 0 1.44 1.44 0 0 1 2.88 0"
        fill="currentColor"
      />
    </g>
    <defs>
      <clipPath id="footer01-instagram-clip">
        <path fill="currentColor" d="M0 0h24v24H0z" />
      </clipPath>
    </defs>
  </svg>
);

export function Footer() {
  return (
    <footer className="cv-auto border-t border-border bg-card py-8 sm:py-10">
      <div className="w-full px-5 sm:px-8 lg:px-14">
        <div className="flex flex-col gap-6 sm:gap-10">
          <MotionStagger
            stagger={0.07}
            className="grid grid-cols-1 gap-x-10 gap-y-10 py-8 sm:grid-cols-2 sm:py-12 lg:grid-cols-12"
          >
            <MotionStaggerItem y={14} scale={1} className="sm:col-span-2 lg:col-span-5">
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
                    className="rounded-[4px]"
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
                    className="rounded-[4px]"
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
                    className="rounded-[4px]"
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

            <MotionStaggerItem y={14} scale={1} className="sm:col-span-2 lg:col-span-3">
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
              © {siteConfig.copyrightYear} {siteConfig.name}. All Rights Reserved.
            </p>
          </MotionReveal>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
