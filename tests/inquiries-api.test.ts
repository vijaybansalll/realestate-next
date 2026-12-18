import { beforeEach, describe, expect, it, mock } from "bun:test";
import { validateContactFields } from "@/lib/contact-validation";
import { renderEmailTemplate } from "@/lib/email-templates";
import { resetRateLimiter } from "@/lib/rate-limit";

mock.module("nodemailer", () => ({
  default: {
    createTransport: () => ({
      sendMail: async () => ({ messageId: "mock-msg-id-123" }),
    }),
  },
}));

const { POST } = await import("@/app/api/inquiries/route");

function makeRequest(
  body: unknown,
  options: { ip?: string; rawText?: string; contentLength?: number } = {}
): Request {
  const payloadText =
    options.rawText ?? (typeof body === "string" ? body : JSON.stringify(body));
  const headers: Record<string, string> = {
    "content-type": "application/json",
    "x-forwarded-for": options.ip || "203.0.113.10",
  };
  if (options.contentLength !== undefined) {
    headers["content-length"] = String(options.contentLength);
  }
  return new Request("http://localhost:3000/api/inquiries", {
    method: "POST",
    headers,
    body: payloadText,
  });
}

describe("Inquiry endpoint validation & rate limiting", () => {
  beforeEach(() => {
    resetRateLimiter();
    process.env.EMAIL_USER = "concierge@villalumina.com";
    process.env.EMAIL_PASS = "app-password-test";
    process.env.CONTACT_RECIPIENT_EMAIL = "concierge@villalumina.com";
  });

  it("rejects malformed JSON and oversized payloads", async () => {
    const badJson = await POST(makeRequest(null, { rawText: "{bad json" }));
    expect(badJson.status).toBe(400);

    const hugeHeader = await POST(
      makeRequest(
        { name: "Test", email: "test@example.com" },
        { contentLength: 32000 }
      )
    );
    expect(hugeHeader.status).toBe(413);

    const hugeBody = await POST(
      makeRequest({
        name: "Test User",
        email: "test@example.com",
        message: "x".repeat(20000),
      })
    );
    expect(hugeBody.status).toBe(413);
  });

  it("enforces required fields, email format, length limits, and strict schema", async () => {
    const missingName = await POST(
      makeRequest({ name: "A", email: "buyer@example.com" })
    );
    expect(missingName.status).toBe(400);

    const badEmail = await POST(
      makeRequest({ name: "John Buyer", email: "not-an-email" })
    );
    expect(badEmail.status).toBe(400);

    const longMessage = await POST(
      makeRequest({
        name: "John Buyer",
        email: "buyer@example.com",
        message: "a".repeat(2005),
      })
    );
    expect(longMessage.status).toBe(400);

    const extraField = await POST(
      makeRequest({
        name: "John Buyer",
        email: "buyer@example.com",
        unexpectedAdminFlag: true,
      })
    );
    expect(extraField.status).toBe(400);
  });

  it("delivers valid inquiry and rate-limits duplicate and burst submissions", async () => {
    const okRes = await POST(
      makeRequest(
        {
          name: "Elena Vance",
          email: "elena@example.com",
          phone: "+1 555 234 5678",
          message: "Interested in scheduling a private tour next Friday.",
          propertyTitle: "Villa Lumina Estate",
          source: "property-detail-page",
        },
        { ip: "198.51.100.42" }
      )
    );
    expect(okRes.status).toBe(200);
    const okJson = await okRes.json();
    expect(okJson.success).toBe(true);
    expect(okJson.messageId).toBe("mock-msg-id-123");

    // Duplicate email from same IP within cooldown -> 429
    const dupRes = await POST(
      makeRequest(
        {
          name: "Elena Vance",
          email: "elena@example.com",
          message: "Sending again immediately.",
        },
        { ip: "198.51.100.42" }
      )
    );
    expect(dupRes.status).toBe(429);
    expect(dupRes.headers.get("Retry-After")).toBeTruthy();

    // Burst across different emails from same IP (1 ok + 1 dup + 3 more = 5 total, 6th -> 429)
    for (let i = 1; i <= 3; i++) {
      const res = await POST(
        makeRequest(
          { name: `Client ${i}`, email: `client${i}@example.com` },
          { ip: "198.51.100.42" }
        )
      );
      expect(res.status).toBe(200);
    }

    const burstBlocked = await POST(
      makeRequest(
        { name: "Client 6", email: "client6@example.com" },
        { ip: "198.51.100.42" }
      )
    );
    expect(burstBlocked.status).toBe(429);
  });

  it("validates contact form fields and rejects malformed phone numbers", async () => {
    const errors = validateContactFields(
      {
        name: "123",
        email: "bad@email",
        phone: "not-a-phone",
        message: "hi",
      },
      { requireMessage: true, minMessageLength: 10 }
    );
    expect(errors.name).toBeTruthy();
    expect(errors.email).toBeTruthy();
    expect(errors.phone).toBeTruthy();
    expect(errors.message).toBeTruthy();

    const validErrors = validateContactFields(
      {
        name: "Elena Vance",
        email: "elena@example.com",
        phone: "+1 (555) 234-5678",
        message: "I would like to schedule a private architectural tour.",
      },
      { requireMessage: true, minMessageLength: 10 }
    );
    expect(Object.keys(validErrors)).toHaveLength(0);

    const badPhoneRes = await POST(
      makeRequest(
        {
          name: "John Buyer",
          email: "phonecheck@example.com",
          phone: "abc-123",
        },
        { ip: "198.51.100.88" }
      )
    );
    expect(badPhoneRes.status).toBe(400);
  });

  it("renders the website CN Estates wordmark logo across all email templates", () => {
    const sample = {
      name: "Lord Sterling Archer",
      email: "sterling@example.com",
      message: "Requesting private brochure.",
      propertyTitle: "Villa Lumina Estate",
    };

    for (const template of [
      "inquiry-notification",
      "client-confirmation",
      "viewing-request",
    ] as const) {
      for (const isWebPreview of [true, false]) {
        const rendered = renderEmailTemplate(template, sample, {
          isWebPreview,
          theme: "light",
        });
        expect(rendered.html).toContain('aria-label="CN Estates"');
        expect(rendered.html).toContain("Cormorant Garamond");
        expect(rendered.html).not.toContain("/logo-email.png");
        expect(rendered.html).not.toContain("/logo-dark-email.png");
        expect(rendered.html).not.toContain("cid:brand-logo");
      }
    }
  });

  it("renders message boxes without leading or trailing whitespace padding", () => {
    const rendered = renderEmailTemplate(
      "inquiry-notification",
      {
        name: "Claire Moreau",
        email: "claire@example.com",
        message: "  \n  Schedule a private walkthrough.  \n ",
        propertyTitle: "Villa Lumina Estate",
      },
      { isWebPreview: true, theme: "light" }
    );

    expect(rendered.html).toContain(
      'white-space: pre-wrap;">Schedule a private walkthrough.</div>'
    );
    expect(rendered.html).not.toContain('white-space: pre-wrap;">\n');

    const emptyMsgRendered = renderEmailTemplate(
      "inquiry-notification",
      {
        name: "Claire Moreau",
        email: "claire@example.com",
        message: "   \n   ",
        propertyTitle: "Villa Lumina Estate",
      },
      { isWebPreview: true, theme: "light" }
    );

    expect(emptyMsgRendered.html).not.toContain(
      "Client Request / Specifications"
    );
  });
});
