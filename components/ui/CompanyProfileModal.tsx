"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap, useGSAP } from "@/lib/gsap";
import { BRAND } from "@/lib/constants";

interface CompanyProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CompanyProfileModal({ isOpen, onClose }: CompanyProfileModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  // The 4 MB PDF is fetched only once someone opens the profile, then kept so
  // reopening is instant.
  const [hasOpened, setHasOpened] = useState(false);
  if (isOpen && !hasOpened) setHasOpened(true);

  useGSAP(() => {
    tlRef.current = gsap.timeline({ paused: true })
      .fromTo(
        overlayRef.current,
        { clipPath: "inset(0% 0% 100% 0%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: 0.6, ease: "power4.inOut" }
      );
  }, { scope: overlayRef });

  useEffect(() => {
    if (isOpen) {
      tlRef.current?.play();
    } else {
      tlRef.current?.reverse();
    }
  }, [isOpen]);

  // While open: Escape closes, Tab stays inside the dialog, and focus goes
  // to the close button; on close, focus returns to what opened it.
  useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab" || !overlayRef.current) return;
      const focusable = overlayRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])'
      );
      const visible = [...focusable].filter((el) => el.offsetParent !== null);
      if (visible.length === 0) return;
      const first = visible[0];
      const last = visible[visible.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
  }, [isOpen, onClose]);

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[9996] flex flex-col bg-deep-green"
      inert={!isOpen}
      role="dialog"
      aria-modal="true"
      aria-labelledby="company-profile-title"
      style={{
        clipPath: "inset(0% 0% 100% 0%)",
        pointerEvents: isOpen ? "auto" : "none",
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-6 md:px-12 py-5 border-b border-stone-white/10 flex-shrink-0">
        <div>
          <span className="text-xs tracking-[0.35em] uppercase text-sage font-heading">
            Eterna Builds
          </span>
          <h2 id="company-profile-title" className="font-heading font-bold text-light-grey text-xl md:text-2xl tracking-[0.1em] uppercase mt-0.5">
            Company Profile
          </h2>
        </div>

        <div className="flex items-center gap-4">
          {/* Download button */}
          <a
            href="/eterna-builds-company-profile-2026.pdf"
            download
            className="inline-flex items-center gap-2 bg-sage hover:bg-stone-white text-deep-green font-heading font-semibold text-sm tracking-wider uppercase rounded-full px-5 py-2.5 transition-colors duration-300"
            data-hover
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="shrink-0">
              <path d="M8 2v8m0 0L5 7m3 3l3-3M3 13h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Download
          </a>

          {/* Close button */}
          <button
            ref={closeRef}
            onClick={onClose}
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] text-light-grey/70 hover:text-light-grey transition-colors duration-200 p-2.5"
            data-hover
            aria-label="Close company profile"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-hidden flex flex-col items-center justify-center">
        {/* Desktop: PDF iframe */}
        {hasOpened && (
          <iframe
            src="/eterna-builds-company-profile-2026.pdf"
            className="hidden md:block w-full h-full"
            title={`${BRAND.name} Company Profile`}
          />
        )}

        {/* Mobile: download CTA */}
        <div className="flex md:hidden flex-col items-center justify-center gap-8 px-8 text-center h-full">
          <Image
            src="/images/Logo copy.png"
            alt={BRAND.name}
            width={200}
            height={172}
            className="w-28 h-auto opacity-80"
            style={{ filter: "brightness(0) invert(1)" }}
          />
          <div>
            <p className="font-heading font-bold text-light-grey text-2xl tracking-wide mb-2">
              Company Profile
            </p>
            <p className="text-light-grey/50 text-sm leading-relaxed max-w-xs">
              Download our full company profile to explore our services, portfolio, and team.
            </p>
          </div>
          <a
            href="/eterna-builds-company-profile-2026.pdf"
            download
            className="inline-flex items-center gap-3 bg-sage hover:bg-stone-white text-deep-green font-heading font-semibold text-base tracking-wider uppercase rounded-full px-8 py-4 transition-colors duration-300"
          >
            <svg width="18" height="18" viewBox="0 0 16 16" fill="none" className="shrink-0">
              <path d="M8 2v8m0 0L5 7m3 3l3-3M3 13h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Download PDF
          </a>
        </div>
      </div>
    </div>
  );
}
