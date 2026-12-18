const siteName = "CN Estates";
const sitePhone = "+1 (416) 555-0199";
const rawSiteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://cnestates.com"
).trim();
const siteUrl = rawSiteUrl.replace(/\/+$/, "") || "https://cnestates.com";

export const siteConfig = {
  name: siteName,
  brandPrefix: "CN",
  brandSuffix: "Estates",
  title: `${siteName} | Canadian Architectural Residences & Private Estates`,
  description:
    "An editorial collection of Canadian private estates, architectural residences, and discreet buyer representation across Ontario, British Columbia, Quebec, and Alberta.",
  tagline:
    "Canadian architectural residences and private estates selected for material craft, natural light, and enduring setting.",
  url: siteUrl,
  keywords: [
    "Canadian luxury real estate",
    "architectural residences Canada",
    "private estates Ontario",
    "luxury homes British Columbia",
    "Montreal architectural homes",
    "Calgary estate real estate",
    "CN Estates",
  ],
  copyrightYear: String(new Date().getFullYear()),
  contact: {
    email: "concierge@cnestates.com",
    phone: sitePhone,
    address: "181 Bay Street, Suite 2400, Toronto, ON M5J 2T3, Canada",
    whatsappNumber: sitePhone.replace(/[^0-9]/g, ""),
    whatsappMessage: `Hello ${siteName}, I would like to inquire about a Canadian property listing.`,
    responseNotice:
      "We respond to every inquiry within 1 business day (EST/PST).",
  },
  social: {
    twitter: "https://twitter.com",
    linkedin: "https://linkedin.com",
    instagram: "https://instagram.com",
  },
};
