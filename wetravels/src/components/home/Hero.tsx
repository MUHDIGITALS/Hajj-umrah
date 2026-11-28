import Button from "../ui/Button";
import { GeometricPanel } from "../ui/Art";
import SearchBar from "./SearchBar";
import TrustStrip from "./TrustStrip";

function Waves() {
  return (
    <svg className="hero-waves" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 1672 142" xmlns="http://www.w3.org/2000/svg">
      <path d="M0 8C150 34 290 112 440 142L0 142Z" fill="#C99A36" />
      <path d="M0 2C158 28 300 110 460 142" fill="none" stroke="#7D5C14" strokeWidth="2.4" vectorEffect="non-scaling-stroke" />
      <path d="M0 14C146 42 280 116 424 142" fill="none" stroke="#E5C578" strokeWidth="1" strokeOpacity=".7" vectorEffect="non-scaling-stroke" />
      <path d="M1672 30C1560 34 1380 90 1250 142L1672 142Z" fill="#C99A36" />
      <path d="M1672 20C1550 24 1370 84 1232 142" fill="none" stroke="#7D5C14" strokeWidth="2.4" vectorEffect="non-scaling-stroke" />
      <path d="M1672 34C1560 40 1388 94 1268 142" fill="none" stroke="#E5C578" strokeWidth="1" strokeOpacity=".7" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export default function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-main">
        <div className="hero-pattern" aria-hidden="true">
          <GeometricPanel />
        </div>

        <div className="hero-media">
          <img
            src="/hero.jpg"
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

            <h1 id="hero-title" className="hero-title">
              <span className="hero-title-strong">Hajj &amp; Umrah</span>
              <span>Made Easy.</span>
            </h1>

            <p className="hero-lead">
              Plan your pilgrimage with greater clarity, thoughtful travel arrangements and dedicated assistance
              throughout your journey.
            </p>

            <div className="cta-row">
              <Button to="/packages" arrow>
                Explore Packages
              </Button>
              <Button to="/contact" variant="secondary">
                Speak With Our Team
              </Button>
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
