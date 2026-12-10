import type { NavItem, FooterSection } from "@/types";

export const NAV_ITEMS: NavItem[] = [
  {
    title: "Home",
    href: "/",
  },
  {
    title: "All Properties",
    href: "/properties",
  },
  {
    title: "Contact",
    href: "/contact-us",
  },
];

export const FOOTER_SECTIONS: FooterSection[] = [
  {
    title: "Explore",
    links: [
      {
        title: "Home",
        href: "/",
      },
      {
        title: "All Properties",
        href: "/properties",
      },
      {
        title: "Featured Residences",
        href: "/#residences",
      },
      {
        title: "Locations Map",
        href: "/#locations-map",
      },
      {
        title: "Virtual Walkthrough",
        href: "/#walkthrough",
      },
    ],
  },
  {
    title: "Get in Touch",
    links: [
      {
        title: "Contact Us",
        href: "/contact-us",
      },
      {
        title: "Saved Properties",
        href: "/saved",
      },
      {
        title: "Privacy & Preferences",
        href: "/privacy",
      },
    ],
  },
];
