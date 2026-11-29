import { useEffect, useState } from "react";
import Button from "../ui/Button";
import { GeometricPanel } from "../ui/Art";
import SearchBar from "./SearchBar";
import TrustStrip from "./TrustStrip";
import { mediaUrl } from "../../lib/supabase";
import { safeLink, useSiteContent } from "../../hooks/useSiteContent";

function Waves() {
  return (
    <svg className="hero-waves" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 1672 142" xmlns="http://www.w3.org/2000/svg">
      <path d="M0 8C150 34 290 112 440 142L0 142Z" fill="#101D2B" />
      <path d="M0 2C158 28 300 110 460 142" fill="none" stroke="#C99A36" strokeWidth="3.2" vectorEffect="non-scaling-stroke" />
      <path d="M0 14C146 42 280 116 424 142" fill="none" stroke="#E5C578" strokeWidth="1.2" strokeOpacity=".9" vectorEffect="non-scaling-stroke" />
      <path d="M1672 30C1560 34 1380 90 1250 142L1672 142Z" fill="#101D2B" />
      <path d="M1672 20C1550 24 1370 84 1232 142" fill="none" stroke="#C99A36" strokeWidth="3.2" vectorEffect="non-scaling-stroke" />
      <path d="M1672 34C1560 40 1388 94 1268 142" fill="none" stroke="#E5C578" strokeWidth="1.2" strokeOpacity=".9" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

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
      <Waves />
    </section>
  );
}
