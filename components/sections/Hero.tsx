"use client";

import { useRef, useEffect, useSyncExternalStore } from "react";
import Image from "next/image";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { splitTextToChars } from "@/lib/splitText";
import HeroDistortion from "@/components/ui/HeroDistortion";

// Whether to run the WebGL hover effect: desktop pointer, motion allowed, WebGL
// available and a reasonably strong CPU. Checked once, read without re-rendering.
let webglChoice: boolean | null = null;
function wantsWebGL(): boolean {
  if (webglChoice !== null) return webglChoice;
  webglChoice = false;
  if (window.matchMedia("(hover: none), (prefers-reduced-motion: reduce)").matches) return webglChoice;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    webglChoice = !!gl && navigator.hardwareConcurrency >= 4;
  } catch {
    // No WebGL support
  }
  return webglChoice;
}
const noSubscribe = () => () => {};

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const headingLine1Ref = useRef<HTMLDivElement>(null);
  const headingLine2Ref = useRef<HTMLDivElement>(null);
  const subtitleRef = useRef<HTMLSpanElement>(null);
  const locationRef = useRef<HTMLParagraphElement>(null);
  const scrollIndicatorRef = useRef<HTMLDivElement>(null);
  // false on the server and during hydration, then the real answer.
  const supportsWebGL = useSyncExternalStore(noSubscribe, wantsWebGL, () => false);

  // Mouse parallax on background
  useEffect(() => {
    if (window.matchMedia("(hover: none), (prefers-reduced-motion: reduce)").matches) return;

    const bg = bgRef.current;
    if (!bg) return;

    const xTo = gsap.quickTo(bg, "x", { duration: 1.2, ease: "power3" });
    const yTo = gsap.quickTo(bg, "y", { duration: 1.2, ease: "power3" });

    const handleMouseMove = (e: MouseEvent) => {
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2;
      xTo((e.clientX - centerX) * 0.02);
      yTo((e.clientY - centerY) * 0.02);
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const bg = bgRef.current;
      if (!section || !bg) return;

      // The retracting preloader curtain is itself the reveal, so the image must
      // already be opaque behind it — fading it in from 0 leaves a visible gap
      // where the page background shows through. Only the scale settles.
      const introWindow = window as Window & { __ebIntroLate?: boolean };
      const isLate = () => introWindow.__ebIntroLate === true;

      // When the page hydrates long after the splash has gone, the hero has
      // already been on screen as plain HTML: skip the entrance, show it as is.
      if (!isLate()) gsap.set(bg, { scale: 1.3, willChange: "transform" });

      const showScrollIndicator = () => {
        gsap.set(scrollIndicatorRef.current, { opacity: 1 });
        gsap.to(scrollIndicatorRef.current, {
          opacity: 0,
          y: 20,
          scrollTrigger: {
            trigger: section,
            start: "2% top",
            end: "15% top",
            scrub: true,
          },
        });
      };

      // Wait for preloader to finish
      const runAnimations = () => {
        if (isLate()) {
          showScrollIndicator();
          return;
        }
        const tl = gsap.timeline();

        // Image settle — GPU-composited scale, no opacity gap
        tl.to(bg, {
          scale: 1.1,
          duration: 1.6,
          ease: "power3.out",
          clearProps: "willChange",
        });

        // Subtitle fade in
        tl.fromTo(
          subtitleRef.current,
          { yPercent: 100, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.8, ease: "power3.out" },
          "-=0.6"
        );

        // Character-level heading animation — Line 1
        if (headingLine1Ref.current) {
          const chars1 = splitTextToChars(headingLine1Ref.current);
          tl.fromTo(
            chars1,
            { yPercent: 120, rotateX: 80, opacity: 0 },
            {
              yPercent: 0,
              rotateX: 0,
              opacity: 1,
              stagger: 0.03,
              duration: 0.9,
              ease: "power4.out",
            },
            "-=0.5"
          );
        }

        // Character-level heading animation — Line 2
        if (headingLine2Ref.current) {
          const chars2 = splitTextToChars(headingLine2Ref.current);
          tl.fromTo(
            chars2,
            { yPercent: 120, rotateX: 80, opacity: 0 },
            {
              yPercent: 0,
              rotateX: 0,
              opacity: 1,
              stagger: 0.03,
              duration: 0.9,
              ease: "power4.out",
            },
            "-=0.7"
          );
        }

        // Location text
        tl.fromTo(
          locationRef.current,
          { yPercent: 50, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.8, ease: "power3.out" },
          "-=0.5"
        );

        // Scroll indicator — fade in, then set up fade-out on scroll after entrance completes
        tl.fromTo(
          scrollIndicatorRef.current,
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.6,
            onComplete: showScrollIndicator,
          },
          "-=0.3"
        );
      };

      // Ensure animations only run once
      let hasRun = false;
      const safeRunAnimations = () => {
        if (hasRun) return;
        hasRun = true;
        runAnimations();
      };

      // Preloader may have already finished (or been skipped this session)
      if ((window as Window & { __ebPreloaderDone?: boolean }).__ebPreloaderDone) {
        safeRunAnimations();
      }

      // Listen for preloader complete event
      window.addEventListener("preloaderComplete", safeRunAnimations);

      // Fallback if the event never arrives
      const timeout = setTimeout(safeRunAnimations, 3200);

      // Scroll parallax on background
      gsap.to(bg, {
        yPercent: -20,
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom top",
          scrub: 1,
        },
      });

      // Pin hero and scale down as About slides over
      ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "+=60%",
        pin: true,
        pinSpacing: false,
        onUpdate: (self) => {
          gsap.set(overlayRef.current, {
            scale: 1 - self.progress * 0.08,
            opacity: 1 - self.progress * 0.6,
          });
        },
      });

      return () => {
        window.removeEventListener("preloaderComplete", safeRunAnimations);
        clearTimeout(timeout);
      };
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      className="relative h-svh w-full overflow-hidden"
      id="home"
    >
      <div ref={overlayRef} className="relative h-full w-full" style={{ willChange: "transform, opacity" }}>
        {/* Background — WebGL distortion or static fallback */}
        <div ref={bgRef} className="absolute inset-0 scale-110">
          {/* Priority image always mounted for instant LCP; WebGL layer fades in on top */}
          <Image
            src="/images/hero.webp"
            alt="Luxury modern interior"
            fill
            className="object-cover"
            priority
            sizes="100vw"
          />
          {supportsWebGL && (
            <HeroDistortion
              imageSrc="/images/hero.webp"
              className="object-cover"
            />
          )}
          {/* Gradient overlay */}
          <div className="absolute inset-0 eb-scrim-hero" />
          {/* Soft dark wash behind the centred text so the small lines stay readable on bright photos */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_40%_at_50%_50%,rgba(20,53,49,0.55),transparent_75%)]" />
        </div>

        {/* Content */}
        <div className="relative z-10 flex h-full flex-col items-center justify-center px-4 sm:px-6 text-center">
          {/* Subtitle */}
          <div className="overflow-hidden mb-6">
            <span
              ref={subtitleRef}
              className="inline-block text-sm font-semibold tracking-[0.35em] uppercase text-sage font-heading [text-shadow:0_1px_12px_rgba(20,53,49,0.9)]"
            >
              Interior Design & Architecture
            </span>
          </div>

          {/* Main heading */}
          <h1
            className="font-heading font-bold text-light-grey leading-[0.95]"
            style={{
              fontSize: "clamp(1.75rem, 6.5vw, 5.5rem)",
              perspective: "400px",
            }}
          >
            <div className="overflow-hidden">
              <div ref={headingLine1Ref}>Spaces that</div>
            </div>
            <div className="overflow-hidden">
              <div ref={headingLine2Ref} className="italic text-sage">
                Understand you
              </div>
            </div>
          </h1>

          {/* Location */}
          <p
            ref={locationRef}
            className="mt-8 text-light-grey/90 text-sm font-medium tracking-[0.25em] uppercase font-heading [text-shadow:0_1px_12px_rgba(20,53,49,0.9)]"
          >
            Lebanon &mdash; Saudi Arabia
          </p>
        </div>

        {/* Scroll Indicator */}
        <div
          ref={scrollIndicatorRef}
          className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-5 opacity-0"
         
        >
          {/* Glowing pill badge */}
          <div className="relative">
            <div className="absolute inset-0 bg-sage/30 rounded-full blur-xl animate-pulse-soft" />
            <div className="relative px-6 py-2.5 border border-sage/50 rounded-full bg-sage/10 backdrop-blur-sm">
              <span className="text-sage text-sm font-heading font-semibold tracking-[0.3em] uppercase">
                Scroll down
              </span>
            </div>
          </div>

          {/* Animated chevrons */}
          <div className="flex flex-col items-center gap-1 animate-scroll-bounce">
            <svg width="20" height="10" viewBox="0 0 20 10" fill="none" className="text-sage opacity-40">
              <path d="M1 1L10 8L19 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <svg width="20" height="10" viewBox="0 0 20 10" fill="none" className="text-sage opacity-70">
              <path d="M1 1L10 8L19 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <svg width="20" height="10" viewBox="0 0 20 10" fill="none" className="text-sage">
              <path d="M1 1L10 8L19 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
