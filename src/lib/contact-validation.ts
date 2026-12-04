export interface ContactFormValues {
  name: string;
  email: string;
  phone?: string;
  message?: string;
}

export interface ContactFieldErrors {
  name?: string;
  email?: string;
  phone?: string;
  message?: string;
}

export interface ValidateContactOptions {
  requireMessage?: boolean;
  minMessageLength?: number;
  maxMessageLength?: number;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_ALLOWED_CHARS = /^[+\d\s().-]+$/;

export function validateContactField(
  field: keyof ContactFormValues,
  value: string,
  options: ValidateContactOptions = {}
): string | undefined {
  const {
    requireMessage = false,
    minMessageLength = 10,
    maxMessageLength = 2000,
  } = options;

  const trimmed = value.trim();

  if (field === "name") {
    if (!trimmed) return "Please enter your full name.";
    if (trimmed.length < 2) return "Full name must be at least 2 characters.";
    if (trimmed.length > 120)
      return "Full name must be 120 characters or fewer.";
    if (!/[A-Za-zÀ-ÖØ-öø-ÿ]/.test(trimmed)) {
      return "Full name must include letters.";
    }
    return undefined;
  }

  if (field === "email") {
    if (!trimmed) return "Please enter your email address.";
    if (trimmed.length > 254 || !EMAIL_PATTERN.test(trimmed)) {
      return "Please enter a valid email address (e.g. name@example.com).";
    }
    return undefined;
  }

  if (field === "phone") {
    if (!trimmed) return undefined;
    if (!PHONE_ALLOWED_CHARS.test(trimmed)) {
      return "Phone number can only include digits, spaces, +, -, and parentheses.";
    }
    const digits = trimmed.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) {
      return "Please enter a valid phone number (7 to 15 digits).";
    }
    return undefined;
  }

  if (field === "message") {
    if (requireMessage && !trimmed) {
      return "Please enter a brief message about how we can help.";
    }
    if (trimmed && requireMessage && trimmed.length < minMessageLength) {
      return `Message must be at least ${minMessageLength} characters.`;
    }
    if (trimmed.length > maxMessageLength) {
      return `Message must be ${maxMessageLength.toLocaleString()} characters or fewer.`;
    }
    return undefined;
  }

  return undefined;
}

export function validateContactFields(
  values: ContactFormValues,
  options: ValidateContactOptions = {}
): ContactFieldErrors {
  const errors: ContactFieldErrors = {};

  const nameError = validateContactField("name", values.name || "", options);
  if (nameError) errors.name = nameError;

  const emailError = validateContactField("email", values.email || "", options);
  if (emailError) errors.email = emailError;

  const phoneError = validateContactField("phone", values.phone || "", options);
  if (phoneError) errors.phone = phoneError;

  const messageError = validateContactField(
    "message",
    values.message || "",
    options
  );
  if (messageError) errors.message = messageError;

  return errors;
}
