"use client";

import { useEffect, useState } from "react";
import {
  User,
  Mail,
  Phone,
  MessageSquare,
  Loader2,
  CheckCircle2,
  Calendar,
  Clock,
} from "lucide-react";
import type { Property, ViewingMode } from "@/types";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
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

interface PropertyDetailInquiryFormProps {
  property: Property;
}

export function PropertyDetailInquiryForm({
  property,
}: PropertyDetailInquiryFormProps) {
  const [schedule, setSchedule] = useState<ViewingDateOption[]>([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState("");

  useEffect(() => {
    let mounted = true;
    Promise.resolve().then(() => {
      if (mounted) {
        setSchedule(getAvailableViewingSchedule(property.id));
      }
    });
    return () => {
      mounted = false;
    };
  }, [property.id]);

  const effectiveDate = selectedDate || schedule[0]?.isoDate || "";
  const activeDay =
    schedule.find((d) => d.isoDate === effectiveDate) || schedule[0];
  const firstAvailableSlot =
    activeDay?.slots.find((s) => s.available)?.label || "10:00 AM";
  const effectiveSlot = selectedSlot || firstAvailableSlot;
  const [viewingMode, setViewingMode] = useState<ViewingMode>("in-person");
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

  const handleDateChange = (isoDate: string) => {
    setSelectedDate(isoDate);
    const dayObj = schedule.find((d) => d.isoDate === isoDate);
    const validSlot = dayObj?.slots.find((s) => s.available)?.label;
    if (validSlot) setSelectedSlot(validSlot);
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
          propertyImage: property.image || property.images?.[0],
          preferredDate: effectiveDate,
          preferredTimeSlot: effectiveSlot,
          viewingMode,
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
        toast.success("Viewing Appointment Confirmed", {
          description: `Scheduled ${effectiveDate} at ${effectiveSlot} for ${property.title}.`,
        });
      } else {
        toast.error("Request Failed", {
          description: res?.error || "Failed to submit viewing request.",
        });
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to submit viewing request.";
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
          steps={["Select Slot", "Your Details", "Confirmed"]}
          currentStep={3}
          isCompleted={true}
        />
        <div className="flex flex-col items-center justify-center rounded-[4px] border border-success/25 bg-success/5 p-6 text-center">
          <CheckCircle2 className="mb-2 size-10 text-success" />
          <h4 className="font-heading text-sm font-semibold text-foreground">
            Viewing Confirmed
          </h4>
          {confirmationCode && (
            <span className="mt-1 rounded-[4px] border border-border bg-secondary px-2.5 py-0.5 font-mono text-[11px] font-medium text-foreground">
              Ref: {confirmationCode}
            </span>
          )}
          <p className="mt-2 text-xs text-muted-foreground">
            {viewingMode === "in-person" ? "In-person tour" : "Virtual tour"}{" "}
            for{" "}
            <strong className="font-medium text-foreground">
              {property.title}
            </strong>{" "}
            on{" "}
            <strong className="font-medium text-foreground">
              {effectiveDate} at {effectiveSlot}
            </strong>
            .
          </p>
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setFormData({ name: "", email: "", phone: "", message: "" });
            }}
            className="mt-4 cursor-pointer text-xs font-medium text-foreground underline-offset-4 hover:text-accent hover:underline"
          >
            Schedule another viewing
          </button>
        </div>
      </div>
    );
  }

  const formStep =
    formData.name.trim() && formData.email.includes("@")
      ? 2
      : effectiveDate
        ? 2
        : 1;

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3.5">
      <FormProgressSteps
        steps={["Select Slot", "Your Details", "Confirmed"]}
        currentStep={
          formData.name.trim() || formData.email.trim() ? 2 : formStep
        }
      />
      {/* Viewing Mode Selector */}
      <div>
        <span className="mb-1.5 block text-xs font-medium text-foreground">
          Viewing Type
        </span>
        <div className="grid grid-cols-2 gap-1.5 rounded-[4px] border border-border bg-secondary/40 p-1">
          {(
            [
              { value: "in-person", label: "In-Person Tour" },
              { value: "virtual", label: "Virtual Tour" },
            ] as const
          ).map((mode) => (
            <button
              key={mode.value}
              type="button"
              onClick={() => setViewingMode(mode.value)}
              className={cn(
                "cursor-pointer rounded-[3px] py-1.5 text-xs font-medium transition-colors",
                viewingMode === mode.value
                  ? "bg-card text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* Available Dates */}
      <div>
        <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-foreground">
          <Calendar className="size-3.5 text-muted-foreground" />
          Available Dates
        </span>
        <div className="grid grid-cols-4 gap-1.5">
          {schedule.slice(0, 4).map((day) => (
            <button
              key={day.isoDate}
              type="button"
              onClick={() => handleDateChange(day.isoDate)}
              className={cn(
                "cursor-pointer rounded-[4px] border px-1.5 py-1.5 text-center transition-colors",
                effectiveDate === day.isoDate
                  ? "border-accent bg-primary text-primary-foreground"
                  : "border-border bg-background text-foreground hover:bg-secondary/60"
              )}
            >
              <span className="block text-[10px] uppercase opacity-75">
                {day.dayLabel}
              </span>
              <span className="block text-[11px] font-medium">
                {day.dateLabel}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Available Time Slots */}
      {activeDay && (
        <div>
          <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-foreground">
            <Clock className="size-3.5 text-muted-foreground" />
            Available Time Slots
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
                    ? "cursor-not-allowed border-border/50 bg-secondary/40 text-muted-foreground/50 line-through"
                    : effectiveSlot === slot.label
                      ? "cursor-pointer border-accent bg-primary font-medium text-primary-foreground"
                      : "cursor-pointer border-border bg-background text-foreground hover:bg-secondary/60"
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
            <span>Confirming Slot...</span>
          </>
        ) : (
          <span>Book Viewing ({selectedSlot})</span>
        )}
      </Button>
    </form>
  );
}

export default PropertyDetailInquiryForm;
