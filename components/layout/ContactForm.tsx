"use client";

import { useRef, useState } from "react";
import Turnstile, { turnstileEnabled } from "@/components/ui/Turnstile";

const COUNTRIES = [
  { id: "lebanon", label: "Lebanon", flag: "🇱🇧" },
  { id: "ksa", label: "Saudi Arabia", flag: "🇸🇦" },
];

const PROJECT_TYPES = [
  { id: "commercial", label: "Commercial" },
  { id: "private", label: "Private" },
  { id: "organizational", label: "Organizational" },
];

const SERVICES = [
  { id: "design", label: "Design" },
  { id: "pm", label: "PM & Consultancy" },
  { id: "supervision", label: "Supervision" },
  { id: "execution", label: "Execution & Contracting" },
];

interface FormState {
  name: string;
  email: string;
  phone: string;
  country: string;
  projectType: string;
  services: string[];
}

type Field = "name" | "email" | "phone" | "country" | "projectType" | "services" | "verification";
type SubmitStatus = "idle" | "loading" | "success" | "error";

const EMPTY: FormState = { name: "", email: "", phone: "", country: "", projectType: "", services: [] };

// Words used in "Still needed: …" and the element each one focuses.
const FIELD_INFO: Record<Field, { words: string; focus: string }> = {
  name: { words: "your name", focus: "contact-name" },
  email: { words: "a valid email", focus: "contact-email" },
  phone: { words: "a phone number", focus: "contact-phone" },
  country: { words: "a country", focus: "group-country" },
  projectType: { words: "a project type", focus: "group-project-type" },
  services: { words: "a service", focus: "group-services" },
  verification: { words: "the verification check", focus: "contact-verification" },
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function missingFields(form: FormState, token: string): Field[] {
  const out: Field[] = [];
  if (form.name.trim().length < 2) out.push("name");
  if (!EMAIL_RE.test(form.email.trim())) out.push("email");
  if (form.phone.replace(/\D/g, "").length < 7) out.push("phone");
  if (!form.country) out.push("country");
  if (!form.projectType) out.push("projectType");
  if (form.services.length === 0) out.push("services");
  if (turnstileEnabled && !token) out.push("verification");
  return out;
}

function listWords(fields: Field[]): string {
  const words = fields.map((f) => FIELD_INFO[f].words);
  return words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words.at(-1)}` : words[0];
}

const labelClass = "text-[11px] tracking-[0.3em] uppercase font-heading text-light-grey/70 block";
const pillBase =
  "inline-flex items-center min-h-[44px] px-4 py-2 rounded-full border text-xs font-heading font-medium tracking-wide transition-all duration-300 cursor-pointer select-none whitespace-nowrap";
const pillInactive = "border-light-grey/30 text-light-grey/75 hover:border-sage/50 hover:text-light-grey";
const pillActive = "bg-sage border-sage text-deep-green font-semibold";

export default function ContactForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [submitStatus, setSubmitStatus] = useState<SubmitStatus>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [formTouched, setFormTouched] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

  const missing = missingFields(form, turnstileToken);
  const incomplete = missing.length > 0;
  // Highlight missing fields only after the visitor has tried to send.
  const flag = (f: Field) => attempted && missing.includes(f);

  const shake = () => setShakeKey((k) => k + 1);

  const update = (patch: Partial<FormState>) => {
    setForm((p) => ({ ...p, ...patch }));
    if (submitStatus === "error" || submitStatus === "success") setSubmitStatus("idle");
  };

  const toggleService = (id: string) =>
    update({ services: form.services.includes(id) ? form.services.filter((s) => s !== id) : [...form.services, id] });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitStatus === "loading") return;

    if (incomplete) {
      setAttempted(true);
      setFormTouched(true);
      setErrorMessage("");
      setSubmitStatus("idle");
      shake();
      document.getElementById(FIELD_INFO[missing[0]].focus)?.focus();
      return;
    }

    setSubmitStatus("loading");
    setErrorMessage("");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, website: honeypot, turnstileToken }),
      });
      const json = await res.json().catch(() => ({}));
      // A verification token is single-use: get a fresh one for any retry.
      setTurnstileToken("");
      setTurnstileReset((n) => n + 1);

      if (!res.ok) {
        setErrorMessage(json.error ?? "Something went wrong. Please try again.");
        setSubmitStatus("error");
        shake();
        return;
      }

      setSubmitStatus("success");
      setAttempted(false);
      setForm(EMPTY);
    } catch {
      setErrorMessage("Network error. Please check your connection and try again.");
      setSubmitStatus("error");
      shake();
    }
  };

  const inputClass = (f: Field) =>
    `w-full bg-transparent border-b py-3 min-h-[44px] text-sm text-light-grey placeholder-light-grey/45 font-body outline-none transition-colors duration-300 focus:border-sage ${
      flag(f) ? "border-red-400/80" : "border-light-grey/15"
    }`;

  const groupClass = (f: Field) =>
    `flex flex-wrap gap-2 rounded-2xl outline-offset-4 transition-[outline-color] duration-300 ${
      flag(f) ? "outline outline-1 outline-red-400/70" : "outline-transparent"
    }`;

  const statusText =
    submitStatus === "success"
      ? "Enquiry sent — check your email for a confirmation."
      : submitStatus === "error"
        ? errorMessage
        : formTouched && incomplete
          ? `Still needed: ${listWords(missing)}.`
          : "";

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      onFocusCapture={() => setFormTouched(true)}
      noValidate
      className="relative flex flex-col gap-6"
    >
      {/* Honeypot: hidden from people and screen readers; bots fill it in */}
      <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
        <label>
          Website
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </label>
      </div>

      {/* Name / Email / Phone */}
      <div className="reveal-row grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-6">
        <div>
          <label htmlFor="contact-name" className={`${labelClass} mb-2`}>
            Full Name
          </label>
          <input
            type="text"
            placeholder="Your name"
            autoComplete="name"
            id="contact-name"
            aria-invalid={flag("name")}
            className={inputClass("name")}
            value={form.name}
            onChange={(e) => update({ name: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor="contact-email" className={`${labelClass} mb-2`}>
            Email Address
          </label>
          <input
            type="email"
            inputMode="email"
            placeholder="your@email.com"
            autoComplete="email"
            id="contact-email"
            aria-invalid={flag("email")}
            className={inputClass("email")}
            value={form.email}
            onChange={(e) => update({ email: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor="contact-phone" className={`${labelClass} mb-2`}>
            Phone Number
          </label>
          <input
            type="tel"
            placeholder="+961 / +966"
            autoComplete="tel"
            id="contact-phone"
            aria-invalid={flag("phone")}
            className={inputClass("phone")}
            value={form.phone}
            onChange={(e) => update({ phone: e.target.value })}
          />
        </div>
      </div>

      {/* Country + Project Type */}
      <div className="reveal-row grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
        <div>
          <p id="label-country" className={`${labelClass} mb-3`}>
            Country
          </p>
          <div id="group-country" tabIndex={-1} role="group" aria-labelledby="label-country" className={groupClass("country")}>
            {COUNTRIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => update({ country: c.id })}
                aria-pressed={form.country === c.id}
                className={`${pillBase} ${form.country === c.id ? pillActive : pillInactive}`}
              >
                <span aria-hidden="true" className="mr-1">
                  {c.flag}
                </span>
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p id="label-project-type" className={`${labelClass} mb-3`}>
            Type of Project
          </p>
          <div
            id="group-project-type"
            tabIndex={-1}
            role="group"
            aria-labelledby="label-project-type"
            className={groupClass("projectType")}
          >
            {PROJECT_TYPES.map((type) => (
              <button
                key={type.id}
                type="button"
                onClick={() => update({ projectType: type.id })}
                aria-pressed={form.projectType === type.id}
                className={`${pillBase} ${form.projectType === type.id ? pillActive : pillInactive}`}
              >
                {type.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Services */}
      <div className="reveal-row">
        <p id="label-services" className={`${labelClass} mb-3`}>
          Services Required{" "}
          <span className="text-light-grey/60 normal-case tracking-normal font-body">— select all that apply</span>
        </p>
        <div id="group-services" tabIndex={-1} role="group" aria-labelledby="label-services" className={groupClass("services")}>
          {SERVICES.map((service) => {
            const active = form.services.includes(service.id);
            return (
              <button
                key={service.id}
                type="button"
                onClick={() => toggleService(service.id)}
                aria-pressed={active}
                className={`${pillBase} ${active ? pillActive : pillInactive}`}
              >
                {active && (
                  <span aria-hidden="true" className="mr-1 text-[11px] font-bold">
                    ✓
                  </span>
                )}
                {service.label}
              </button>
            );
          })}
        </div>
      </div>

      <div id="contact-verification" tabIndex={-1} className="outline-none">
        <Turnstile active={formTouched} resetKey={turnstileReset} onToken={setTurnstileToken} />
      </div>

      {/* Submit */}
      <div className="reveal-row flex flex-col-reverse items-stretch gap-3 pt-1 sm:flex-row sm:items-center sm:justify-end sm:gap-4">
        <p
          role="status"
          aria-live="polite"
          className={`text-sm font-body tracking-wide sm:text-right ${
            submitStatus === "success" ? "text-sage" : submitStatus === "error" ? "text-red-300" : "text-light-grey/70"
          }`}
        >
          {statusText}
        </p>
        <button
          key={shakeKey}
          type="submit"
          aria-disabled={incomplete || submitStatus === "loading"}
          className={`group inline-flex shrink-0 items-center justify-center gap-2.5 px-8 py-3.5 min-h-[44px] font-heading font-semibold text-xs tracking-[0.2em] uppercase rounded-full border transition-all duration-300 whitespace-nowrap ${
            shakeKey > 0 ? "eb-shake" : ""
          } ${
            submitStatus === "success"
              ? "bg-sage border-sage text-deep-green"
              : incomplete
                ? "bg-sage/45 border-sage/45 text-deep-green/80 cursor-not-allowed"
                : "bg-sage border-sage text-deep-green hover:bg-light-grey hover:border-light-grey"
          }`}
        >
          {submitStatus === "loading" ? (
            <>
              <svg className="eb-spin" width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
                <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              Sending
            </>
          ) : submitStatus === "success" ? (
            <>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  className="eb-check-draw"
                  d="M3 8.5l3.2 3L13 4.5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={1}
                />
              </svg>
              Sent
            </>
          ) : (
            <>
              Send Enquiry
              <svg
                width="14"
                height="14"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className="transition-transform duration-300 group-hover:translate-x-1"
              >
                <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
