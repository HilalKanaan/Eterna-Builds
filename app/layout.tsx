import type { Metadata } from "next";
import { Barlow, Poppins } from "next/font/google";
import "./globals.css";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import Preloader from "@/components/ui/Preloader";
import FilmGrain from "@/components/ui/FilmGrain";
import { BRAND } from "@/lib/constants";
import { SpeedInsights } from "@vercel/speed-insights/next";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "700"],
  variable: "--font-poppins",
  display: "swap",
});

const barlow = Barlow({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-barlow",
  display: "swap",
});

const SITE_URL = "https://www.eterna-builds.com";
const TITLE = "Eterna Builds | Spaces that Understand you";
const DESCRIPTION =
  "Interior design & architecture firm in Lebanon and Saudi Arabia. Driving bold construction projects to timeless spaces for modern living.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: BRAND.name,
    title: TITLE,
    description: DESCRIPTION,
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

// Business details for search engines (schema.org), shown as a knowledge panel
// or rich result when Google decides to.
const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "GeneralContractor",
  name: BRAND.name,
  slogan: BRAND.taglines.hero,
  description: DESCRIPTION,
  url: SITE_URL,
  logo: `${SITE_URL}/icon.png`,
  image: `${SITE_URL}/opengraph-image.jpg`,
  email: BRAND.contact.email,
  telephone: [BRAND.contact.lebanon.phone, BRAND.contact.saudi.phone],
  areaServed: [
    { "@type": "Country", name: "Lebanon" },
    { "@type": "Country", name: "Saudi Arabia" },
  ],
  sameAs: [BRAND.contact.instagram, BRAND.contact.facebook, "https://www.linkedin.com/company/eterna-builds/"],
};

const SKIP_INTRO_SCRIPT =
  'try{if(sessionStorage.getItem("eb-preloader-seen"))document.documentElement.classList.add("eb-skip-intro")}catch(e){}';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // The inline script adds a class to <html> before hydration, so React must
    // not treat that as a mismatch.
    <html lang="en" className={`${poppins.variable} ${barlow.variable}`} suppressHydrationWarning>
      <head>
        {/* Skip the intro splash on repeat visits in the same session, before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: SKIP_INTRO_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD).replace(/</g, "\\u003c") }}
        />
      </head>
      <body className="antialiased">
        <Preloader />
        <FilmGrain />
        <SmoothScrollProvider>{children}</SmoothScrollProvider>
        {/* Real-visitor load times, only on Vercel (the script lives there).
            Turn it on under Project → Speed Insights in the Vercel dashboard. */}
        {process.env.VERCEL && <SpeedInsights />}
      </body>
    </html>
  );
}
