"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Clock,
  Inbox,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/components/ui/sonner";
import { AdminPageHeader } from "@/components/admin/layout";
import type { InquiryRecord, InquiryStatus } from "@/types";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS: { value: InquiryStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "scheduled", label: "Scheduled" },
  { value: "closed", label: "Closed" },
];

const ADVISOR_OPTIONS = [
  "Unassigned",
  "Sophia Sterling",
  "Marcus Vance",
  "Elena Rostova",
  "Julian Mercer",
];

const STATUS_BADGE_CLASS: Record<InquiryStatus, string> = {
  new: "border-accent/40 bg-accent/10 text-accent",
  contacted: "border-info/40 bg-info/10 text-info",
  scheduled: "border-success/40 bg-success/10 text-success",
  closed: "border-border bg-secondary text-muted-foreground",
};

function getNextWorkflowAction(
  status: InquiryStatus
): { nextStatus: InquiryStatus; label: string } | null {
  if (status === "new") {
    return { nextStatus: "contacted", label: "Mark Contacted" };
  }
  if (status === "contacted") {
    return { nextStatus: "scheduled", label: "Schedule Viewing" };
  }
  if (status === "scheduled") {
    return { nextStatus: "closed", label: "Close Inquiry" };
  }
  return null;
}

function formatInquiryDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function AdminInquiriesPage() {
  const router = useRouter();
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLiveDb, setIsLiveDb] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | InquiryStatus>(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);

  const loadInquiries = useCallback(async (showToast = false) => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/inquiries");
      if (res.status === 401) {
        toast.error("Admin Session Expired", {
          description: "Please sign in again to view inquiries.",
        });
        router.push("/login");
        return;
      }
      const json = (await res.json()) as {
        success?: boolean;
        data?: InquiryRecord[];
        isLiveSupabase?: boolean;
        error?: string;
      };
      if (res.ok && json.success && Array.isArray(json.data)) {
        setInquiries(json.data);
        setIsLiveDb(Boolean(json.isLiveSupabase));
        if (showToast) {
          toast.success("Inquiries Refreshed", {
            description: `Loaded ${json.data.length} inquiry record${json.data.length === 1 ? "" : "s"}.`,
          });
        }
      } else if (showToast) {
        toast.error("Refresh Failed", {
          description: json.error || "Could not load inquiries.",
        });
      }
    } catch {
      if (showToast) {
        toast.error("Network error while loading inquiries.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    let mounted = true;
    async function initLoad() {
      try {
        const res = await fetch("/api/admin/inquiries");
        if (mounted && res.status === 401) {
          router.push("/login");
          return;
        }
        const json = (await res.json()) as {
          success?: boolean;
          data?: InquiryRecord[];
          isLiveSupabase?: boolean;
        };
        if (mounted && res.ok && json.success && Array.isArray(json.data)) {
          setInquiries(json.data);
          setIsLiveDb(Boolean(json.isLiveSupabase));
        }
      } catch {
        // Keep initial empty state if offline
      } finally {
        if (mounted) setIsLoading(false);
      }
    }
    initLoad();
    return () => {
      mounted = false;
    };
  }, [router]);

  const handleUpdate = async (
    id: string,
    patch: Partial<
      Pick<InquiryRecord, "status" | "assignedTo" | "notes" | "followUpDate">
    >
  ) => {
    setSavingId(id);
    try {
      const res = await fetch(
        `/api/admin/inquiries/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        }
      );
      if (res.status === 401) {
        toast.error("Admin Session Expired", {
          description: "Please sign in again to update inquiries.",
        });
        router.push("/login");
        return;
      }
      const json = (await res.json()) as {
        success?: boolean;
        data?: InquiryRecord;
        error?: string;
      };
      if (res.ok && json.success && json.data) {
        setInquiries((prev) =>
          prev.map((item) => (item.id === id ? json.data! : item))
        );
        toast.success("Inquiry Updated");
      } else {
        toast.error("Update Failed", {
          description: json.error || "Could not update inquiry.",
        });
      }
    } catch {
      toast.error("Network error while updating inquiry.");
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setSavingId(id);
    try {
      const res = await fetch(
        `/api/admin/inquiries/${encodeURIComponent(id)}`,
        {
          method: "DELETE",
        }
      );
      if (res.status === 401) {
        toast.error("Admin Session Expired", {
          description: "Please sign in again to delete inquiries.",
        });
        router.push("/login");
        return;
      }
      if (res.ok) {
        setInquiries((prev) => prev.filter((item) => item.id !== id));
        toast.success("Inquiry Deleted");
      } else {
        toast.error("Failed to delete inquiry");
      }
    } catch {
      toast.error("Network error while deleting inquiry.");
    } finally {
      setSavingId(null);
    }
  };

  const filtered = useMemo(() => {
    return inquiries.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hit =
          item.name.toLowerCase().includes(q) ||
          item.email.toLowerCase().includes(q) ||
          (item.propertyTitle || "").toLowerCase().includes(q) ||
          item.assignedTo.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [inquiries, statusFilter, searchQuery]);

  const counts = useMemo(() => {
    return {
      new: inquiries.filter((i) => i.status === "new").length,
      contacted: inquiries.filter((i) => i.status === "contacted").length,
      scheduled: inquiries.filter((i) => i.status === "scheduled").length,
      closed: inquiries.filter((i) => i.status === "closed").length,
    };
  }, [inquiries]);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Client Inquiries"
        icon={<Inbox className="size-4" />}
        badge={isLiveDb ? "Live Supabase Store" : "Server Memory Store"}
        description="Review incoming viewing requests, assign advisors, and track follow-up status."
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={() => loadInquiries(true)}
            disabled={isLoading}
            className="h-9 cursor-pointer gap-1.5 text-xs"
          >
            <RefreshCw
              className={cn("size-3.5", isLoading && "animate-spin")}
            />
            Refresh
          </Button>
        }
      />

      {/* Status Summary Row (aligned with Portfolio Overview metric cards) */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        {STATUS_OPTIONS.map((opt) => (
          <Card
            key={opt.value}
            size="sm"
            className="border-border bg-card shadow-none"
          >
            <CardHeader className="flex flex-row items-center justify-between pb-1.5">
              <CardTitle className="font-sans text-xs font-medium text-muted-foreground">
                {opt.label}
              </CardTitle>
              <span
                className={cn(
                  "size-2 rounded-full",
                  opt.value === "new"
                    ? "bg-accent"
                    : opt.value === "contacted"
                      ? "bg-info"
                      : opt.value === "scheduled"
                        ? "bg-success"
                        : "bg-muted-foreground"
                )}
              />
            </CardHeader>
            <CardContent className="space-y-1">
              <p className="text-xl font-semibold tracking-tight text-foreground tabular-nums sm:text-2xl">
                {counts[opt.value]}
              </p>
              <p className="text-xs text-muted-foreground">
                {opt.value === "new"
                  ? "Awaiting first response"
                  : opt.value === "contacted"
                    ? "Active correspondence"
                    : opt.value === "scheduled"
                      ? "Private viewing booked"
                      : "Completed inquiries"}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search client, email, property, or advisor..."
            className="pl-9 text-xs"
          />
        </div>

        <div className="inline-flex flex-wrap rounded-[4px] border border-border bg-secondary/50 p-1">
          {(["all", "new", "contacted", "scheduled", "closed"] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={cn(
                  "cursor-pointer rounded-[3px] px-3 py-1 text-xs font-medium capitalize transition-colors",
                  statusFilter === st
                    ? "border border-border bg-card text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {st}
              </button>
            )
          )}
        </div>
      </div>

      {/* Inquiries List */}
      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin text-accent" />
          Loading inquiries...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-[2px] border border-dashed border-border bg-card p-12 text-center">
          <Inbox className="mx-auto mb-2 size-7 text-accent" />
          <p className="text-sm font-semibold text-foreground">
            No inquiries found
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Client contact forms and viewing appointment bookings appear here
            automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((inq) => {
            const nextAction = getNextWorkflowAction(inq.status);
            return (
              <Card
                key={inq.id}
                size="sm"
                className="border-border bg-card shadow-none"
              >
                <CardContent className="space-y-4 p-4 sm:p-5">
                  <div className="flex flex-col justify-between gap-3 border-b border-border pb-3 sm:flex-row sm:items-start">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-foreground">
                          {inq.name}
                        </h3>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] font-medium uppercase",
                            STATUS_BADGE_CLASS[inq.status]
                          )}
                        >
                          {inq.status}
                        </Badge>
                        {inq.propertyTitle && (
                          <Badge
                            variant="secondary"
                            className="text-[11px] font-medium"
                          >
                            {inq.propertyTitle}
                          </Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        <a
                          href={`mailto:${inq.email}`}
                          className="inline-flex items-center gap-1 transition-colors hover:text-foreground hover:underline"
                        >
                          <Mail className="size-3.5 text-muted-foreground" />
                          {inq.email}
                        </a>
                        {inq.phone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="size-3.5 text-muted-foreground" />
                            {inq.phone}
                          </span>
                        )}
                        {inq.preferredDate && (
                          <span className="inline-flex items-center gap-1 font-medium text-success">
                            <Calendar className="size-3.5" />
                            {inq.preferredDate}
                            {inq.preferredTimeSlot
                              ? ` • ${inq.preferredTimeSlot}`
                              : ""}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                          <Clock className="size-3" />
                          {formatInquiryDate(inq.createdAt)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {nextAction && (
                        <Button
                          type="button"
                          size="sm"
                          variant="primary"
                          disabled={savingId === inq.id}
                          onClick={() =>
                            handleUpdate(inq.id, {
                              status: nextAction.nextStatus,
                            })
                          }
                          className="h-8 cursor-pointer px-3 text-xs font-medium"
                        >
                          {nextAction.label}
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        disabled={savingId === inq.id}
                        onClick={() => handleDelete(inq.id)}
                        aria-label={`Delete inquiry from ${inq.name}`}
                        className="size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>

                  {inq.message && (
                    <p className="rounded-[2px] border border-border/60 bg-secondary/40 p-3 text-xs leading-relaxed text-foreground">
                      {inq.message}
                    </p>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-muted-foreground">
                        Status
                      </label>
                      <select
                        value={inq.status}
                        disabled={savingId === inq.id}
                        onChange={(e) =>
                          handleUpdate(inq.id, {
                            status: e.target.value as InquiryStatus,
                          })
                        }
                        className="h-9 w-full rounded-[4px] border border-border bg-card px-2.5 text-xs text-foreground focus:border-accent focus:outline-none"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                        <UserCheck className="size-3 text-accent" />
                        Assigned Advisor
                      </label>
                      <select
                        value={inq.assignedTo}
                        disabled={savingId === inq.id}
                        onChange={(e) =>
                          handleUpdate(inq.id, { assignedTo: e.target.value })
                        }
                        className="h-9 w-full rounded-[4px] border border-border bg-card px-2.5 text-xs text-foreground focus:border-accent focus:outline-none"
                      >
                        {ADVISOR_OPTIONS.map((adv) => (
                          <option key={adv} value={adv}>
                            {adv}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-muted-foreground">
                        Follow-Up Date
                      </label>
                      <Input
                        type="date"
                        value={inq.followUpDate}
                        disabled={savingId === inq.id}
                        onChange={(e) =>
                          handleUpdate(inq.id, { followUpDate: e.target.value })
                        }
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      Internal Concierge Notes
                    </label>
                    <div className="flex gap-2">
                      <Input
                        defaultValue={inq.notes}
                        placeholder="Add internal follow-up notes..."
                        onBlur={(e) => {
                          if (e.target.value !== inq.notes) {
                            handleUpdate(inq.id, { notes: e.target.value });
                          }
                        }}
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
