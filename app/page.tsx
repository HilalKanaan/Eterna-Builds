import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import RoomAssembly from "@/components/sections/RoomAssembly";
import Services from "@/components/sections/Services";
import Footer from "@/components/layout/Footer";
import SiteChrome from "@/components/layout/SiteChrome";
import ScrollGuide from "@/components/ui/ScrollGuide";

// A server component: the animated sections are client components inside it,
// while the page shell, the services data and most of the footer render on the server.
export default function Home() {
  return (
    <main>
      <SiteChrome />
      <ScrollGuide />
      <Hero />
      <About />
      <RoomAssembly />
      <Services />
      <Footer />
    </main>
  );
}
