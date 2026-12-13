import type { NextConfig } from "next";
import { resolve } from "path";

// Content Security Policy: only this site, plus Cloudflare Turnstile (the
// contact-form bot check) and Vercel's preview toolbar. Next.js inlines small
// scripts and styles, so 'unsafe-inline' stays until nonces are worth the cost
// (they would make every page render on demand instead of being static).
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://vercel.live",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://vercel.live https://vercel.com",
  "font-src 'self' https://vercel.live",
  "media-src 'self'",
  "connect-src 'self' https://challenges.cloudflare.com https://vercel.live wss://ws-us3.pusher.com",
  "frame-src 'self' https://challenges.cloudflare.com https://vercel.live",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "upgrade-insecure-requests",
].join("; ");

const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CSP },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
];

// Media keeps its file name when replaced, so browsers cache it for a week and
// then check again, rather than "forever". Rename a file to force an update.
const WEEK = 60 * 60 * 24 * 7;
const MEDIA_CACHE = `public, max-age=${WEEK}, stale-while-revalidate=86400`;

const nextConfig: NextConfig = {
  turbopack: {
    root: resolve(__dirname),
  },
  async redirects() {
    // Old links (and old cached pages) still reach the current profile.
    return [{ source: "/company-profile.pdf", destination: "/eterna-builds-company-profile-2026.pdf", permanent: false }];
  },
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      { source: "/images/:path*", headers: [{ key: "Cache-Control", value: MEDIA_CACHE }] },
      { source: "/videos/:path*", headers: [{ key: "Cache-Control", value: MEDIA_CACHE }] },
      {
        // The file name carries the year, so a new profile gets a new name and
        // can be cached for a long time without anyone seeing an old copy.
        source: "/eterna-builds-company-profile-:year.pdf",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
