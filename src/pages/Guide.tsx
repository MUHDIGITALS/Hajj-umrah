import { guides } from "../data/guides";
import { useSeo } from "../hooks/useSeo";
import { Link } from "../router";
import { Icon } from "../components/Icons";
import { guideIcons } from "../components/home/GuideTeaser";
import PageHero from "../components/ui/PageHero";
import Button from "../components/ui/Button";

export default function Guide() {
  useSeo("Pilgrim’s Guide", "Hajj preparation and Umrah preparation guides: ihram, travel documents, packing checklist, travel reminders and spiritual preparation.");
  return (
    <>
      <PageHero title="Pilgrim’s Guide" text="Preparation guides for Hajj and Umrah, written to be read at your own pace." crumbs={[{ label: "Pilgrim’s Guide" }]} />
      <section className="section">
        <div className="container">
          <ul className="guide-list guide-list--wide">
            {guides.map((g) => (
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
            <li>
              <Link to="/faq">
                <Icon name="info" size={26} strokeWidth={1.5} />
                <span>
                  <strong>Frequently asked questions</strong>
                  <small>Quick answers about enquiries, documents and support.</small>
                </span>
                <Icon name="chevron-right" size={20} />
              </Link>
            </li>
          </ul>
          <div className="center-row">
            <Button to="/contact" variant="secondary">Ask our team a question</Button>
          </div>
        </div>
      </section>
    </>
  );
}
