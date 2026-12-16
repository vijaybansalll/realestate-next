"use client";

import * as React from "react";
import { useState } from "react";
import {
  MailIcon,
  PhoneIcon,
  MapPinIcon,
  CheckCircle2,
  Loader2,
  Send,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { siteConfig } from "@/config/site";
import {
  SectionBadge,
  SectionHeading,
  SectionDescription,
} from "@/components/common";
import { FormProgressSteps } from "@/components/common/form-progress-steps";
import {
  MotionReveal,
  MotionStagger,
  MotionStaggerItem,
} from "@/components/motion/reveal";
import {
  type ContactFieldErrors,
  type ContactFormValues,
  validateContactField,
  validateContactFields,
} from "@/lib/contact-validation";

export interface ContactInfoItem {
  icon: React.ReactNode;
  label: string;
  value: string;
  href?: string;
}

const defaultContactInfo: ContactInfoItem[] = [
  {
    icon: <MailIcon className="size-4 text-muted-foreground" />,
    label: "Email",
    value: siteConfig.contact.email,
    href: `mailto:${siteConfig.contact.email}`,
  },
  {
    icon: <PhoneIcon className="size-4 text-muted-foreground" />,
    label: "Phone",
    value: siteConfig.contact.phone,
    href: `tel:${siteConfig.contact.phone.replace(/[^+\d]/g, "")}`,
  },
  {
    icon: <MapPinIcon className="size-4 text-muted-foreground" />,
    label: "Office",
    value: siteConfig.contact.address,
  },
];

export interface ContactSectionProps {
  className?: string;
  title?: string;
  description?: string;
  responseNotice?: string;
  contactItems?: ContactInfoItem[];
}

export function ContactSection({
  className,
  title = "Contact With Us",
  description = "If you have any questions regarding our Services or need help, please fill out the form here.",
  responseNotice = siteConfig.contact.responseNotice,
  contactItems = defaultContactInfo,
}: ContactSectionProps = {}) {
  return (
    <div
      className={cn(
        "relative mx-auto grid w-full border-y border-border/70 bg-background md:grid-cols-[1fr_1fr]",
        className
      )}
    >
      <MotionReveal className="col-span-1 flex flex-col justify-between space-y-6 py-8 md:pr-10 lg:py-12 lg:pr-16">
        <div className="space-y-4">
          <SectionBadge variant="pill">Direct Concierge</SectionBadge>
          <SectionHeading size="default">{title}</SectionHeading>
          <SectionDescription size="default" className="max-w-md">
            {description}
          </SectionDescription>
          <SectionDescription size="sm" className="max-w-md opacity-80">
            {responseNotice}
          </SectionDescription>
        </div>

        <MotionStagger stagger={0.07} className="grid gap-3 pt-2">
          {contactItems?.map((info) => (
            <MotionStaggerItem key={info.label} y={10} scale={1}>
              <ContactInfo {...info} />
            </MotionStaggerItem>
          ))}
        </MotionStagger>
      </MotionReveal>

      <MotionReveal
        delay={0.1}
        className="col-span-1 flex items-center border-t border-border/70 py-8 md:border-t-0 md:border-l md:pl-10 lg:py-12 lg:pl-16"
      >
        <ContactForm />
      </MotionReveal>
    </div>
  );
}

function ContactForm() {
  const [formData, setFormData] = useState({
    fullName: "",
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [confirmationRef, setConfirmationRef] = useState<string | null>(null);

  const validationOptions = {
    requireMessage: true,
    minMessageLength: 10,
    maxMessageLength: 2000,
  };

  const handleFieldChange = (field: keyof ContactFormValues, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field === "name" ? "fullName" : field]: value,
    }));
    if (touched[field] || errors[field]) {
      const nextErr = validateContactField(field, value, validationOptions);
      setErrors((prev) => ({ ...prev, [field]: nextErr }));
    }
  };

  const handleFieldBlur = (field: keyof ContactFormValues, value: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const nextErr = validateContactField(field, value, validationOptions);
    setErrors((prev) => ({ ...prev, [field]: nextErr }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const nextErrors = validateContactFields(
      {
        name: formData.fullName,
        email: formData.email,
        phone: formData.phone,
        message: formData.message,
      },
      validationOptions
    );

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
        toast.error("Please check the highlighted fields", {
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
          name: formData.fullName.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          message: formData.message.trim(),
          source: "contact-page",
        }),
      });

      const res = await response.json();

      if (response.ok && res.success) {
        setConfirmationRef(res.confirmationCode || "VL-RECEIVED");
        setIsSubmitted(true);
        toast.success("Inquiry Submitted Successfully!", {
          description:
            "Our advisory team has received your message and will respond within 1 business day.",
        });
      } else {
        toast.error("Submission Failed", {
          description: res?.error || "Failed to transmit inquiry.",
        });
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to send message. Please try again.";
      toast.error("Submission Error", {
        description: message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="w-full space-y-4 py-4">
        <FormProgressSteps
          steps={["Your Details", "Your Message", "Confirmed"]}
          currentStep={3}
          isCompleted={true}
        />
        <div className="flex w-full flex-col items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-6 text-center">
          <div className="mb-3 flex size-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="size-7" />
          </div>
          <h3 className="font-heading text-xl font-medium text-neutral-900 dark:text-neutral-100">
            Thank You, {formData.fullName.split(" ")[0]}
          </h3>
          {confirmationRef && (
            <span className="mt-1.5 rounded-full border border-amber-500/30 bg-amber-500/15 px-3 py-0.5 font-mono text-xs font-semibold text-amber-700 dark:text-amber-300">
              Ref: {confirmationRef}
            </span>
          )}
          <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
            Your inquiry has been routed to our concierge team. We will be in
            touch shortly at{" "}
            <span className="font-medium text-neutral-900 dark:text-neutral-200">
              {formData.email}
            </span>
            .
          </p>
          <Button
            type="button"
            variant="outline"
            className="mt-6 cursor-pointer rounded-full text-xs"
            onClick={() => {
              setIsSubmitted(false);
              setConfirmationRef(null);
              setErrors({});
              setTouched({
                name: false,
                email: false,
                phone: false,
                message: false,
              });
              setFormData({ fullName: "", email: "", phone: "", message: "" });
            }}
          >
            Send Another Message
          </Button>
        </div>
      </div>
    );
  }

  const contactStep =
    !validateContactField("name", formData.fullName, validationOptions) &&
    !validateContactField("email", formData.email, validationOptions)
      ? 2
      : 1;

  return (
    <form className="w-full space-y-4" noValidate onSubmit={handleSubmit}>
      <FormProgressSteps
        steps={["Your Details", "Your Message", "Confirmed"]}
        currentStep={contactStep}
      />
      <FieldGroup>
        <Field data-invalid={Boolean(errors.name) || undefined}>
          <FieldLabel htmlFor="full-name">
            Full name <span className="text-accent">*</span>
          </FieldLabel>
          <Input
            autoComplete="name"
            id="full-name"
            placeholder="John Doe"
            required
            maxLength={120}
            aria-invalid={Boolean(errors.name)}
            value={formData.fullName}
            onChange={(e) => handleFieldChange("name", e.target.value)}
            onBlur={(e) => handleFieldBlur("name", e.target.value)}
          />
          <FieldError className="text-xs">{errors.name}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.email) || undefined}>
          <FieldLabel htmlFor="email">
            Email <span className="text-accent">*</span>
          </FieldLabel>
          <Input
            autoComplete="email"
            id="email"
            placeholder="johndoe@example.com"
            type="email"
            required
            maxLength={254}
            aria-invalid={Boolean(errors.email)}
            value={formData.email}
            onChange={(e) => handleFieldChange("email", e.target.value)}
            onBlur={(e) => handleFieldBlur("email", e.target.value)}
          />
          <FieldError className="text-xs">{errors.email}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.phone) || undefined}>
          <div className="flex items-center justify-between">
            <FieldLabel htmlFor="phone">Phone</FieldLabel>
            <span className="text-[11px] text-muted-foreground">Optional</span>
          </div>
          <Input
            autoComplete="tel"
            id="phone"
            placeholder="+1 (555) 123-4567"
            type="tel"
            maxLength={40}
            aria-invalid={Boolean(errors.phone)}
            value={formData.phone}
            onChange={(e) => handleFieldChange("phone", e.target.value)}
            onBlur={(e) => handleFieldBlur("phone", e.target.value)}
          />
          <FieldError className="text-xs">{errors.phone}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.message) || undefined}>
          <div className="flex items-center justify-between">
            <FieldLabel htmlFor="message">
              Message <span className="text-accent">*</span>
            </FieldLabel>
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {formData.message.trim().length} / 2,000
            </span>
          </div>
          <Textarea
            autoComplete="off"
            id="message"
            placeholder="Tell us about the property or service you are interested in..."
            rows={3}
            required
            maxLength={2000}
            aria-invalid={Boolean(errors.message)}
            value={formData.message}
            onChange={(e) => handleFieldChange("message", e.target.value)}
            onBlur={(e) => handleFieldBlur("message", e.target.value)}
          />
          <FieldError className="text-xs">{errors.message}</FieldError>
        </Field>
      </FieldGroup>
      <Button
        className="mt-6 min-h-11 w-full cursor-pointer rounded-[4px] font-medium"
        variant="primary"
        type="submit"
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" />
            <span>Sending...</span>
          </>
        ) : (
          <>
            <span>Submit Inquiry</span>
            <Send className="ml-1.5 size-4" />
          </>
        )}
      </Button>
    </form>
  );
}

type ContactInfoProps = React.ComponentProps<"div"> & ContactInfoItem;

function ContactInfo({
  icon,
  label,
  value,
  href,
  className,
  ...props
}: ContactInfoProps) {
  const content = (
    <div
      className={cn(
        "group flex items-center gap-3.5 border-b border-border/70 py-3 transition-colors last:border-b-0",
        className
      )}
      {...props}
    >
      <div className="flex size-8 shrink-0 items-center justify-center">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-medium text-foreground transition-colors group-hover:text-accent">
          {value}
        </p>
      </div>
      {href && (
        <ArrowRight className="mr-1 size-4 text-neutral-400 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:text-amber-500 group-hover:opacity-100" />
      )}
    </div>
  );

  if (href) {
    return (
      <a
        href={href}
        className="block rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
      >
        {content}
      </a>
    );
  }

  return content;
}

export default ContactSection;
