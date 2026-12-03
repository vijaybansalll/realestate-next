import { beforeEach, describe, expect, it, mock } from "bun:test";
import { ALL_PROPERTIES } from "@/data/properties";
import { ADMIN_SESSION_COOKIE, createAdminSessionToken } from "@/lib/auth";
import {
  exportPropertiesToCsv,
  exportPropertiesToJson,
  parseImportedProperties,
} from "@/lib/bulk-listings";
import { findPotentialDuplicates } from "@/lib/duplicates";
import { resetInquiriesStoreForTests } from "@/lib/inquiries-store";
import { resetRateLimiter } from "@/lib/rate-limit";
import { getRecommendedProperties } from "@/lib/recommendations";
import {
  generateViewingConfirmationCode,
  getAvailableViewingSchedule,
} from "@/lib/viewing-slots";

mock.module("nodemailer", () => ({
  default: {
    createTransport: () => ({
      sendMail: async () => ({ messageId: "mock-feature-test-msg" }),
    }),
  },
}));

const { POST: createInquiry } = await import("@/app/api/inquiries/route");
const { GET: listAdminInquiries } = await import(
  "@/app/api/admin/inquiries/route"
);
const { PATCH: updateAdminInquiry, DELETE: deleteAdminInquiry } = await import(
  "@/app/api/admin/inquiries/[id]/route"
);

describe("Visitor recommendations, viewing slots, duplicates, and bulk listings", () => {
  it("recommends similar homes excluding the target property and provides match reasons", () => {
    const target = ALL_PROPERTIES[0];
    const recommendations = getRecommendedProperties(
      target,
      ALL_PROPERTIES,
      3
    );

    expect(recommendations.length).toBeGreaterThan(0);
    expect(recommendations.length).toBeLessThanOrEqual(3);
    expect(recommendations.some((rec) => rec.property.id === target.id)).toBe(
      false
    );
    expect(recommendations[0].matchReasons.length).toBeGreaterThan(0);
  });

  it("detects duplicate listings by title, location, coordinates, or shared image while excluding self", () => {
    const existing = ALL_PROPERTIES.slice(0, 3);
    const reference = existing[0];

    const matches = findPotentialDuplicates(
      {
        title: reference.title,
        location: reference.location,
        latitude: reference.latitude,
        longitude: reference.longitude,
        images: [reference.image],
      },
      existing
    );

    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].property.id).toBe(reference.id);
    expect(matches[0].reasons.length).toBeGreaterThan(0);

    const selfExcluded = findPotentialDuplicates(
      {
        title: reference.title,
        location: reference.location,
        latitude: reference.latitude,
        longitude: reference.longitude,
        images: [reference.image],
      },
      existing,
      reference.id
    );
    expect(selfExcluded.some((m) => m.property.id === reference.id)).toBe(
      false
    );
  });

  it("generates available viewing schedules and confirmation codes", () => {
    const days = getAvailableViewingSchedule(
      "prop-101",
      [{ date: "2026-08-11", timeSlot: "10:00 AM" }],
      new Date("2026-08-10T10:00:00Z")
    );

    expect(days).toHaveLength(7);
    expect(days[0].slots.find((s) => s.label === "10:00 AM")?.available).toBe(
      false
    );
    expect(days.every((day) => day.slots.length > 0)).toBe(true);

    const code = generateViewingConfirmationCode();
    expect(code.startsWith("VL-")).toBe(true);
    expect(code.length).toBeGreaterThan(6);
  });

  it("exports properties to CSV/JSON and re-imports them accurately", () => {
    const subset = ALL_PROPERTIES.slice(0, 2);

    const csv = exportPropertiesToCsv(subset);
    const csvParsed = parseImportedProperties(csv, "csv");
    expect(csvParsed.errors).toHaveLength(0);
    expect(csvParsed.items).toHaveLength(2);
    expect(csvParsed.items[0].title).toBe(subset[0].title);
    expect(csvParsed.items[0].price).toBe(subset[0].price);

    const json = exportPropertiesToJson(subset);
    const jsonParsed = parseImportedProperties(json, "json");
    expect(jsonParsed.errors).toHaveLength(0);
    expect(jsonParsed.items).toHaveLength(2);
    expect(jsonParsed.items[1].location).toBe(subset[1].location);

    const invalid = parseImportedProperties("title,location,price\n,Nowhere,-5", "csv");
    expect(invalid.items).toHaveLength(0);
    expect(invalid.errors.length).toBe(1);
  });
});

