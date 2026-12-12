// Shared rules for the contact form: what the API accepts and how it is cleaned.

export const COUNTRY_LABELS: Record<string, string> = {
  lebanon: "Lebanon",
  ksa: "Saudi Arabia",
};

export const PROJECT_TYPE_LABELS: Record<string, string> = {
  commercial: "Commercial Project",
  private: "Private Project",
  organizational: "Organizational Project",
};

export const SERVICE_LABELS: Record<string, string> = {
  design: "Design",
  pm: "Project Management & Consultancy",
  supervision: "Supervision",
  execution: "Execution & Contracting",
};

export interface ContactPayload {
  name: string;
  email: string;
  phone: string;
  country: string;
  projectType: string;
  services: string[];
}

const LIMITS = { name: 80, email: 254, phone: 30 };

// Names never contain links or markup; rejecting them stops the form from
// being used to carry spam into the confirmation email.
const LINK_LIKE = /(https?:|www\.|:\/\/|[<>]|\.(com|net|org|ru|xyz|top|io|info|biz)\b)/i;

/**
 * Validates an untrusted request body. Returns the cleaned payload, or an
 * error message safe to show to the visitor.
 */
export function parseContact(body: unknown): { data: ContactPayload } | { error: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Invalid request body." };
  }
  const b = body as Record<string, unknown>;

  const name = typeof b.name === "string" ? b.name.trim().replace(/\s+/g, " ") : "";
  if (name.length < 2 || name.length > LIMITS.name || LINK_LIKE.test(name)) {
    return { error: "Please enter your name." };
  }

  const email = typeof b.email === "string" ? b.email.trim() : "";
  if (
    email.length > LIMITS.email ||
    !/^[^\s@<>()"',;:\\]+@[^\s@<>()"',;:\\]+\.[a-z]{2,}$/i.test(email)
  ) {
    return { error: "A valid email address is required." };
  }

  const phone = typeof b.phone === "string" ? b.phone.trim() : "";
  const phoneDigits = phone.replace(/\D/g, "");
  if (
    phone.length > LIMITS.phone ||
    !/^[+\d\s().-]+$/.test(phone) ||
    phoneDigits.length < 7 ||
    phoneDigits.length > 15
  ) {
    return { error: "A valid phone number is required." };
  }

  const country = typeof b.country === "string" ? b.country : "";
  if (!COUNTRY_LABELS[country]) return { error: "Please select a country." };

  const projectType = typeof b.projectType === "string" ? b.projectType : "";
  if (!PROJECT_TYPE_LABELS[projectType]) return { error: "Please select a project type." };

  const rawServices = Array.isArray(b.services) ? b.services : [];
  const services = [...new Set(rawServices)].filter(
    (s): s is string => typeof s === "string" && s in SERVICE_LABELS
  );
  if (services.length === 0 || rawServices.length > Object.keys(SERVICE_LABELS).length) {
    return { error: "Please select at least one service." };
  }

  return { data: { name, email, phone, country, projectType, services } };
}

/** Escapes text for use inside HTML element content and attribute values. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Puts a phone number in international form, digits only, using the selected
 * country's code when the visitor typed a local number.
 */
export function normalizePhone(raw: string, country: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("961") || digits.startsWith("966")) return digits;
  const code = country === "ksa" ? "966" : "961";
  if (digits.startsWith("0")) digits = digits.slice(1);
  return code + digits;
}
