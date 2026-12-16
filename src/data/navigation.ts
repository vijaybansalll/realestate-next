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
        title: "Locations Map",
        href: "/properties#properties-map",
      },
    ],
  },
  {
    title: "Client Tools",
    links: [
      {
        title: "Saved & Alerts",
        href: "/saved",
      },
      {
        title: "Privacy & Cookies",
        href: "/privacy",
      },
      {
        title: "Contact Us",
        href: "/contact-us",
      },
    ],
  },
];
