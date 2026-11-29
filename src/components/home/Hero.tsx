import { useEffect, useState } from "react";
import Button from "../ui/Button";
import { GeometricPanel } from "../ui/Art";
import SearchBar from "./SearchBar";
import TrustStrip from "./TrustStrip";
import { mediaUrl } from "../../lib/supabase";
import { safeLink, useSiteContent } from "../../hooks/useSiteContent";

const slides = [
  {
    strong: "Hajj & Umrah",
    line: "Made Easy.",
    small: true,
    lead: "Plan your pilgrimage with greater clarity, thoughtful travel arrangements and dedicated assistance throughout your journey.",
    cta: "Explore Packages",
    to: "/packages",
  },
  {
    strong: "Umrah Visa",
    line: "In less than 24 hrs.",
    small: true,
    lead: "Fast, dependable Umrah visa assistance from a team that guides you through every step of the application.",
    cta: "Apply for Your Visa",
    to: "/visa-assistance",
  },
];

interface HeroCms { heading_strong?: string; heading_line?: string; lead?: string; cta_label?: string; cta_to?: string; secondary_label?: string; secondary_to?: string; background_image?: string }

export default function Hero() {
  const cms = useSiteContent<HeroCms>("home_hero");
  const view = slides.map((s, i) => (i === 0 && cms ? { ...s, strong: cms.heading_strong || s.strong, line: cms.heading_line || s.line, lead: cms.lead || s.lead, cta: cms.cta_label || s.cta, to: safeLink(cms.cta_to, s.to) } : s));
  const heroImg = cms?.background_image ? mediaUrl(cms.background_image) : null;
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setActive((i) => (i + 1) % slides.length), 12000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-main">
        <div className="hero-pattern" aria-hidden="true">
          <GeometricPanel />
        </div>

        <div className="hero-media">
          <img
            src={heroImg ?? "/hero.jpg"}
            width={892}
            height={636}
            alt="Pilgrims gathered around the Kaaba in Masjid al-Haram at sunset"
          />
          <div className="hero-fade" aria-hidden="true" />
        </div>

        <div className="container">
          <div className="hero-copy">
            <div className="eyebrow-row">
              <span className="eyebrow-line" aria-hidden="true" />
              <span className="eyebrow">YOUR SACRED JOURNEY</span>
              <span className="eyebrow-line eyebrow-line--end" aria-hidden="true" />
            </div>

            <div className="hero-slides">
              {view.map((sl, i) => {
                const Title = i === 0 ? "h1" : "p";
                return (
                  <div
                    key={sl.strong}
                    className={`hero-slide${i === active ? " is-active" : ""}`}
                    aria-hidden={i === active ? undefined : true}
                  >
                    <Title {...(i === 0 ? { id: "hero-title" } : {})} className="hero-title">
                      <span className="hero-title-strong">{sl.strong}</span>
                      <span className={"small" in sl && sl.small ? "hero-title-sub" : undefined}>{sl.line}</span>
                    </Title>
                    <p className="hero-lead">{sl.lead}</p>
                    <div className="cta-row">
                      <Button to={sl.to} arrow>
                        {sl.cta}
                      </Button>
                      <Button to={i === 0 && cms?.secondary_to ? safeLink(cms.secondary_to, "/contact") : "/contact"} variant="secondary">
                        {i === 0 && cms?.secondary_label ? cms.secondary_label : "Speak With Our Team"}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="container hero-search">
        <SearchBar />
      </div>

      <TrustStrip />
    </section>
  );
}
