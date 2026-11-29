import type { DbPackage } from "../../types/db";
import { CATEGORY_LABEL, SEASON_LABEL } from "../../types/db";
import { Link } from "../../router";
import { mediaUrl } from "../../lib/supabase";
import { formatDate, formatNaira } from "../../services/api";

export const FALLBACK_IMG = "/hero.jpg";

export function fromPrice(p: DbPackage): string {
  if (!p.price_approved) return "Price on request";
  const prices = [p.price_adult, ...p.departures.map((d) => d.price_adult)].filter((x): x is number => x != null);
  return prices.length ? `From ${formatNaira(Math.min(...prices))}` : "Price on request";
}

export default function PackageCard({ pkg }: { pkg: DbPackage }) {
  const next = pkg.departures[0];
  return (
    <article className="package-card">
      <Link to={`/packages/${pkg.slug}`} className="package-card-media" tabIndex={-1} aria-hidden="true">
        <div className="photo" style={{ aspectRatio: "4 / 3" }}>
          <img src={mediaUrl(pkg.image_path) ?? FALLBACK_IMG} alt={pkg.image_alt ?? ""} width={640} height={480} loading="lazy" decoding="async" />
        </div>
        <span className="chip chip--gold">{CATEGORY_LABEL[pkg.category]}</span>
      </Link>
      <div className="package-card-body">
        <h3>
          <Link to={`/packages/${pkg.slug}`}>{pkg.name}</Link>
        </h3>
        {pkg.summary && <p>{pkg.summary}</p>}
        <dl className="facts">
          <div>
            <dt>Next departure</dt>
            <dd>{next ? `${formatDate(next.depart_date)} · ${SEASON_LABEL[next.season]}` : pkg.category === "visa_assistance" ? "Year-round enquiry" : pkg.category === "hajj" ? "Register your interest" : "Contact us for dates"}</dd>
          </div>
          {next?.duration_nights ? (
            <div>
              <dt>Duration</dt>
              <dd>{next.duration_nights} nights</dd>
            </div>
          ) : null}
        </dl>
        <div className="package-card-foot">
          <span className="price">{fromPrice(pkg)}</span>
          <Link to={`/packages/${pkg.slug}`} className="btn btn--secondary btn--sm">
            <span>View Details</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
