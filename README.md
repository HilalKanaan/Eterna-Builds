# Eterna Builds website

The marketing site for Eterna Builds (engineering, design and construction in Lebanon, Saudi Arabia and the GCC), live at <https://www.eterna-builds.com>.

One page with a short intro splash, scroll-driven sections, the company profile and a contact form that emails the team.

## Stack

- **Next.js 16** (App Router) and **React 19**, deployed on **Vercel**
- **Tailwind CSS 4** for styling, **GSAP** + ScrollTrigger and **Lenis** for motion
- **Resend** for email, **Cloudflare Turnstile** to keep bots off the contact form
- Optional **UltraMsg** WhatsApp alert to the company number for each enquiry

## Run it locally

```bash
npm install
cp .env.example .env.local   # fill in what you need; the site runs without it
npm run dev                  # http://localhost:3000
```

Without the email settings the contact form answers "please contact us directly"; everything else works.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` / `npm start` | Production build, and serve it on port 3000 |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no output files |
| `npm run check:devices` | Opens the running site on 11 phone, tablet and desktop sizes, each with normal text, large text and reduced motion. Reports sideways scrolling, controls too small to tap, tiny text, buttons that wrap and console errors, and saves screenshots to `device-check/`. Needs `npm start` running and Google Chrome installed (or `CHROME_PATH`). |

CI (`.github/workflows/ci.yml`) runs lint, typecheck, build and the device check on every pull request. The screenshots are attached to the run.

## Environment variables

All are listed with comments in `.env.example`. Set them in Vercel under Project → Settings → Environment Variables.

| Variable | Needed for |
| --- | --- |
| `RESEND_API_KEY` | Sending email (store as a Secret) |
| `CONTACT_OWNER_EMAIL` | The inbox that receives enquiries (info@eterna-builds.com) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | The bot check on the form. Without both, the check is off. |
| `ULTRAMSG_INSTANCE_ID`, `ULTRAMSG_TOKEN`, `CONTACT_OWNER_WHATSAPP` | Optional WhatsApp alert for each enquiry |

## Where things are

```
app/
  layout.tsx           fonts, metadata, link-preview tags, business details for Google
  page.tsx             the page (a server component that lays out the sections)
  api/contact/route.ts the contact form endpoint: validation, rate limit, Turnstile, email
  robots.ts, sitemap.ts, opengraph-image.jpg
components/
  sections/            Hero, About, RoomAssembly (scroll video), Services
  layout/              Navbar, Footer (server), ContactForm (client), SiteChrome
  ui/                  Preloader, profile pop-up, sliders, marquee, Turnstile, …
lib/
  constants.ts         brand name, taglines, phone numbers, email, social links
  contact.ts           form validation shared with the API
  splitText.ts, gsap.ts, utils.ts
scripts/device-check.mjs
public/                images, videos and the company profile PDF
```

## Updating content

**Phone numbers, email, social links:** `lib/constants.ts`.

**Company profile:** put the new PDF in `public/` under a new name that carries the year, for example `eterna-builds-company-profile-2027.pdf`, then replace the old name everywhere (`grep -r company-profile-2026`) and update the redirect in `next.config.ts`. A new name means no browser can show a cached old copy. Keep it under about 4 MB; recompress the photos if needed.

**Scroll video:** `public/videos/room-assembly-web.mp4` (desktop, dense keyframes so scrubbing is smooth) and `room-assembly-mobile.mp4` (phones). From a new source file:

```bash
ffmpeg -i source.mp4 -an -c:v libx264 -preset slow -crf 24 -g 6 -keyint_min 6 -sc_threshold 0 -pix_fmt yuv420p -movflags +faststart room-assembly-web.mp4
ffmpeg -i source.mp4 -an -vf scale=720:-2:flags=lanczos -c:v libx264 -preset slow -crf 27 -g 48 -pix_fmt yuv420p -movflags +faststart room-assembly-mobile.mp4
```

Images and video are cached by browsers for a week, so give a replaced file a new name if it must show at once.

## Things to know

- **Security headers** (Content-Security-Policy and others) are set in `next.config.ts`. A new third-party script, font or frame must be added to the policy there, or the browser blocks it.
- **Motion:** visitors with reduced motion turned on get native scrolling and no splash, marquee, parallax or grain. Effects pause when they scroll off screen; phones get no grain.
- **Accessibility:** every control has a visible keyboard focus ring and a 44 px touch target; form fields have labels. The device check guards the touch targets and text sizes.
- **Speed Insights** (real-visitor load times) only loads on Vercel and must be switched on in the Vercel dashboard.

## Deploying

Merging to `master` deploys to production on Vercel. Every pull request gets its own preview deployment.
