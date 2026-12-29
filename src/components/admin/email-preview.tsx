"use client";

import { useState, useMemo } from "react";
import { MotionSpin } from "@/components/motion/primitives";
import {
  Mail,
  Send,
  Smartphone,
  Monitor,
  Copy,
  Check,
  Code,
  FileText,
  Eye,
  Sparkles,
  Building,
  Calendar,
  User,
  RefreshCw,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { AdminPageHeader } from "@/components/admin/layout";
import {
  type EmailTemplateType,
  type ContactEmailPayload,
  renderEmailTemplate,
} from "@/lib/email-templates";
import { sendTestEmailAction } from "@/app/admin/emails/actions";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

const defaultSamplePayload: ContactEmailPayload = {
  name: "Claire Moreau",
  email: "claire.moreau@estates-client.ca",
  phone: "+1 (604) 555-0148",
  propertyTitle: "Villa Lumina Estate",
  propertyLocation: "West Vancouver, British Columbia, Canada",
  propertyPrice: "$14,500,000",
  preferredDate: "Thursday, December 10 at 2:00 PM PST",
  source: "property-inquiry-modal",
  message:
    "I am inquiring regarding the private acquisition of Villa Lumina. Kindly arrange a private showing for my principal and forward the architectural specifications dossier.",
};

const TEMPLATE_METADATA: Record<
  EmailTemplateType,
  {
    name: string;
    description: string;
    target: "Internal Concierge" | "Client Auto-Reply" | "Client Showing";
    icon: typeof Mail;
  }
> = {
  "inquiry-notification": {
    name: "Advisory Notification",
    description:
      "Dispatched instantly to estate managers & concierge when a new inquiry or private tour is requested.",
    target: "Internal Concierge",
    icon: Mail,
  },
  "client-confirmation": {
    name: "Client Confirmation",
    description:
      "Sent to the prospective buyer/client reassuring them that their inquiry has been received by an advisor.",
    target: "Client Auto-Reply",
    icon: Sparkles,
  },
  "viewing-request": {
    name: "Showing & Tour Schedule",
    description:
      "Dedicated itinerary and preparation details sent when a private showing date is requested.",
    target: "Client Showing",
    icon: Calendar,
  },
};

export function EmailPreviewClient() {
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplateType>(
    "inquiry-notification"
  );
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [showBanner, setShowBanner] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<"preview" | "text" | "html">(
    "preview"
  );

  const [testEmailAddress, setTestEmailAddress] = useState("");
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  // Editable sample payload
  const [payload, setPayload] =
    useState<ContactEmailPayload>(defaultSamplePayload);
  const [isEditingData, setIsEditingData] = useState(false);

  // Render the template with isWebPreview: true so images render seamlessly in browser
  const rendered = useMemo(() => {
    return renderEmailTemplate(selectedTemplate, payload, {
      isWebPreview: true,
      showBanner,
      theme,
    });
  }, [selectedTemplate, payload, showBanner, theme]);

  const handleCopyHtml = async () => {
    try {
      await navigator.clipboard.writeText(rendered.html);
      setIsCopied(true);
      toast.success("Email HTML copied to clipboard!");
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      toast.error("Failed to copy HTML to clipboard.");
    }
  };

  const handleSendTestEmail = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!testEmailAddress || !testEmailAddress.includes("@")) {
      toast.error("Please enter a valid email address.");
      return;
    }

    setIsSendingTest(true);
    try {
      const res = await sendTestEmailAction(testEmailAddress, selectedTemplate);
      if (res.success) {
        toast.success("Test Email Dispatched!", {
          description: `Delivered to ${testEmailAddress}. Message ID: ${res.messageId || "Sent"}`,
        });
        setTestEmailAddress("");
      } else {
        toast.error("Dispatch Failed", {
          description: res.message,
        });
      }
    } catch (err) {
      toast.error("Dispatch Error", {
        description:
          err instanceof Error ? err.message : "Failed to transmit test email.",
      });
    } finally {
      setIsSendingTest(false);
    }
  };

  const resetSampleData = () => {
    setPayload(defaultSamplePayload);
    toast.info("Sample data reset to default.");
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Email Templates"
        icon={<Mail className="size-4" />}
        badge="Client & Concierge System"
        description={`Preview, test, and inspect the responsive email system for ${siteConfig.name} concierge communications.`}
        actions={
          <form
            onSubmit={handleSendTestEmail}
            className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center"
          >
            <div className="relative min-w-57.5">
              <Input
                type="email"
                placeholder="Send test to your email..."
                value={testEmailAddress}
                onChange={(e) => setTestEmailAddress(e.target.value)}
                className="h-9 pr-8 text-xs"
              />
              <Mail className="absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            </div>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isSendingTest || !testEmailAddress}
              className="h-9 gap-1.5 px-3 text-xs font-semibold"
            >
              {isSendingTest ? (
                <>
                  <MotionSpin>
                  <Loader2 className="size-3.5" />
                </MotionSpin>
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <Send className="size-3.5" />
                  <span>Send Test</span>
                </>
              )}
            </Button>
          </form>
        }
      />

      {/* Template Selection Tabs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {(Object.keys(TEMPLATE_METADATA) as EmailTemplateType[]).map((key) => {
          const meta = TEMPLATE_METADATA[key];
          const Icon = meta.icon;
          const isSelected = selectedTemplate === key;

          return (
            <button
              key={key}
              onClick={() => setSelectedTemplate(key)}
              className={cn(
                "group relative flex cursor-pointer flex-col items-start gap-2 rounded-xl border p-4 text-left transition-colors",
                isSelected
                  ? "border-accent bg-surface-raised ring-1 ring-accent/40"
                  : "border-border bg-card hover:bg-secondary/40"
              )}
            >
              <div className="flex w-full items-center justify-between">
                <div
                  className={cn(
                    "flex size-8 items-center justify-center rounded-lg border transition-colors",
                    isSelected
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-border bg-secondary text-muted-foreground"
                  )}
                >
                  <Icon className="size-4" />
                </div>
                <span
                  className={cn(
                    "text-[10px] font-semibold tracking-wider uppercase",
                    isSelected ? "text-accent" : "text-muted-foreground"
                  )}
                >
                  {meta.target}
                </span>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  {meta.name}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                  {meta.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Control Bar & Options */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
        {/* Left: View Mode Toggle */}
        <div className="flex items-center gap-1">
          <Button
            variant={viewMode === "preview" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setViewMode("preview")}
            className="h-8 gap-1.5 text-xs"
          >
            <Eye className="size-3.5" />
            <span>Interactive Preview</span>
          </Button>
          <Button
            variant={viewMode === "text" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setViewMode("text")}
            className="h-8 gap-1.5 text-xs"
          >
            <FileText className="size-3.5" />
            <span>Plain Text</span>
          </Button>
          <Button
            variant={viewMode === "html" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setViewMode("html")}
            className="h-8 gap-1.5 text-xs"
          >
            <Code className="size-3.5" />
            <span>HTML Source</span>
          </Button>
        </div>

        {/* Right: Device Viewport & Theme Toggles */}
        <div className="flex items-center gap-2">
          {viewMode === "preview" && (
            <>
              {/* Viewport Width */}
              <div className="flex items-center rounded-lg border border-border p-0.5">
                <button
                  type="button"
                  onClick={() => setViewport("desktop")}
                  title="Desktop View (640px)"
                  className={cn(
                    "flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-xs transition-colors",
                    viewport === "desktop"
                      ? "bg-secondary font-medium text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Monitor className="size-3.5" />
                  <span>Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewport("mobile")}
                  title="Mobile View (375px)"
                  className={cn(
                    "flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-xs transition-colors",
                    viewport === "mobile"
                      ? "bg-secondary font-medium text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Smartphone className="size-3.5" />
                  <span>Mobile</span>
                </button>
              </div>

              {/* Light / Dark Email Preview Toggle */}
              <div className="flex items-center rounded-lg border border-border p-0.5">
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={cn(
                    "cursor-pointer rounded-md px-2 py-1 text-xs transition-colors",
                    theme === "light"
                      ? "bg-secondary font-medium text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Light
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={cn(
                    "cursor-pointer rounded-md px-2 py-1 text-xs transition-colors",
                    theme === "dark"
                      ? "bg-secondary font-medium text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Dark
                </button>
              </div>

              {/* House Banner Toggle */}
              <div className="flex items-center rounded-lg border border-border p-0.5">
                <button
                  type="button"
                  onClick={() => setShowBanner(!showBanner)}
                  title={showBanner ? "Hide House Banner" : "Show House Banner"}
                  className={cn(
                    "flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs transition-colors",
                    showBanner
                      ? "bg-accent/15 font-medium text-accent"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Building className="size-3.5" />
                  <span>Banner: {showBanner ? "On" : "Off"}</span>
                </button>
              </div>
            </>
          )}

          {/* Edit Mock Data Toggle */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditingData(!isEditingData)}
            className="h-8 gap-1.5 text-xs"
          >
            <User className="size-3.5" />
            <span>
              {isEditingData ? "Hide Sample Data" : "Edit Sample Data"}
            </span>
          </Button>

          {/* Copy HTML Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyHtml}
            className="h-8 gap-1.5 text-xs"
          >
            {isCopied ? (
              <>
                <Check className="size-3.5 text-success" />
                <span className="text-success">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="size-3.5" />
                <span>Copy HTML</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Editable Sample Data Drawer / Panel */}
      {isEditingData && (
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h4 className="text-xs font-semibold tracking-wider text-foreground uppercase">
                Customize Sample Payload Values
              </h4>
              <p className="text-xs text-muted-foreground">
                Changes update the preview in real-time.
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={resetSampleData}
              className="h-7 gap-1 text-xs text-muted-foreground"
            >
              <RefreshCw className="size-3" />
              <span>Reset Defaults</span>
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <Label className="text-xs">Client Full Name</Label>
              <Input
                value={payload.name}
                onChange={(e) =>
                  setPayload((p) => ({ ...p, name: e.target.value }))
                }
                className="mt-1 h-8 text-xs"
              />
            </div>
            <div>
              <Label className="text-xs">Client Email</Label>
              <Input
                value={payload.email}
                onChange={(e) =>
                  setPayload((p) => ({ ...p, email: e.target.value }))
                }
                className="mt-1 h-8 text-xs"
              />
            </div>
            <div>
              <Label className="text-xs">Client Telephone</Label>
              <Input
                value={payload.phone || ""}
                onChange={(e) =>
                  setPayload((p) => ({ ...p, phone: e.target.value }))
                }
                className="mt-1 h-8 text-xs"
              />
            </div>
            <div>
              <Label className="text-xs">Estate / Property Title</Label>
              <Input
                value={payload.propertyTitle || ""}
                onChange={(e) =>
                  setPayload((p) => ({ ...p, propertyTitle: e.target.value }))
                }
                className="mt-1 h-8 text-xs"
              />
            </div>
            <div>
              <Label className="text-xs">Estate Valuation / Price</Label>
              <Input
                value={payload.propertyPrice || ""}
                onChange={(e) =>
                  setPayload((p) => ({ ...p, propertyPrice: e.target.value }))
                }
                className="mt-1 h-8 text-xs"
              />
            </div>
            <div>
              <Label className="text-xs">Preferred Showing Date</Label>
              <Input
                value={payload.preferredDate || ""}
                onChange={(e) =>
                  setPayload((p) => ({ ...p, preferredDate: e.target.value }))
                }
                className="mt-1 h-8 text-xs"
              />
            </div>
            <div className="sm:col-span-3">
              <Label className="text-xs">
                Custom Banner URL (Optional, defaults to architectural villa
                banner)
              </Label>
              <Input
                placeholder="https://... or /email-banner.jpg"
                value={payload.propertyImage || ""}
                onChange={(e) =>
                  setPayload((p) => ({ ...p, propertyImage: e.target.value }))
                }
                className="mt-1 h-8 text-xs"
              />
            </div>
            <div className="sm:col-span-3">
              <Label className="text-xs">Client Message / Notes</Label>
              <Textarea
                rows={2}
                value={payload.message || ""}
                onChange={(e) =>
                  setPayload((p) => ({ ...p, message: e.target.value }))
                }
                className="mt-1 text-xs"
              />
            </div>
          </div>
        </div>
      )}

      {/* Main Preview Screen */}
      <div className="overflow-hidden rounded-xl border border-border bg-secondary/40">
        {/* Subject Bar Display */}
        <div className="flex items-center gap-2 border-b border-border bg-card px-4 py-2.5 text-xs">
          <span className="font-semibold text-muted-foreground">Subject:</span>
          <span className="font-mono text-foreground">{rendered.subject}</span>
        </div>

        {/* View Mode: Interactive Iframe Preview */}
        {viewMode === "preview" && (
          <div className="flex min-h-180 items-start justify-center bg-background p-4 transition-colors sm:p-8">
            <div
              className={cn(
                "overflow-hidden rounded-lg transition-all duration-300",
                viewport === "desktop"
                  ? "w-full max-w-160 shadow-xl"
                  : "w-93.75 shadow-xl ring-8 ring-[#282724]"
              )}
            >
              <iframe
                title="Email Preview"
                srcDoc={rendered.html}
                className="h-187.5 w-full border-0 bg-transparent"
                sandbox="allow-same-origin"
              />
            </div>
          </div>
        )}

        {/* View Mode: Plain Text Fallback */}
        {viewMode === "text" && (
          <div className="p-6">
            <div className="mb-2 text-xs font-semibold text-muted-foreground">
              Plain Text Fallback (Used by screen readers, smart watches, and
              text-only clients):
            </div>
            <pre className="max-h-150 overflow-auto rounded-xl border border-border bg-card p-5 font-mono text-xs leading-relaxed text-foreground">
              {rendered.text}
            </pre>
          </div>
        )}

        {/* View Mode: HTML Source Code */}
        {viewMode === "html" && (
          <div className="p-6">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold text-muted-foreground">
              <span>Inline Styled Responsive HTML:</span>
              <button
                type="button"
                onClick={handleCopyHtml}
                className="cursor-pointer text-accent hover:underline"
              >
                Copy Full Markup
              </button>
            </div>
            <pre className="max-h-150 overflow-auto rounded-xl border border-border bg-card p-5 font-mono text-xs leading-relaxed text-foreground">
              {rendered.html}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
