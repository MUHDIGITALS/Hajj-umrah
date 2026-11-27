import { getPackage } from "../data/packages";
import { useSeo } from "../hooks/useSeo";
import { Icon } from "../components/Icons";
import EnquiryForm from "../components/booking/EnquiryForm";
import { formatPrice } from "../components/packages/PackageCard";
import Accordion from "../components/ui/Accordion";
import Notice from "../components/ui/Notice";
import PageHero from "../components/ui/PageHero";
import Photo from "../components/ui/Photo";
import NotFound from "./NotFound";

const TBC = "To be confirmed";

export default function PackageDetails({ slug }: { slug: string }) {
  const pkg = getPackage(slug);
  useSeo(pkg ? pkg.name : "Package not found", pkg ? pkg.summary : "This package could not be found.");
  if (!pkg) return <NotFound />;

  const listPath = pkg.type === "hajj" ? "/hajj-packages" : "/umrah-packages";
  const rows: [string, string][] = [
    ["Duration", pkg.duration ?? TBC],
    ["Travel dates", pkg.departure ?? TBC],
    ["Accommodation", pkg.accommodation ?? TBC],
    ["Transportation", pkg.transport ?? TBC],
    ["Price", formatPrice(pkg.price)],
    ["Payment terms", pkg.paymentTerms ?? TBC],
  ];

  return (
    <>
      <PageHero
        title={pkg.name}
        text={pkg.summary}
        crumbs={[{ to: listPath, label: pkg.type === "hajj" ? "Hajj Packages" : "Umrah Packages" }, { label: pkg.name }]}
      />
      <section className="section">
        <div className="container detail-layout">
          <div className="detail-main">
            {pkg.isDemo && <Notice tone="demo">Demonstration package. Details below are placeholders until HajjWay supplies approved information.</Notice>}

            <Photo image={pkg.image} width={1120} height={560} lazy={false} className="detail-photo" />

            <h2>Overview</h2>
            <dl className="facts facts--table">
              {rows.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>

            <div className="incl-grid">
              <div>
                <h2>Inclusions</h2>
                <ul className="tick-list">
                  {pkg.inclusions.map((i) => (
                    <li key={i}><Icon name="check" size={18} strokeWidth={2.2} />{i}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h2>Exclusions</h2>
                <ul className="tick-list tick-list--muted">
                  {pkg.exclusions.map((i) => (
                    <li key={i}><Icon name="minus" size={18} strokeWidth={2.2} />{i}</li>
                  ))}
                </ul>
              </div>
            </div>

            <h2>Important information</h2>
            <ul className="plain-list">
              {pkg.important.map((i) => <li key={i}>{i}</li>)}
            </ul>

            {pkg.faqs.length > 0 && (
              <>
                <h2>Frequently asked questions</h2>
                <Accordion items={pkg.faqs} />
              </>
            )}
          </div>

          <aside className="detail-aside" id="enquire" aria-labelledby="enquire-title">
            <h2 id="enquire-title">Booking enquiry</h2>
            <EnquiryForm defaultPackage={pkg.slug} />
          </aside>
        </div>
      </section>
    </>
  );
}
