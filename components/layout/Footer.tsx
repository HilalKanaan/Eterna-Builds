import Image from "next/image";
import { Facebook, Instagram, Linkedin } from "lucide-react";
import { BRAND } from "@/lib/constants";
import Marquee from "@/components/ui/Marquee";
import RevealRows from "@/components/ui/RevealRows";
import CopyEmail from "@/components/ui/CopyEmail";
import ContactForm from "@/components/layout/ContactForm";

// Rendered on the server: only the marquee, the reveal and the form ship JavaScript.

const SOCIALS = [
  { href: BRAND.contact.facebook, label: "Facebook", Icon: Facebook },
  { href: BRAND.contact.instagram, label: "Instagram", Icon: Instagram },
  { href: BRAND.contact.linkedin, label: "LinkedIn", Icon: Linkedin },
];

const PHONES = [BRAND.contact.lebanon, BRAND.contact.saudi];

const eyebrow = "text-[11px] tracking-[0.3em] uppercase text-sage font-heading";

export default function Footer() {
  return (
    <footer className="relative bg-deep-green text-light-grey overflow-hidden" id="contact">
      {/* Moving marquee watermark */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none flex flex-col justify-center gap-4 opacity-[0.035]"
      >
        <Marquee text="Eterna Builds" speed={25} className="font-heading text-6xl md:text-8xl font-bold" />
        <Marquee text="Eterna Builds" speed={30} reverse className="font-heading text-6xl md:text-8xl font-bold" />
        <Marquee text="Eterna Builds" speed={22} className="font-heading text-6xl md:text-8xl font-bold" />
      </div>

      <RevealRows className="relative z-10 max-w-7xl mx-auto px-6 md:px-12 pt-16 pb-8 md:pt-20 md:pb-10">
        {/* Header */}
        <div className="reveal-row flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-10">
          <div>
            <span className={`${eyebrow} block mb-2`}>Contact Us</span>
            <h2
              className="font-heading font-bold text-light-grey leading-tight"
              style={{ fontSize: "clamp(1.6rem, 3.5vw, 2.8rem)" }}
            >
              Start Your <span className="italic text-sage">Project</span>
            </h2>
          </div>
          <p className="text-light-grey/70 text-sm max-w-xs text-right hidden sm:block">
            Share your vision — we&apos;ll get back to you shortly.
          </p>
        </div>

        {/* Phone numbers and email */}
        <div className="reveal-row flex flex-wrap gap-x-10 gap-y-3 mb-10">
          {PHONES.map((p) => (
            <div key={p.label}>
              <p className={eyebrow}>{p.label}</p>
              <a
                href={`tel:${p.phone.replace(/\s/g, "")}`}
                className="inline-block py-2.5 text-light-grey/75 hover:text-light-grey text-sm transition-colors duration-300"
              >
                {p.phone}
              </a>
            </div>
          ))}
          <div>
            <p className={eyebrow}>Email</p>
            <CopyEmail email={BRAND.contact.email} />
          </div>
        </div>

        <ContactForm />

        <hr className="border-light-grey/8 my-10" />

        {/* Bottom bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
          <Image
            src="/images/eterna-logo.png"
            alt={BRAND.name}
            width={373}
            height={321}
            className="h-8 w-auto"
            style={{ filter: "brightness(0) invert(1)" }}
          />
          <div className="flex items-center gap-1">
            {SOCIALS.map(({ href, label, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center p-3.5 text-light-grey/70 hover:text-sage transition-colors duration-300"
                aria-label={label}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
              </a>
            ))}
          </div>
          <span className="text-light-grey/60 text-xs tracking-wider">
            &copy; {new Date().getFullYear()} Eterna Builds. All rights reserved.
          </span>
        </div>
      </RevealRows>
    </footer>
  );
}
