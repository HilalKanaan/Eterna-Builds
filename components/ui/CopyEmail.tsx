"use client";

import { useEffect, useState } from "react";

/** The address as a mail link, plus a button that copies it and says "Copied". */
export default function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  };

  return (
    <span className="inline-flex items-center gap-1">
      <a
        href={`mailto:${email}`}
        className="inline-block py-2.5 text-light-grey/75 hover:text-light-grey text-sm transition-colors duration-300"
      >
        {email}
      </a>
      <button
        type="button"
        onClick={copy}
        className="relative inline-flex items-center justify-center min-w-[44px] min-h-[44px] px-2 text-light-grey/60 hover:text-sage transition-colors duration-300"
        aria-label={copied ? "Email address copied" : "Copy email address"}
      >
        {copied ? (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path className="eb-check-draw" d="M3 8.5l3.2 3L13 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
          </svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
            <path d="M10.5 3.5v-.5a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 3v5A1.5 1.5 0 0 0 4 9.5h.5" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        )}
        <span
          role="status"
          className={`pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 rounded-full bg-sage px-2.5 py-1 text-[11px] font-semibold text-deep-green transition-all duration-200 ${
            copied ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1"
          }`}
        >
          {copied ? "Copied" : ""}
        </span>
      </button>
    </span>
  );
}
