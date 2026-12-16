import { siteConfig } from "@/config/site";
import { renderEmailBaseLayout } from "./base-layout";
import type { EmailRenderOptions, RenderedEmail } from "./types";

export interface AlertMatchedPropertySummary {
  id: string;
  title: string;
  location: string;
  formattedPrice: string;
  purpose: "buy" | "rent";
}

export interface SavedSearchAlertEmailPayload {
  recipientEmail: string;
  searchName?: string;
  location?: string;
  frequency: "instant" | "daily" | "weekly";
  mode: "confirmation" | "digest";
  matches: AlertMatchedPropertySummary[];
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatFrequencyLabel(freq: "instant" | "daily" | "weekly"): string {
  switch (freq) {
    case "daily":
      return "Daily Digest";
    case "weekly":
      return "Weekly Digest";
    default:
      return "Instant Alerts";
  }
}

export function renderSavedSearchAlertEmail(
  payload: SavedSearchAlertEmailPayload,
  options?: EmailRenderOptions
): RenderedEmail {
  const isDark = options?.theme === "dark";
  const textColor = isDark ? "#f5f5f4" : "#18181b";
  const textSecondary = isDark ? "#a8a29e" : "#52525b";
  const boxBg = isDark ? "#1f1c19" : "#fafaf8";
  const boxBorder = isDark ? "#342f2b" : "#eaeae6";
  const goldColor = isDark ? "#d4a359" : "#9a7332";
  const btnBg = isDark ? "#f5f5f4" : "#18181b";
  const btnText = isDark ? "#0c0a09" : "#ffffff";

  const frequencyLabel = formatFrequencyLabel(payload.frequency);
  const searchLabel =
    payload.searchName?.trim() ||
    (payload.location?.trim()
      ? `${payload.location.trim()} Search`
      : "Portfolio Search Alert");

  const matchCount = payload.matches.length;
  const emailSubject =
    payload.mode === "confirmation"
      ? `Alert Active (${frequencyLabel}): ${searchLabel} | ${siteConfig.name}`
      : `${matchCount} Matching Listing${matchCount === 1 ? "" : "s"} for "${searchLabel}" | ${siteConfig.name}`;

  const topMatches = payload.matches.slice(0, 6);
  const listingsHtml =
    topMatches.length > 0
      ? topMatches
          .map((item) => {
            const href = `${siteConfig.url}/properties/${encodeURIComponent(item.id)}`;
            return `
              <tr>
                <td style="padding: 14px 16px; border-bottom: 1px solid ${boxBorder};">
                  <div style="font-size: 15px; font-weight: 600; color: ${textColor}; margin-bottom: 4px;">
                    <a href="${escapeHtml(href)}" style="color: ${textColor}; text-decoration: none;">
                      ${escapeHtml(item.title)}
                    </a>
                  </div>
                  <div style="font-size: 13px; color: ${textSecondary}; margin-bottom: 6px;">
                    ${escapeHtml(item.location)} &bull; ${item.purpose === "rent" ? "For Lease" : "For Acquisition"}
                  </div>
                  <div style="font-size: 14px; font-weight: 600; color: ${goldColor};">
                    ${escapeHtml(item.formattedPrice)}
                  </div>
                </td>
              </tr>
            `;
          })
          .join("")
      : `
        <tr>
          <td style="padding: 18px 16px; font-size: 13px; color: ${textSecondary};">
            No listings currently match all filters. We will notify you automatically when a matching property is added or updated.
          </td>
        </tr>
      `;

  const introCopy =
    payload.mode === "confirmation"
      ? `Your <strong>${escapeHtml(frequencyLabel)}</strong> subscription for <strong>${escapeHtml(searchLabel)}</strong> is now active. ${matchCount > 0 ? `Currently ${matchCount} listing${matchCount === 1 ? "" : "s"} match your criteria.` : "You will receive an email whenever a qualifying property becomes available."}`
      : `Here is your scheduled <strong>${escapeHtml(frequencyLabel)}</strong> update for <strong>${escapeHtml(searchLabel)}</strong> (${matchCount} matching listing${matchCount === 1 ? "" : "s"}).`;

  const contentHtml = `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom: 20px;">
      <tr>
        <td align="center">
          <h1 class="text-title" style="margin: 0; font-size: 22px; font-weight: 500; color: ${textColor}; letter-spacing: -0.4px;">
            ${escapeHtml(searchLabel)}
          </h1>
          <p style="margin: 10px 0 0 0; font-size: 14px; line-height: 1.6; color: ${textSecondary};">
            ${introCopy}
          </p>
        </td>
      </tr>
    </table>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: ${boxBg}; border: 1px solid ${boxBorder}; border-radius: 6px; margin-bottom: 24px;">
      ${listingsHtml}
    </table>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
      <tr>
        <td align="center">
          <a href="${escapeHtml(`${siteConfig.url}/properties`)}" style="display: inline-block; background-color: ${btnBg}; color: ${btnText}; padding: 12px 24px; border-radius: 999px; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.1em; text-decoration: none;">
            Explore Matching Portfolio
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderEmailBaseLayout({
    title: searchLabel,
    previewText: `${matchCount} matching properties (${frequencyLabel})`,
    badgeText: frequencyLabel,
    badgeVariant: "gold",
    contentHtml,
    options,
  });

  const textLines = [
    `${siteConfig.name} — ${searchLabel} (${frequencyLabel})`,
    "",
    payload.mode === "confirmation"
      ? `Your ${frequencyLabel} subscription is active. Matching listings: ${matchCount}.`
      : `Scheduled update: ${matchCount} matching listing(s).`,
    "",
    ...topMatches.map(
      (item) =>
        `- ${item.title} (${item.location}) — ${item.formattedPrice}: ${siteConfig.url}/properties/${encodeURIComponent(item.id)}`
    ),
    "",
    `Browse all listings: ${siteConfig.url}/properties`,
  ];

  return {
    subject: emailSubject,
    html,
    text: textLines.join("\n"),
  };
}
