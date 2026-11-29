import { useSeo } from "../hooks/useSeo";
import About from "../components/home/About";
import Destinations from "../components/home/Destinations";
import FeaturedPackages from "../components/home/FeaturedPackages";
import FinalCta from "../components/home/FinalCta";
import GuideTeaser from "../components/home/GuideTeaser";
import Hero from "../components/home/Hero";
import Journey from "../components/home/Journey";
import Testimonials from "../components/home/Testimonials";

export default function Home() {
  useSeo(
    "",
    "Hajj and Umrah travel services. Explore Hajj packages and Umrah packages, prepare with our pilgrim’s guide and get dedicated assistance throughout your pilgrimage travel arrangements."
  );
  return (
    <>
      <Hero />
      <Journey />
      <FeaturedPackages />
      <About />
      <Destinations />
      <GuideTeaser />
      <Testimonials />
      <FinalCta />
    </>
  );
}