describe("Admin inquiry management CRUD and authorization", () => {
  beforeEach(() => {
    resetRateLimiter();
    resetInquiriesStoreForTests();
    process.env.EMAIL_USER = "concierge@villalumina.com";
    process.env.EMAIL_PASS = "app-password-test";
    process.env.CONTACT_RECIPIENT_EMAIL = "concierge@villalumina.com";
  });

  it("stores visitor viewing inquiries, rejects unauthenticated admin access, and supports full admin lifecycle", async () => {
    const createRes = await createInquiry(
      new Request("http://localhost:3000/api/inquiries", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "198.51.100.77",
        },
        body: JSON.stringify({
          name: "Clara Sterling",
          email: "clara@example.com",
          phone: "+1 555 812 9001",
          propertyId: ALL_PROPERTIES[0].id,
          propertyTitle: ALL_PROPERTIES[0].title,
          propertyLocation: ALL_PROPERTIES[0].location,
          preferredDate: "2026-08-15",
          preferredTimeSlot: "10:00 AM",
          viewingMode: "in-person",
          source: "property-detail-page",
        }),
      })
    );

    expect(createRes.status).toBe(200);
    const createdBody = (await createRes.json()) as {
      success: boolean;
      inquiryId?: string;
      confirmationCode?: string;
    };
    expect(createdBody.success).toBe(true);
    expect(createdBody.inquiryId).toBeTruthy();
    expect(createdBody.confirmationCode?.startsWith("VL-")).toBe(true);

    const unauthList = await listAdminInquiries(
      new Request("http://localhost:3000/api/admin/inquiries")
    );
    expect(unauthList.status).toBe(401);

    const unauthPatch = await updateAdminInquiry(
      new Request(
        `http://localhost:3000/api/admin/inquiries/${createdBody.inquiryId}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ status: "scheduled" }),
        }
      ),
      { params: Promise.resolve({ id: createdBody.inquiryId! }) }
    );
    expect(unauthPatch.status).toBe(401);

    const token = await createAdminSessionToken("admin");
    const cookieHeader = `${ADMIN_SESSION_COOKIE}=${token}`;

    const listRes = await listAdminInquiries(
      new Request("http://localhost:3000/api/admin/inquiries", {
        headers: { cookie: cookieHeader },
      })
    );
    expect(listRes.status).toBe(200);
    const listBody = (await listRes.json()) as {
      data: Array<{ id: string; status: string }>;
    };
    expect(listBody.data.some((item) => item.id === createdBody.inquiryId)).toBe(
      true
    );

    const patchRes = await updateAdminInquiry(
      new Request(
        `http://localhost:3000/api/admin/inquiries/${createdBody.inquiryId}`,
        {
          method: "PATCH",
          headers: {
            "content-type": "application/json",
            cookie: cookieHeader,
          },
          body: JSON.stringify({
            status: "scheduled",
            assignedTo: "Sophia Laurent",
            notes: "Confirmed private chauffeured arrival.",
            followUpDate: "2026-08-14",
          }),
        }
      ),
      { params: Promise.resolve({ id: createdBody.inquiryId! }) }
    );
    expect(patchRes.status).toBe(200);
    const patchBody = (await patchRes.json()) as {
      data: {
        status: string;
        assignedTo: string;
        notes: string;
        followUpDate: string;
      };
    };
    expect(patchBody.data.status).toBe("scheduled");
    expect(patchBody.data.assignedTo).toBe("Sophia Laurent");
    expect(patchBody.data.notes).toBe(
      "Confirmed private chauffeured arrival."
    );
    expect(patchBody.data.followUpDate).toBe("2026-08-14");

    const delRes = await deleteAdminInquiry(
      new Request(
        `http://localhost:3000/api/admin/inquiries/${createdBody.inquiryId}`,
        {
          method: "DELETE",
          headers: { cookie: cookieHeader },
        }
      ),
      { params: Promise.resolve({ id: createdBody.inquiryId! }) }
    );
    expect(delRes.status).toBe(200);

    const listAfterDel = await listAdminInquiries(
      new Request("http://localhost:3000/api/admin/inquiries", {
        headers: { cookie: cookieHeader },
      })
    );
    const afterBody = (await listAfterDel.json()) as {
      data: Array<{ id: string }>;
    };
    expect(
      afterBody.data.some((item) => item.id === createdBody.inquiryId)
    ).toBe(false);
  });
});
