import { packagesByType } from "../data/packages";
import { useSeo } from "../hooks/useSeo";
import { useSearchParams } from "../router";
import PackageCard from "../components/packages/PackageCard";
import PageHero from "../components/ui/PageHero";
import Notice from "../components/ui/Notice";
import Button from "../components/ui/Button";
import type { JourneyType } from "../types";

const copy = {
  hajj: {
    title: "Hajj Packages",
    seo: "Browse Hajj packages and Hajj travel arrangements from HajjWay. Compare itineraries, inclusions and exclusions, then send an enquiry.",
    text: "Compare Hajj programmes and send an enquiry to our team.",
    other: { to: "/umrah-packages", label: "View Umrah packages" },
  },
  umrah: {
    title: "Umrah Packages",
    seo: "Browse Umrah packages and Umrah travel arrangements from HajjWay. Compare itineraries, inclusions and exclusions, then send an enquiry.",
    text: "Compare Umrah programmes and send an enquiry to our team.",
    other: { to: "/hajj-packages", label: "View Hajj packages" },
  },
};

export default function PackageListing({ type }: { type: JourneyType }) {
  const c = copy[type];
  const params = useSearchParams();
  const date = params.get("date");
  const pilgrims = params.get("pilgrims");
  useSeo(c.title, c.seo);

  const list = packagesByType(type);
  const hasSearch = !!(date || pilgrims);

  return (
    <>
      <PageHero title={c.title} text={c.text} crumbs={[{ label: c.title }]} />
      <section className="section" id="results" aria-label={`${c.title} results`}>
        <div className="container">
          {hasSearch && (
            <Notice>
              Showing {type === "hajj" ? "Hajj" : "Umrah"} programmes
              {pilgrims ? ` for ${pilgrims} ${pilgrims === "1" ? "pilgrim" : "pilgrims"}` : ""}
              {date ? `, preferred date ${new Date(date + "T00:00:00").toLocaleDateString("en", { dateStyle: "long" })}` : ""}.
              Availability is not shown here. Our team confirms dates and availability when you enquire.
            </Notice>
          )}
          <Notice tone="demo">These packages are demonstration content, not real inventory.</Notice>

          {list.length === 0 ? (
            <div className="empty-state">
              <h2>No packages are listed yet</h2>
              <p>Our team can tell you what is planned. Send us a message and we will reply.</p>
              <Button to="/contact">Contact Our Team</Button>
            </div>
          ) : (
            <div className="package-grid package-grid--listing">
              {list.map((p) => (
                <PackageCard key={p.slug} pkg={p} />
              ))}
            </div>
          )}

          <div className="center-row">
            <Button to={c.other.to} variant="secondary">{c.other.label}</Button>
          </div>
        </div>
      </section>
    </>
  );
}
