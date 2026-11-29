import type { DbPackage } from "../../types/db";
import { CATEGORY_LABEL, SEASON_LABEL } from "../../types/db";
import { Link } from "../../router";
import { mediaUrl } from "../../lib/supabase";
import { formatDate, formatNaira } from "../../services/api";

export const FALLBACK_IMG = "/hero.jpg";

type Img = { src: string; alt: string };
const KAABA: Img = { src: "/packages/kaaba.jpg", alt: "The Kaaba in Masjid al-Haram" };
const DOME: Img = { src: "/packages/madinah-dome.jpg", alt: "The Green Dome of Al-Masjid an-Nabawi in Madinah" };
const TOWER: Img = { src: "/packages/clock-tower.jpg", alt: "The Makkah Royal Clock Tower at sunset" };
const VISA: Img = { src: "/packages/visa.svg", alt: "A passport with a visa stamp and an aeroplane" };
const PILGRIMS: Img = { src: "/packages/pilgrims.jpg", alt: "Pilgrims in white ihram beneath the arcades of Masjid al-Haram" };
const DOMES: Img = { src: "/packages/madinah-domes.jpg", alt: "The white domes around the Prophet's Mosque in Madinah" };
const BY_SLUG: Record<string, Img> = {
  "umrah-standard": KAABA, "umrah-premium": DOME, "umrah-vvip": TOWER, "umrah-visa": VISA,
  "hajj-standard": PILGRIMS, "hajj-comfort": DOMES,
};
const BY_CATEGORY: Record<string, Img> = { standard: KAABA, premium: DOME, vvip: TOWER, visa_assistance: VISA, hajj: PILGRIMS };

/** A package's own uploaded photo is used when it has one; otherwise an image that matches what it is. */
export function packageImage(pkg: Pick<DbPackage, "slug" | "category">): Img {
  return BY_SLUG[pkg.slug] ?? BY_CATEGORY[pkg.category] ?? { src: FALLBACK_IMG, alt: "Pilgrims gathered around the Kaaba" };
}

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
          <img src={mediaUrl(pkg.image_path) ?? packageImage(pkg).src} alt={pkg.image_alt ?? packageImage(pkg).alt} width={640} height={480} loading="lazy" decoding="async" />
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
