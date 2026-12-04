"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  CheckCircle2,
  Mail,
  Phone,
  User,
  MessageSquare,
  Loader2,
  Calendar,
  Clock,
} from "lucide-react";
import type { Property } from "@/types";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  getAvailableViewingSchedule,
  type ViewingDateOption,
} from "@/lib/viewing-slots";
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

  const [schedule, setSchedule] = useState<ViewingDateOption[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedSlot, setSelectedSlot] = useState<string>("");

  useEffect(() => {
    let mounted = true;
    const id = property?.id || "default";
    Promise.resolve().then(() => {
      if (mounted) {
        setSchedule(getAvailableViewingSchedule(id));
      }
    });
    return () => {
      mounted = false;
    };
  }, [property?.id]);

  const effectiveDate = selectedDate || schedule[0]?.isoDate || "";
  const activeDay =
    schedule.find((d) => d.isoDate === effectiveDate) || schedule[0];
  const effectiveSlot =
    selectedSlot ||
    activeDay?.slots.find((s) => s.available)?.label ||
    "10:00 AM";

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

  const handleSubmit = async (e: React.FormEvent) => {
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

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          preferredDate: effectiveDate,
          preferredTimeSlot: effectiveSlot,
          viewingMode: "in-person",
          message: formData.notes.trim(),
          propertyId: property.id,
          propertyTitle: property.title,
          propertyLocation: property.location,
          propertyPrice: property.formattedPrice,
          propertyImage: property.image || property.images?.[0],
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
        toast.success("Viewing Appointment Confirmed", {
          description: `Scheduled ${effectiveDate} at ${effectiveSlot} for ${property.title}.`,
        });
        setTimeout(() => {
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
              steps={["Select Slot", "Your Details", "Confirmed"]}
              currentStep={3}
              isCompleted={true}
            />
            <div className="flex flex-col items-center justify-center space-y-4 py-12 text-center">
              <div className="flex size-14 items-center justify-center rounded-full border border-success/30 bg-success/10 text-success">
                <CheckCircle2 className="size-8" />
              </div>
              <h3 className="text-xl font-medium text-foreground">
                Viewing Confirmed
              </h3>
              {confirmationCode && (
                <span className="rounded-full border border-border bg-secondary px-2.5 py-0.5 font-mono text-xs font-medium text-foreground">
                  Ref: {confirmationCode}
                </span>
              )}
              <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
                Your appointment for {property.title} is confirmed on{" "}
                <strong>{effectiveDate}</strong> at{" "}
                <strong>{effectiveSlot}</strong>.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <FormProgressSteps
              steps={["Select Slot", "Your Details", "Confirmed"]}
              currentStep={
                formData.name.trim() || formData.email.trim() ? 2 : 1
              }
            />
            {/* Property Summary Card */}
            <div className="flex items-center gap-3.5 rounded-[2px] border border-border bg-secondary/40 p-3">
              <div className="relative size-16 shrink-0 overflow-hidden rounded-[2px] bg-secondary">
                <Image
                  src={property.image}
                  alt={property.title}
                  fill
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
                  {property.formattedPrice} • {property.bhk} BHK (
                  {property.homeAreaSqM} m²)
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
                      "w-full rounded-[4px] border bg-card py-2.5 pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none",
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
                      "w-full rounded-[4px] border bg-card py-2.5 pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none",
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
                      "w-full rounded-[4px] border bg-card py-2.5 pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none",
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
                <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <Calendar className="size-3.5 text-accent" />
                  Available Viewing Date
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {schedule.slice(0, 4).map((day) => (
                    <button
                      key={day.isoDate}
                      type="button"
                      onClick={() => {
                        setSelectedDate(day.isoDate);
                        const firstFree = day.slots.find((s) => s.available);
                        if (firstFree) setSelectedSlot(firstFree.label);
                      }}
                      className={cn(
                        "cursor-pointer rounded-[4px] border px-1.5 py-1.5 text-center transition-colors",
                        effectiveDate === day.isoDate
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-foreground hover:bg-secondary"
                      )}
                    >
                      <span className="block text-[10px] uppercase opacity-75">
                        {day.dayLabel}
                      </span>
                      <span className="block text-[11px] font-semibold">
                        {day.dateLabel}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {activeDay && (
                <div>
                  <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-foreground">
                    <Clock className="size-3.5 text-accent" />
                    Available Time Slot
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {activeDay.slots.map((slot) => (
                      <button
                        key={slot.id}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => setSelectedSlot(slot.label)}
                        className={cn(
                          "rounded-[4px] border px-2 py-1.5 text-xs font-medium transition-colors",
                          !slot.available
                            ? "cursor-not-allowed border-border/60 bg-secondary/40 text-muted-foreground/60 line-through"
                            : effectiveSlot === slot.label
                              ? "cursor-pointer border-primary bg-primary font-semibold text-primary-foreground"
                              : "cursor-pointer border-border bg-card text-foreground hover:bg-secondary"
                        )}
                      >
                        {slot.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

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
                      "w-full rounded-[4px] border bg-card py-2.5 pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none",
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
                      <Loader2 className="mr-2 size-4 animate-spin" />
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
