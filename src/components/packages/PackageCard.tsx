import type { TravelPackage } from "../../types";
import { Link } from "../../router";
import Photo from "../ui/Photo";
import { Icon } from "../Icons";

const TBC = "To be confirmed";

export function formatPrice(p: TravelPackage["price"]) {
  if (!p) return "Price on request";
  return new Intl.NumberFormat("en", { style: "currency", currency: p.currency, maximumFractionDigits: 0 }).format(p.amount);
}

export default function PackageCard({ pkg }: { pkg: TravelPackage }) {
  return (
    <article className="package-card">
      <Link to={`/packages/${pkg.slug}`} className="package-card-media" tabIndex={-1} aria-hidden="true">
        <Photo image={pkg.image} width={640} height={480} />
        <span className="chip chip--gold">{pkg.type === "hajj" ? "Hajj" : "Umrah"}</span>
        {pkg.isDemo && <span className="chip chip--demo">Demonstration</span>}
      </Link>

      <div className="package-card-body">
        <h3>
          <Link to={`/packages/${pkg.slug}`}>{pkg.name}</Link>
        </h3>

        <dl className="facts">
          <div>
            <dt>Duration</dt>
            <dd>{pkg.duration ?? TBC}</dd>
          </div>
          <div>
            <dt>Departure</dt>
            <dd>{pkg.departure ?? TBC}</dd>
          </div>
          <div>
            <dt>Accommodation</dt>
            <dd>{pkg.accommodation ?? TBC}</dd>
          </div>
        </dl>

        <ul className="tick-list">
          {pkg.inclusions.slice(0, 3).map((i) => (
            <li key={i}>
              <Icon name="check" size={18} strokeWidth={2.2} />
              {i}
            </li>
          ))}
        </ul>

        <div className="package-card-foot">
          <span className="price">{formatPrice(pkg.price)}</span>
          <Link to={`/packages/${pkg.slug}`} className="btn btn--secondary btn--sm">
            <span>View Details</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
