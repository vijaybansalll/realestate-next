const siteName = "CN Estates";
const sitePhone = "+1 (800) 555-0199";

export const siteConfig = {
  name: siteName,
  brandPrefix: "CN",
  brandSuffix: "Estates",
  title: `${siteName} | Architectural Residences & Private Advisory`,
  description:
    "An editorial collection of private estates, architectural residences, and discreet buyer representation.",
  tagline:
    "Architectural residences and private estates selected for material craft, light, and enduring setting.",
  url: "https://cnestates.com",
  copyrightYear: String(new Date().getFullYear()),
  contact: {
    email: "concierge@cnestates.com",
    phone: sitePhone,
    address: "81 Rivington Street, London EC2A 3AY",
    whatsappNumber: sitePhone.replace(/[^0-9]/g, ""),
    whatsappMessage: `Hello ${siteName}, I would like to inquire about your properties.`,
    responseNotice: "We do our best to respond within 1 business day.",
  },
  social: {
    twitter: "https://twitter.com",
    linkedin: "https://linkedin.com",
    instagram: "https://instagram.com",
  },
};
