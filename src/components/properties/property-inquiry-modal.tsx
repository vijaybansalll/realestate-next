"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  CheckCircle2,
  Mail,
  Phone,
  User,
  MessageSquare,
  Loader2,
} from "lucide-react";
import type { Property } from "@/types";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { MotionSpin } from "@/components/motion/primitives";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { FormProgressSteps } from "@/components/common/form-progress-steps";
import {
  type ContactFieldErrors,
  type ContactFormValues,
  validateContactField,
  validateContactFields,
} from "@/lib/contact-validation";
import { cn } from "@/lib/utils";

interface PropertyInquiryModalProps {
  property: Property | null;
  onClose: () => void;
}

export function PropertyInquiryModal({
  property,
  onClose,
}: PropertyInquiryModalProps) {
  const [submitted, setSubmitted] = useState(false);
  const [confirmationCode, setConfirmationCode] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    notes: "",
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
    setFormData((prev) => ({
      ...prev,
      [field === "message" ? "notes" : field]: value,
    }));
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
    if (!property) return;

    const nextErrors = validateContactFields({
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      message: formData.notes,
    });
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
          message: formData.notes.trim(),
          propertyId: property.id,
          propertyTitle: property.title,
          propertyLocation: property.location,
          propertyPrice: property.formattedPrice,
          ...(safePropertyImage ? { propertyImage: safePropertyImage } : {}),
          source: "property-inquiry-modal",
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
        setFormData({ name: "", email: "", phone: "", notes: "" });
        setTouched({ name: false, email: false, phone: false, message: false });
        toast.success("Inquiry Sent", {
          description: `Your inquiry for ${property.title} was emailed directly to our team.`,
        });
        if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
        closeTimerRef.current = setTimeout(() => {
          setSubmitted(false);
          onClose();
        }, 2000);
      } else {
        toast.error("Transmission Failed", {
          description: res?.error || "Failed to transmit inquiry.",
        });
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to submit inquiry. Please try again.";
      toast.error("Transmission Error", {
        description: message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!property) return null;

  const previewImage =
    property.image ||
    property.images?.[0] ||
    "/images/estates/canyon-ridge-estate.jpg";

  return (
    <Sheet open={!!property} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full! max-w-lg overflow-y-auto border-l border-border bg-popover p-6 text-popover-foreground sm:max-w-md"
      >
        <SheetHeader className="mb-5 border-b border-border p-0 pb-4">
          <SheetTitle className="text-base font-semibold text-foreground">
            Private Estate Inquiry
          </SheetTitle>
        </SheetHeader>

        {submitted ? (
          <div className="space-y-4">
            <FormProgressSteps
              steps={["Your Details", "Confirmed"]}
              currentStep={2}
              isCompleted={true}
            />
            <div className="flex flex-col items-center justify-center space-y-4 py-12 text-center">
              <div className="flex size-14 items-center justify-center rounded-full border border-success/30 bg-success/10 text-success">
                <CheckCircle2 className="size-8" />
              </div>
              <h3 className="text-xl font-medium text-foreground">
                Inquiry Sent
              </h3>
              {confirmationCode && (
                <span className="rounded-full border border-border bg-secondary px-2.5 py-0.5 font-mono text-xs font-medium text-foreground">
                  Ref: {confirmationCode}
                </span>
              )}
              <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
                Your inquiry for <strong>{property.title}</strong> has been sent
                to our admin inbox. We will reply to you via email.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <FormProgressSteps
              steps={["Your Details", "Confirmed"]}
              currentStep={1}
            />
            {/* Property Summary Card */}
            <div className="flex items-center gap-3.5 rounded-xl border border-border bg-secondary/40 p-3">
              <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-secondary">
                <Image
                  src={previewImage}
                  alt={property.title}
                  fill
                  sizes="64px"
                  unoptimized={
                    previewImage.startsWith("data:") ||
                    previewImage.startsWith("blob:")
                  }
                  className="object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="truncate text-sm font-medium text-foreground">
                  {property.title}
                </h4>
                <p className="truncate text-xs text-muted-foreground">
                  {property.location}
                </p>
                <p className="mt-1 text-xs font-medium text-foreground">
                  <span className="font-semibold text-accent">
                    {property.formattedPrice}
                  </span>{" "}
                  - {property.bhk} BHK ({property.homeAreaSqM} m²)
                </p>
              </div>
            </div>

            {/* Inquiry Form */}
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
                    value={formData.name}
                    onChange={(e) => handleFieldChange("name", e.target.value)}
                    onBlur={(e) => handleFieldBlur("name", e.target.value)}
                    placeholder="Lord / Lady / Dr. Harrison"
                    className={cn(
                      "w-full rounded-lg border bg-card py-2.5 pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none",
                      errors.name
                        ? "border-destructive focus:border-destructive"
                        : "border-border focus:border-foreground"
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
                    value={formData.email}
                    onChange={(e) => handleFieldChange("email", e.target.value)}
                    onBlur={(e) => handleFieldBlur("email", e.target.value)}
                    placeholder="harrison@estate-family.com"
                    className={cn(
                      "w-full rounded-lg border bg-card py-2.5 pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none",
                      errors.email
                        ? "border-destructive focus:border-destructive"
                        : "border-border focus:border-foreground"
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
                    value={formData.phone}
                    onChange={(e) => handleFieldChange("phone", e.target.value)}
                    onBlur={(e) => handleFieldBlur("phone", e.target.value)}
                    placeholder="+1 (555) 019-2834"
                    className={cn(
                      "w-full rounded-lg border bg-card py-2.5 pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none",
                      errors.phone
                        ? "border-destructive focus:border-destructive"
                        : "border-border focus:border-foreground"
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
                  Special Inquiries or Confidential Requirements
                </label>
                <div className="relative">
                  <MessageSquare className="absolute top-3 left-3 size-4 text-muted-foreground" />
                  <textarea
                    rows={3}
                    maxLength={2000}
                    aria-invalid={Boolean(errors.message)}
                    value={formData.notes}
                    onChange={(e) =>
                      handleFieldChange("message", e.target.value)
                    }
                    onBlur={(e) => handleFieldBlur("message", e.target.value)}
                    placeholder="Discuss helicopter transfer, spatial staging, or NDA requirements..."
                    className={cn(
                      "w-full rounded-lg border bg-card py-2.5 pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none",
                      errors.message
                        ? "border-destructive focus:border-destructive"
                        : "border-border focus:border-foreground"
                    )}
                  />
                </div>
                {errors.message && (
                  <p role="alert" className="mt-1 text-[11px] text-destructive">
                    {errors.message}
                  </p>
                )}
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full cursor-pointer"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <MotionSpin className="mr-2">
                        <Loader2 className="size-4" />
                      </MotionSpin>
                      <span>Transmitting...</span>
                    </>
                  ) : (
                    <span>Send Inquiry</span>
                  )}
                </Button>
              </div>
            </form>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

export default PropertyInquiryModal;
