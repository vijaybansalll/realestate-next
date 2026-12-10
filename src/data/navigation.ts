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
    ],
  },
];
