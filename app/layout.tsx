import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import Preloader from "@/components/ui/Preloader";
import FilmGrain from "@/components/ui/FilmGrain";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Eterna Builds | Spaces that Understand you",
  description:
    "Interior design & architecture firm in Lebanon and Saudi Arabia. Driving bold construction projects to timeless spaces for modern living.",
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
    <html lang="en" className={poppins.variable} suppressHydrationWarning>
      <head>
        {/* Skip the intro splash on repeat visits in the same session, before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: SKIP_INTRO_SCRIPT }} />
      </head>
      <body className="antialiased">
        <Preloader />
        <FilmGrain />
        <SmoothScrollProvider>{children}</SmoothScrollProvider>
      </body>
    </html>
  );
}
