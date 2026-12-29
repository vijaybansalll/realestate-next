"use client";

import { useState } from "react";
import {
  User,
  Mail,
  Phone,
  MessageSquare,
  Loader2,
  CheckCircle2,
  Sparkles,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { MotionSpin } from "@/components/motion/primitives";
import { MorphLabel } from "@/components/motion/morph-text";
import type { Property } from "@/types";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { FormProgressSteps } from "@/components/common/form-progress-steps";
import { useVisitorPreferences } from "@/lib/visitor-preferences";
import {
  type ContactFieldErrors,
  type ContactFormValues,
  validateContactField,
  validateContactFields,
} from "@/lib/contact-validation";
import { cn } from "@/lib/utils";

interface PropertyDetailInquiryFormProps {
  property: Property;
}

export function PropertyDetailInquiryForm({
  property,
}: PropertyDetailInquiryFormProps) {
  const { addInquiryReceipt, markInquiryCancelled } = useVisitorPreferences();
  const [confirmationCode, setConfirmationCode] = useState<string | null>(null);
  const [inquiryId, setInquiryId] = useState<string | null>(null);
  const [cancelToken, setCancelToken] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string>("");
  const [submitted, setSubmitted] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });
  const [errors, setErrors] = useState<ContactFieldErrors>({});
  const [touched, setTouched] = useState<
    Record<keyof ContactFormValues, boolean>
  >({
    name: false,
    email: false,
    phone: false,
    message: false,
  });

  const handleFieldChange = (field: keyof ContactFormValues, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (touched[field] || errors[field]) {
      const nextErr = validateContactField(field, value);
      setErrors((prev) => ({ ...prev, [field]: nextErr }));
    }
  };

  const handleFieldBlur = (field: keyof ContactFormValues, value: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const nextErr = validateContactField(field, value);
    setErrors((prev) => ({ ...prev, [field]: nextErr }));
  };

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    const nextErrors = validateContactFields(formData);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setTouched({
        name: true,
        email: true,
        phone: true,
        message: true,
      });
      const firstError =
        nextErrors.name ||
        nextErrors.email ||
        nextErrors.phone ||
        nextErrors.message;
      if (firstError) {
        toast.error("Please check your contact details", {
          description: firstError,
        });
      }
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    const rawImage = property.image || property.images?.[0] || "";
    const safePropertyImage =
      (rawImage.startsWith("https://") ||
        rawImage.startsWith("http://") ||
        rawImage.startsWith("/")) &&
      rawImage.length <= 1000
        ? rawImage
        : undefined;

    const searchParams =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search)
        : null;
    const leadContext = {
      landingPath:
        typeof window !== "undefined" ? window.location.pathname : undefined,
      searchQuery:
        searchParams?.get("search") || searchParams?.get("q") || undefined,
      preset: searchParams?.get("preset") || undefined,
      campaign:
        searchParams?.get("utm_campaign") ||
        searchParams?.get("campaign") ||
        undefined,
      referrer:
        typeof document !== "undefined" && document.referrer
          ? document.referrer.slice(0, 200)
          : undefined,
    };

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          message: formData.message.trim(),
          propertyId: property.id,
          propertyTitle: property.title,
          propertyLocation: property.location,
          propertyPrice: property.formattedPrice,
          ...(safePropertyImage ? { propertyImage: safePropertyImage } : {}),
          source: "property-detail-page",
          leadContext,
        }),
      });

      const res = (await response.json()) as {
        success?: boolean;
        inquiryId?: string;
        confirmationCode?: string;
        cancelToken?: string;
        error?: string;
      };

      if (response.ok && res.success) {
        const finalId = res.inquiryId || `inq-${Date.now()}`;
        const finalCode = res.confirmationCode || "VL-CONFIRMED";
        setInquiryId(finalId);
        setConfirmationCode(finalCode);
        setCancelToken(res.cancelToken || null);
        setSubmittedEmail(formData.email.trim());
        setCancelled(false);
        setSubmitted(true);
        addInquiryReceipt({
          id: finalId,
          confirmationCode: finalCode,
          cancelToken: res.cancelToken,
          email: formData.email.trim(),
          propertyId: property.id,
          propertyTitle: property.title,
          propertyLocation: property.location,
          propertyPrice: property.formattedPrice,
          message: formData.message.trim(),
          source: "property-detail-page",
          status: "active",
          createdAt: new Date().toISOString(),
        });
        toast.success("Inquiry Sent", {
          description: `Your inquiry for ${property.title} was emailed directly to our team. We will reply to you via email.`,
        });
      } else {
        toast.error("Request Failed", {
          description: res?.error || "Failed to submit inquiry.",
        });
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to submit inquiry.";
      toast.error("Submission Error", {
        description: message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelInquiry = async () => {
    if (!inquiryId || !submittedEmail || !cancelToken) {
      toast.error("Cancellation token unavailable for this inquiry.");
      return;
    }
    setCancelling(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inquiryId,
          email: submittedEmail,
          cancelToken,
        }),
      });
      if (res.ok) {
        setCancelled(true);
        markInquiryCancelled(inquiryId);
        toast("Inquiry Cancelled", {
          description: `Your request (${confirmationCode}) was marked cancelled.`,
        });
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error("Could not cancel inquiry", {
          description:
            err.error || "Please reply to our confirmation email instead.",
        });
      }
    } catch {
      toast.error("Network error while cancelling inquiry.");
    } finally {
      setCancelling(false);
    }
  };

  if (submitted) {
    return (
      <div className="mt-5 space-y-4">
        <FormProgressSteps
          steps={["Your Details", "Confirmed"]}
          currentStep={2}
          isCompleted={true}
        />
        <div className="flex flex-col items-center justify-center rounded-lg border border-success/25 bg-success/5 p-6 text-center">
          {cancelled ? (
            <XCircle className="mb-2 size-10 text-muted-foreground" />
          ) : (
            <CheckCircle2 className="mb-2 size-10 text-success" />
          )}
          <h4 className="font-heading text-sm font-semibold text-foreground">
            <MorphLabel>
              {cancelled ? "Inquiry Request Cancelled" : "Inquiry Sent"}
            </MorphLabel>
          </h4>
          {confirmationCode && (
            <span className="mt-1 rounded-lg border border-border bg-secondary px-2.5 py-0.5 font-mono text-[11px] font-medium text-foreground">
              Ref: {confirmationCode}
            </span>
          )}
          <p className="mt-2 text-xs text-muted-foreground">
            {cancelled ? (
              "Your viewing or availability inquiry has been cancelled."
            ) : (
              <>
                Your message for{" "}
                <strong className="font-medium text-foreground">
                  {property.title}
                </strong>{" "}
                has been sent to our admin inbox. Review or manage requests in{" "}
                <Link href="/saved" className="text-accent underline">
                  My Saved Hub
                </Link>
                .
              </>
            )}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            {!cancelled && (
              <button
                type="button"
                disabled={cancelling}
                onClick={handleCancelInquiry}
                className="cursor-pointer rounded-lg border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-destructive"
              >
                <MorphLabel>
                  {cancelling ? "Cancelling..." : "Cancel Request"}
                </MorphLabel>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setCancelled(false);
                setFormData({ name: "", email: "", phone: "", message: "" });
              }}
              className="cursor-pointer text-xs font-medium text-foreground underline-offset-4 hover:text-accent hover:underline"
            >
              Send another inquiry
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleAttachAvailabilityPrompt = () => {
    const promptText = `Hello, could you confirm whether ${property.title} (${property.location}) at ${property.formattedPrice} is still available for viewing and ${property.purpose === "rent" ? "lease" : "acquisition"}?`;
    handleFieldChange("message", promptText);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3.5">
      <FormProgressSteps
        steps={["Your Details", "Confirmed"]}
        currentStep={1}
      />

      {/* #10 Quick Listing Availability Prompt */}
      <button
        type="button"
        onClick={handleAttachAvailabilityPrompt}
        className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-accent/40 bg-accent/10 px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:bg-accent/15"
      >
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="size-3.5 text-accent" />
          Ask: &ldquo;Is this property still available?&rdquo;
        </span>
        <span className="text-[10px] font-semibold text-accent uppercase">
          Prefill
        </span>
      </button>

      <div>
        <label className="mb-1 block text-xs font-medium text-foreground">
          Full Name <span className="text-accent">*</span>
        </label>
        <div className="relative">
          <User className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            required
            type="text"
            maxLength={120}
            aria-invalid={Boolean(errors.name)}
            placeholder="Sir / Lady Harrison"
            value={formData.name}
            onChange={(e) => handleFieldChange("name", e.target.value)}
            onBlur={(e) => handleFieldBlur("name", e.target.value)}
            className={cn(
              "w-full rounded-lg border bg-card py-2.5 pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus:ring-2 focus:outline-none",
              errors.name
                ? "border-destructive focus:border-destructive focus:ring-destructive/20"
                : "border-border focus:border-ring focus:ring-ring/30"
            )}
          />
        </div>
        {errors.name && (
          <p role="alert" className="mt-1 text-[11px] text-destructive">
            {errors.name}
          </p>
        )}
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-foreground">
          Email Address <span className="text-accent">*</span>
        </label>
        <div className="relative">
          <Mail className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            required
            type="email"
            maxLength={254}
            aria-invalid={Boolean(errors.email)}
            placeholder="harrison@estate-family.com"
            value={formData.email}
            onChange={(e) => handleFieldChange("email", e.target.value)}
            onBlur={(e) => handleFieldBlur("email", e.target.value)}
            className={cn(
              "w-full rounded-lg border bg-card py-2.5 pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus:ring-2 focus:outline-none",
              errors.email
                ? "border-destructive focus:border-destructive focus:ring-destructive/20"
                : "border-border focus:border-ring focus:ring-ring/30"
            )}
          />
        </div>
        {errors.email && (
          <p role="alert" className="mt-1 text-[11px] text-destructive">
            {errors.email}
          </p>
        )}
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-foreground">
          Phone Number
        </label>
        <div className="relative">
          <Phone className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="tel"
            maxLength={40}
            aria-invalid={Boolean(errors.phone)}
            placeholder="+1 (555) 019-2834"
            value={formData.phone}
            onChange={(e) => handleFieldChange("phone", e.target.value)}
            onBlur={(e) => handleFieldBlur("phone", e.target.value)}
            className={cn(
              "w-full rounded-lg border bg-card py-2.5 pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus:ring-2 focus:outline-none",
              errors.phone
                ? "border-destructive focus:border-destructive focus:ring-destructive/20"
                : "border-border focus:border-ring focus:ring-ring/30"
            )}
          />
        </div>
        {errors.phone && (
          <p role="alert" className="mt-1 text-[11px] text-destructive">
            {errors.phone}
          </p>
        )}
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-foreground">
          Message / Special Requirements
        </label>
        <div className="relative">
          <MessageSquare className="absolute top-3 left-3 size-4 text-muted-foreground" />
          <textarea
            rows={2}
            maxLength={2000}
            aria-invalid={Boolean(errors.message)}
            placeholder="Specific questions or NDA requirements..."
            value={formData.message}
            onChange={(e) => handleFieldChange("message", e.target.value)}
            onBlur={(e) => handleFieldBlur("message", e.target.value)}
            className={cn(
              "w-full resize-none rounded-lg border bg-card py-2.5 pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus:ring-2 focus:outline-none",
              errors.message
                ? "border-destructive focus:border-destructive focus:ring-destructive/20"
                : "border-border focus:border-ring focus:ring-ring/30"
            )}
          />
        </div>
        {errors.message && (
          <p role="alert" className="mt-1 text-[11px] text-destructive">
            {errors.message}
          </p>
        )}
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        className="mt-2 w-full cursor-pointer"
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <>
            <MotionSpin className="mr-2"><Loader2 className="size-4" /></MotionSpin>
            <MorphLabel>Sending Inquiry...</MorphLabel>
          </>
        ) : (
          <MorphLabel>Send Inquiry</MorphLabel>
        )}
      </Button>
    </form>
  );
}

export default PropertyDetailInquiryForm;
