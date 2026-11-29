import { guides } from "../../data/guides";
import { Link } from "../../router";
import { Icon, type IconName } from "../Icons";
import Button from "../ui/Button";
import SectionHeading from "../ui/SectionHeading";

export const guideIcons: Record<string, IconName> = {
  hajj: "book",
  umrah: "book",
  ihram: "star",
  documents: "file",
  packing: "suitcase",
  reminders: "alert",
  dua: "moon",
};

export default function GuideTeaser() {
  return (
    <section className="section" aria-labelledby="guide-title">
      <div className="container guide-teaser">
        <div className="guide-teaser-intro">
          <SectionHeading
            id="guide-title"
            title="Pilgrim’s Guide and Learning Centre"
            text="Practical preparation and spiritual readiness, written to be read at your own pace."
          />
          <Button to="/guide" variant="secondary" arrow>
            Browse the Guide
          </Button>
          <p className="small-note"><Link to="/faq" className="text-link">Read the frequently asked questions</Link></p>
        </div>

        <ul className="guide-list">
          {guides.slice(0, 7).map((g) => (
            <li key={g.slug}>
              <Link to={`/guide/${g.slug}`}>
                <Icon name={guideIcons[g.icon]} size={26} strokeWidth={1.5} />
                <span>
                  <strong>{g.title}</strong>
                  <small>{g.summary}</small>
                </span>
                <Icon name="chevron-right" size={20} />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
