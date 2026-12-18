import { z } from "zod";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";
import type { InquiryRecord, InquiryStatus, ViewingMode } from "@/types";

let inMemoryInquiries: InquiryRecord[] = [];

export const inquiryUpdateSchema = z
  .object({
    status: z.enum(["new", "contacted", "scheduled", "closed"]).optional(),
    assignedTo: z.string().trim().max(120).optional(),
    notes: z.string().trim().max(3000).optional(),
    followUpDate: z.string().trim().max(40).optional(),
  })
  .strict();

function mapRowToInquiry(row: Record<string, unknown>): InquiryRecord {
  return {
    id: String(row.id),
    name: String(row.name || ""),
    email: String(row.email || ""),
    phone: row.phone ? String(row.phone) : "",
    message: row.message ? String(row.message) : "",
    propertyId: row.property_id ? String(row.property_id) : undefined,
    propertyTitle: row.property_title ? String(row.property_title) : undefined,
    propertyLocation: row.property_location
      ? String(row.property_location)
      : undefined,
    propertyPrice: row.property_price ? String(row.property_price) : undefined,
    preferredDate: row.preferred_date ? String(row.preferred_date) : "",
    preferredTimeSlot: row.preferred_time_slot
      ? String(row.preferred_time_slot)
      : "",
    viewingMode:
      row.viewing_mode === "virtual" ? "virtual" : ("in-person" as ViewingMode),
    source: (row.source as InquiryRecord["source"]) || "contact-page",
    status: (row.status as InquiryStatus) || "new",
    assignedTo: String(row.assigned_to || "Unassigned"),
    notes: String(row.notes || ""),
    followUpDate: String(row.follow_up_date || ""),
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

export async function createInquiryRecord(
  input: Omit<
    InquiryRecord,
    | "id"
    | "status"
    | "assignedTo"
    | "notes"
    | "followUpDate"
    | "createdAt"
    | "updatedAt"
  >
): Promise<{ data: InquiryRecord; isLiveSupabase: boolean }> {
  const now = new Date().toISOString();
  const id = `inq-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const status: InquiryStatus =
    input.preferredDate && input.preferredTimeSlot ? "scheduled" : "new";

  const leadSummary = input.leadContext
    ? [
        input.leadContext.landingPath
          ? `Page: ${input.leadContext.landingPath}`
          : "",
        input.leadContext.searchQuery
          ? `Search: "${input.leadContext.searchQuery}"`
          : "",
        input.leadContext.preset ? `Preset: ${input.leadContext.preset}` : "",
        input.leadContext.campaign
          ? `Campaign: ${input.leadContext.campaign}`
          : "",
      ]
        .filter(Boolean)
        .join(" | ")
    : "";

  const record: InquiryRecord = {
    ...input,
    id,
    status,
    assignedTo: "Unassigned",
    notes: leadSummary ? `[Lead Context] ${leadSummary}` : "",
    followUpDate: input.preferredDate || "",
    createdAt: now,
    updatedAt: now,
  };

  const supabase = getSupabaseAdminClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("inquiries")
        .insert([
          {
            id,
            name: record.name,
            email: record.email,
            phone: record.phone || "",
            message: record.message || "",
            property_id: record.propertyId || null,
            property_title: record.propertyTitle || null,
            property_location: record.propertyLocation || null,
            property_price: record.propertyPrice || null,
            preferred_date: record.preferredDate || "",
            preferred_time_slot: record.preferredTimeSlot || "",
            viewing_mode: record.viewingMode || "in-person",
            source: record.source || "contact-page",
            status: record.status,
            assigned_to: record.assignedTo,
            notes: record.notes,
            follow_up_date: record.followUpDate,
          },
        ])
        .select()
        .single();

      if (!error && data) {
        const mapped = mapRowToInquiry(data);
        inMemoryInquiries = [
          mapped,
          ...inMemoryInquiries.filter((i) => i.id !== mapped.id),
        ];
        return { data: mapped, isLiveSupabase: true };
      }
    } catch {
      // Fall back to in-memory store cleanly
    }
  }

  inMemoryInquiries = [record, ...inMemoryInquiries];
  return { data: record, isLiveSupabase: false };
}

export async function listInquiryRecords(): Promise<{
  data: InquiryRecord[];
  isLiveSupabase: boolean;
}> {
  const supabase = getSupabaseAdminClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("inquiries")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data) {
        const mapped = data.map(mapRowToInquiry);
        inMemoryInquiries = mapped;
        return { data: mapped, isLiveSupabase: true };
      }
    } catch {
      // Fall back to in-memory store
    }
  }

  return { data: [...inMemoryInquiries], isLiveSupabase: false };
}

export async function updateInquiryRecord(
  id: string,
  updates: z.infer<typeof inquiryUpdateSchema>
): Promise<{
  data: InquiryRecord | null;
  isLiveSupabase: boolean;
  error?: string;
}> {
  const now = new Date().toISOString();
  const supabase = getSupabaseAdminClient();

  if (supabase) {
    try {
      const dbPatch: Record<string, unknown> = {};
      if (updates.status !== undefined) dbPatch.status = updates.status;
      if (updates.assignedTo !== undefined)
        dbPatch.assigned_to = updates.assignedTo;
      if (updates.notes !== undefined) dbPatch.notes = updates.notes;
      if (updates.followUpDate !== undefined)
        dbPatch.follow_up_date = updates.followUpDate;

      const { data, error } = await supabase
        .from("inquiries")
        .update(dbPatch)
        .eq("id", id)
        .select()
        .single();

      if (!error && data) {
        const mapped = mapRowToInquiry(data);
        inMemoryInquiries = inMemoryInquiries.map((item) =>
          item.id === id ? mapped : item
        );
        return { data: mapped, isLiveSupabase: true };
      }
    } catch {
      // Fall back to in-memory update
    }
  }

  const existing = inMemoryInquiries.find((item) => item.id === id);
  if (!existing) {
    return {
      data: null,
      isLiveSupabase: false,
      error: "Inquiry not found.",
    };
  }

  const updated: InquiryRecord = {
    ...existing,
    ...updates,
    updatedAt: now,
  };
  inMemoryInquiries = inMemoryInquiries.map((item) =>
    item.id === id ? updated : item
  );
  return { data: updated, isLiveSupabase: false };
}

export async function deleteInquiryRecord(id: string): Promise<{
  success: boolean;
  isLiveSupabase: boolean;
}> {
  const supabase = getSupabaseAdminClient();
  if (supabase) {
    try {
      const { error } = await supabase.from("inquiries").delete().eq("id", id);
      if (!error) {
        inMemoryInquiries = inMemoryInquiries.filter((item) => item.id !== id);
        return { success: true, isLiveSupabase: true };
      }
    } catch {
      // Fall back
    }
  }

  const prevLen = inMemoryInquiries.length;
  inMemoryInquiries = inMemoryInquiries.filter((item) => item.id !== id);
  return {
    success: inMemoryInquiries.length < prevLen,
    isLiveSupabase: false,
  };
}

export async function cancelInquiryByVisitor(
  id: string,
  email: string
): Promise<{ data: InquiryRecord | null; isLiveSupabase: boolean }> {
  const normalizedEmail = email.trim().toLowerCase();
  const listRes = await listInquiryRecords();
  const match = listRes.data.find(
    (item) =>
      item.id === id && item.email.trim().toLowerCase() === normalizedEmail
  );
  if (!match) {
    return { data: null, isLiveSupabase: listRes.isLiveSupabase };
  }
  const updated = await updateInquiryRecord(id, {
    status: "closed",
    notes: `${match.notes ? `${match.notes} - ` : ""}Cancelled by visitor`,
  });
  return { data: updated.data, isLiveSupabase: updated.isLiveSupabase };
}

export function resetInquiriesStoreForTests(): void {
  inMemoryInquiries = [];
}
