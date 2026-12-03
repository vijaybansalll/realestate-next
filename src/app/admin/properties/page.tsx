"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PropertyTable } from "@/components/admin/property-table";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/sonner";
import {
  fetchProperties,
  getInitialProperties,
  getLocalOnlyPropertyIds,
  createProperty,
  updateProperty,
  deleteProperty,
  subscribeToProperties,
  testSupabaseConnection,
} from "@/lib/supabase";
import {
  exportPropertiesToCsv,
  exportPropertiesToJson,
  parseImportedProperties,
} from "@/lib/bulk-listings";
import type { Property } from "@/types";
import {
  PlusIcon,
  RefreshCwIcon,
  BuildingIcon,
  AlertTriangle,
  ExternalLink,
  UploadIcon,
  DownloadIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Heading, Text } from "@/components/common";

export default function PropertiesAdminPage() {
  const router = useRouter();
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [properties, setProperties] = useState<Property[]>(() =>
    getInitialProperties()
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isLiveDb, setIsLiveDb] = useState(false);
  const [localOnlyIds, setLocalOnlyIds] = useState<Set<string>>(() =>
    getLocalOnlyPropertyIds()
  );
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const supabaseProjectRef =
    supabaseUrl.match(/^https:\/\/([^.]+)\.supabase\.co/i)?.[1] || "";
  const [dbStatus, setDbStatus] = useState<{
    isConnected: boolean;
    tableExists: boolean;
    isPermissionDenied?: boolean;
    bucketExists: boolean;
    message: string;
    error?: string;
  } | null>(null);

  const loadProperties = async (showSpinner = false) => {
    if (showSpinner) setIsLoading(true);
    try {
      const [res, status] = await Promise.all([
        fetchProperties(),
        testSupabaseConnection(),
      ]);
      setProperties(res.data);
      setIsLiveDb(res.isLiveSupabase);
      setLocalOnlyIds(getLocalOnlyPropertyIds());
      setDbStatus(status);
      if (showSpinner) {
        if (res.isLiveSupabase) {
          toast.success("Database Refreshed", {
            description: `Loaded ${res.data.length} listing${res.data.length === 1 ? "" : "s"} from Supabase.`,
          });
        } else {
          toast.warning("Loaded Local Preview Only", {
            description:
              res.error ||
              "Supabase is unavailable; showing cached local listings.",
          });
        }
      }
    } finally {
      if (showSpinner) setIsLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    async function init() {
      const [res, status] = await Promise.all([
        fetchProperties(),
        testSupabaseConnection(),
      ]);
      if (isMounted) {
        setProperties(res.data);
        setIsLiveDb(res.isLiveSupabase);
        setLocalOnlyIds(getLocalOnlyPropertyIds());
        setDbStatus(status);
      }
    }
    init();

    const unsubscribe = subscribeToProperties((updatedList) => {
      if (isMounted) {
        setProperties(updatedList);
        setLocalOnlyIds(getLocalOnlyPropertyIds());
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const handleDeleteProperty = async (id: string) => {
    const res = await deleteProperty(id);
    setLocalOnlyIds(getLocalOnlyPropertyIds());
    router.refresh();

    if (res.failureReason === "unauthorized") {
      toast.error("Admin Session Expired", {
        description: res.error || "Please sign in again to delete listings.",
      });
      router.push("/login");
      return;
    }

    if (res.isLiveSupabase) {
      toast.success("Property Deleted from Database", {
        description: "Listing was permanently removed from Supabase.",
      });
    } else if (res.failureReason === "unconfigured") {
      toast.warning("Removed from Local Preview Only", {
        description:
          "Supabase is not configured; listing was removed from browser cache only.",
      });
    } else {
      toast.error("Database Delete Failed — Removed Locally Only", {
        description:
          res.error ||
          "Could not confirm deletion with Supabase. The listing may reappear on database refresh.",
        duration: 7000,
      });
    }
  };

  const handleExportProperties = (
    items: Property[],
    format: "json" | "csv"
  ) => {
    const content =
      format === "json"
        ? exportPropertiesToJson(items)
        : exportPropertiesToCsv(items);
    const blob = new Blob([content], {
      type:
        format === "json"
          ? "application/json;charset=utf-8"
          : "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `properties-export-${new Date().toISOString().slice(0, 10)}.${format}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${items.length} listing(s) as ${format.toUpperCase()}`);
  };

  const handleBulkUpdate = async (
    ids: string[],
    updates: Partial<Property>
  ) => {
    let confirmed = 0;
    let failed = 0;

    for (const id of ids) {
      const res = await updateProperty(id, updates);
      if (res.failureReason === "unauthorized") {
        toast.error("Admin Session Expired", {
          description: res.error || "Please sign in again to update listings.",
        });
        router.push("/login");
        return;
      }
      if (res.isLiveSupabase) {
        confirmed += 1;
      } else {
        failed += 1;
      }
    }

    setLocalOnlyIds(getLocalOnlyPropertyIds());
    router.refresh();
    if (failed === 0) {
      toast.success(`Updated ${confirmed} listing(s) in database.`);
    } else {
      toast.warning(
        `Updated ${ids.length} listing(s) (${confirmed} confirmed in DB, ${failed} local-only).`
      );
    }
  };

  const handleBulkDelete = async (ids: string[]) => {
    let confirmed = 0;
    let failed = 0;

    for (const id of ids) {
      const res = await deleteProperty(id);
      if (res.failureReason === "unauthorized") {
        toast.error("Admin Session Expired", {
          description: res.error || "Please sign in again to delete listings.",
        });
        router.push("/login");
        return;
      }
      if (res.isLiveSupabase) {
        confirmed += 1;
      } else {
        failed += 1;
      }
    }

    setLocalOnlyIds(getLocalOnlyPropertyIds());
    router.refresh();
    if (failed === 0) {
      toast.success(`Deleted ${confirmed} listing(s) from database.`);
    } else {
      toast.warning(
        `Removed ${ids.length} listing(s) (${confirmed} deleted from DB, ${failed} local-only).`
      );
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsImporting(true);
    try {
      const text = await file.text();
      const hint = file.name.toLowerCase().endsWith(".json")
        ? "json"
        : file.name.toLowerCase().endsWith(".csv")
          ? "csv"
          : undefined;
      const parsed = parseImportedProperties(text, hint);

      if (parsed.items.length === 0) {
        toast.error("Import Failed", {
          description: parsed.errors[0] || "No valid property rows found.",
        });
        return;
      }

      let liveCount = 0;
      let localCount = 0;
      for (const item of parsed.items) {
        const res = await createProperty(item);
        if (res.failureReason === "unauthorized") {
          toast.error("Admin Session Expired", {
            description: res.error || "Please sign in again to import listings.",
          });
          router.push("/login");
          return;
        }
        if (res.isLiveSupabase) {
          liveCount += 1;
        } else {
          localCount += 1;
        }
      }

      setLocalOnlyIds(getLocalOnlyPropertyIds());
      router.refresh();
      toast.success(
        `Imported ${parsed.items.length} listing(s) (${liveCount} saved in DB, ${localCount} local preview).`,
        {
          description:
            parsed.errors.length > 0
              ? `${parsed.errors.length} row(s) skipped due to validation errors.`
              : undefined,
        }
      );
    } finally {
      setIsImporting(false);
      if (importInputRef.current) {
        importInputRef.current.value = "";
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col gap-3.5 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Heading as="h1" size="md" className="flex items-center gap-2 font-sans text-foreground">
            <BuildingIcon className="size-5 text-accent sm:size-6" />
            Properties Directory
          </Heading>
          <Text variant="muted" size="xs" className="mt-1">
            Manage listings, pricing, verification state, and portfolio exports.
          </Text>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <input
            ref={importInputRef}
            type="file"
            accept=".json,.csv,application/json,text/csv"
            onChange={handleImportFile}
            className="hidden"
          />

          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={isImporting}
            onClick={() => importInputRef.current?.click()}
            className="h-9 cursor-pointer gap-1.5 text-xs"
          >
            <UploadIcon className="size-3.5 text-muted-foreground" />
            {isImporting ? "Importing..." : "Import"}
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={properties.length === 0}
            onClick={() => handleExportProperties(properties, "csv")}
            className="h-9 cursor-pointer gap-1.5 text-xs"
          >
            <DownloadIcon className="size-3.5 text-muted-foreground" />
            CSV
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={properties.length === 0}
            onClick={() => handleExportProperties(properties, "json")}
            className="h-9 cursor-pointer gap-1.5 text-xs"
          >
            <DownloadIcon className="size-3.5 text-muted-foreground" />
            JSON
          </Button>

          <Button
            size="icon"
            variant="outline"
            onClick={() => loadProperties(true)}
            disabled={isLoading}
            className="size-9 shrink-0 cursor-pointer text-muted-foreground hover:text-foreground"
            title="Refresh listings"
          >
            <RefreshCwIcon
              className={`size-4 ${isLoading ? "animate-spin" : ""}`}
            />
          </Button>

          <Link
            href="/admin/properties/new"
            className={cn(
              buttonVariants({ variant: "primary", size: "sm" }),
              "h-9 flex-1 justify-center gap-1.5 text-xs font-semibold sm:flex-initial"
            )}
          >
            <PlusIcon className="size-4" />
            Add Property
          </Link>
        </div>
      </div>

      {/* Supabase Connection Warning Banner */}
      {dbStatus &&
        (!isLiveDb || dbStatus.isPermissionDenied || !dbStatus.tableExists) && (
          <div className="rounded-[2px] border border-accent/40 bg-card p-4 text-foreground">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-accent" />
              <div className="flex-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    {dbStatus.isPermissionDenied
                      ? "Supabase Permission Denied: Table 'properties' is missing role permissions"
                      : "Supabase Table Missing: Running in Local Demo Store mode"}
                  </h3>
                  <Badge
                    variant="outline"
                    className="border-accent/40 text-[10px] text-accent"
                  >
                    Local Store Only
                  </Badge>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {dbStatus.isPermissionDenied ? (
                    <>
                      The{" "}
                      <code className="rounded-[2px] bg-secondary px-1.5 py-0.5 font-mono text-foreground">
                        public.properties
                      </code>{" "}
                      table exists, but Postgres denied access to the API key
                      role (
                      <code className="font-mono text-foreground">anon</code>,
                      error code 42501). Table privileges and RLS policy must be granted in SQL Editor.
                    </>
                  ) : (
                    <>
                      Table{" "}
                      <code className="rounded-[2px] bg-secondary px-1.5 py-0.5 font-mono text-foreground">
                        public.properties
                      </code>{" "}
                      does not exist in your Supabase project
                      {supabaseProjectRef ? (
                        <>
                          {" "}(
                          <code className="font-mono text-foreground">
                            {supabaseProjectRef}
                          </code>
                          )
                        </>
                      ) : null}
                      .
                    </>
                  )}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                  <a
                    href={
                      supabaseProjectRef
                        ? `https://supabase.com/dashboard/project/${supabaseProjectRef}/sql/new`
                        : "https://supabase.com/dashboard"
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-accent underline underline-offset-4 hover:text-foreground"
                  >
                    Open Supabase SQL Editor <ExternalLink className="size-3" />
                  </a>
                  <span className="text-border">•</span>
                  <span className="text-muted-foreground">
                    Run{" "}
                    <strong className="text-foreground">
                      supabase/schema.sql
                    </strong>{" "}
                    to grant permissions and enable live Supabase CRUD.
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

      {/* Property Table with Multi-Image preview & bulk tools */}
      <PropertyTable
        properties={properties}
        onDeleteProperty={handleDeleteProperty}
        onBulkUpdate={handleBulkUpdate}
        onBulkDelete={handleBulkDelete}
        onExportProperties={handleExportProperties}
        isLoading={isLoading}
        localOnlyIds={localOnlyIds}
      />
    </div>
  );
}
