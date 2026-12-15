"use client";

import { useState } from "react";
import {
  User,
  Mail,
  Phone,
  MessageSquare,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import type { Property } from "@/types";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { FormProgressSteps } from "@/components/common/form-progress-steps";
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
  const [confirmationCode, setConfirmationCode] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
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

  const handleSubmit = async (e: React.FormEvent) => {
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
        }),
      });

      const res = (await response.json()) as {
        success?: boolean;
        confirmationCode?: string;
        error?: string;
      };

      if (response.ok && res.success) {
        setConfirmationCode(res.confirmationCode || "VL-CONFIRMED");
        setSubmitted(true);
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

  if (submitted) {
    return (
      <div className="mt-5 space-y-4">
        <FormProgressSteps
          steps={["Your Details", "Confirmed"]}
          currentStep={2}
          isCompleted={true}
        />
        <div className="flex flex-col items-center justify-center rounded-[4px] border border-success/25 bg-success/5 p-6 text-center">
          <CheckCircle2 className="mb-2 size-10 text-success" />
          <h4 className="font-heading text-sm font-semibold text-foreground">
            Inquiry Sent
          </h4>
          {confirmationCode && (
            <span className="mt-1 rounded-[4px] border border-border bg-secondary px-2.5 py-0.5 font-mono text-[11px] font-medium text-foreground">
              Ref: {confirmationCode}
            </span>
          )}
          <p className="mt-2 text-xs text-muted-foreground">
            Your message for{" "}
            <strong className="font-medium text-foreground">
              {property.title}
            </strong>{" "}
            has been sent to our admin inbox. Our team will follow up directly
            by email.
          </p>
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setFormData({ name: "", email: "", phone: "", message: "" });
            }}
            className="mt-4 cursor-pointer text-xs font-medium text-foreground underline-offset-4 hover:text-accent hover:underline"
          >
            Send another inquiry
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3.5">
      <FormProgressSteps
        steps={["Your Details", "Confirmed"]}
        currentStep={1}
      />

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
              "w-full rounded-[4px] border bg-card py-2.5 pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus:ring-2 focus:outline-none",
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
              "w-full rounded-[4px] border bg-card py-2.5 pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus:ring-2 focus:outline-none",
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
              "w-full rounded-[4px] border bg-card py-2.5 pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus:ring-2 focus:outline-none",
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
              "w-full resize-none rounded-[4px] border bg-card py-2.5 pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus:ring-2 focus:outline-none",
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
            <Loader2 className="mr-2 size-4 animate-spin" />
            <span>Sending Inquiry...</span>
          </>
        ) : (
          <span>Send Inquiry</span>
        )}
      </Button>
    </form>
  );
}

export default PropertyDetailInquiryForm;
