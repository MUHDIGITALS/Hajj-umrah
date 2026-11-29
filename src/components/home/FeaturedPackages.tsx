import { useRef } from "react";
import { peekPackages, searchPackages } from "../../services/api";
import { useLoad } from "../../hooks/useLoad";
import type { Category, DbPackage } from "../../types/db";
import { Link } from "../../router";
import PackageCard from "../packages/PackageCard";
import Async from "../ui/Async";
import Button from "../ui/Button";
import Reveal from "../ui/Reveal";
import SectionHeading from "../ui/SectionHeading";

const UMRAH: Category[] = ["standard", "premium", "vvip", "visa_assistance"];

/** One horizontally scrolling row of package cards. Each row scrolls on its own. */
function Rail({ title, to, linkLabel, items }: { title: string; to: string; linkLabel: string; items: DbPackage[] }) {
  const track = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(el.clientWidth * 0.8, 260), behavior: "smooth" });
  };
  return (
    <div className="package-group">
      <div className="package-group-head">
        <h3>{title}</h3>
        <div className="rail-controls">
          <Link to={to} className="text-link">{linkLabel}</Link>
          <button type="button" className="rail-btn" onClick={() => scroll(-1)} aria-label={`Scroll ${title} packages left`}>‹</button>
          <button type="button" className="rail-btn" onClick={() => scroll(1)} aria-label={`Scroll ${title} packages right`}>›</button>
        </div>
      </div>
      <div className="package-rail" ref={track} role="group" aria-label={`${title} packages`} tabIndex={0}>
        {items.map((p) => (
          <PackageCard key={p.slug} pkg={p} />
        ))}
      </div>
    </div>
  );
}

export default function FeaturedPackages() {
  const [state, retry] = useLoad(() => searchPackages(), [], () => peekPackages());
  return (
    <section className="section" id="packages" aria-labelledby="packages-title">
      <div className="container">
        <Reveal>
          <SectionHeading
            id="packages-title"
            title="Find the Journey That Is Right for You"
            text="Explore our Umrah and Hajj packages and the arrangements that suit your travel preferences."
          />
        </Reveal>
        <Async state={state} retry={retry}>
          {(list) => {
            const umrah = UMRAH.flatMap((cat) => list.filter((p) => p.category === cat));
            const hajj = list.filter((p) => p.category === "hajj");
            if (!umrah.length && !hajj.length) {
              return (
                <div className="empty-state">
                  <h2>Speak with our team</h2>
                  <p>Send us a message and we will gladly guide you on Hajj and Umrah arrangements that suit you.</p>
                  <Button to="/contact">Contact Our Team</Button>
                </div>
              );
            }
            return (
              <>
                {umrah.length > 0 && <Rail title="Umrah" to="/packages" linkLabel="View all Umrah packages" items={umrah} />}
                {hajj.length > 0 && <Rail title="Hajj" to="/hajj" linkLabel="Register Hajj interest" items={hajj} />}
              </>
            );
          }}
        </Async>
        <div className="center-row">
          <Button to="/packages" variant="gold" arrow>
            View All Packages
          </Button>
        </div>
      </div>
    </section>
  );
}
