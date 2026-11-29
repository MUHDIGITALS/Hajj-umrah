import { getPackage, peekPackage, formatDate, formatNaira } from "../services/api";
import { useLoad } from "../hooks/useLoad";
import { useSeo } from "../hooks/useSeo";
import { CATEGORY_LABEL, SEASON_LABEL } from "../types/db";
import { mediaUrl } from "../lib/supabase";
import { Icon } from "../components/Icons";
import { packageImage } from "../components/packages/PackageCard";
import Async from "../components/ui/Async";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";
import PageHero from "../components/ui/PageHero";
import NotFound from "./NotFound";

export default function PackageDetails({ slug }: { slug: string }) {
  const [state, retry] = useLoad(() => getPackage(slug), [slug], () => peekPackage(slug));
  useSeo(state.status === "ok" && state.data ? state.data.name : "Package", state.status === "ok" && state.data?.summary ? state.data.summary : "Package details.");

  return (
    <Async state={state} retry={retry}>
      {(pkg) => {
        if (!pkg) return <NotFound />;
        const visa = pkg.category === "visa_assistance";
        const hajj = pkg.category === "hajj";
        const enquiryOnly = visa || hajj;
        return (
          <>
            <PageHero title={pkg.name} text={pkg.summary ?? undefined} crumbs={[{ to: "/packages", label: "Packages" }, { label: pkg.name }]} />
            <section className="section">
              <div className="container detail-layout">
                <div className="detail-main">
                  <div className="photo detail-photo" style={{ aspectRatio: "2 / 1" }}>
                    <img src={mediaUrl(pkg.image_path) ?? packageImage(pkg).src} alt={pkg.image_alt ?? packageImage(pkg).alt} width={1120} height={560} decoding="async" />
                  </div>

                  {pkg.description && <p>{pkg.description}</p>}

                  <h2>Overview</h2>
                  <dl className="facts facts--table">
                    <div><dt>Package</dt><dd>{CATEGORY_LABEL[pkg.category]}</dd></div>
                    <div>
                      <dt>Price per adult</dt>
                      <dd>{pkg.price_approved && pkg.price_adult != null ? formatNaira(pkg.price_adult) : "On request. Confirmed in your written quotation."}</dd>
                    </div>
                    {pkg.price_approved && pkg.price_child != null && <div><dt>Price per child</dt><dd>{formatNaira(pkg.price_child)}</dd></div>}
                    {pkg.price_approved && pkg.price_infant != null && <div><dt>Price per infant</dt><dd>{formatNaira(pkg.price_infant)}</dd></div>}
                    {pkg.price_approved && pkg.visa_fee != null && <div><dt>Visa fee</dt><dd>{formatNaira(pkg.visa_fee)}</dd></div>}
                    {pkg.transfers && <div><dt>Transfers</dt><dd>{pkg.transfers}</dd></div>}
                    {pkg.flight_info && <div><dt>Flights</dt><dd>{pkg.flight_info}</dd></div>}
                  </dl>
                  {pkg.discount_note && pkg.price_approved && <Notice>{pkg.discount_note}</Notice>}

                  {!enquiryOnly && (
                    <>
                      <h2>Available departures</h2>
                      {pkg.departures.length === 0 ? (
                        <Notice>No departures are open for booking yet. Send an enquiry and we will tell you when dates are confirmed.</Notice>
                      ) : (
                        <div className="table-wrap">
                          <table className="data-table">
                            <thead>
                              <tr><th>Period</th><th>Departs</th><th>Returns</th><th>Nights</th><th>Seats</th></tr>
                            </thead>
                            <tbody>
                              {pkg.departures.map((d) => (
                                <tr key={d.id}>
                                  <td>{SEASON_LABEL[d.season]}</td>
                                  <td>{formatDate(d.depart_date)}</td>
                                  <td>{formatDate(d.return_date)}</td>
                                  <td>{d.duration_nights ?? "·"}</td>
                                  <td>{d.seats_left == null ? "Available" : d.seats_left === 0 ? "Full" : `${d.seats_left} left`}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </>
                  )}

                  {pkg.accommodations && pkg.accommodations.length > 0 && (
                    <>
                      <h2>Accommodation</h2>
                      <ul className="plain-list">
                        {pkg.accommodations.map((a) => (
                          <li key={a.id}>
                            <strong>{a.city}</strong>
                            {a.hotel_name ? ` · ${a.hotel_name}` : ""}
                            {a.nights ? ` · ${a.nights} nights` : ""}
                            {a.room_occupancy ? ` · ${a.room_occupancy}` : ""}
                            {a.distance_note ? ` · ${a.distance_note}` : ""}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}

                  <div className="incl-grid">
                    {pkg.inclusions && pkg.inclusions.length > 0 && (
                      <div>
                        <h2>Inclusions</h2>
                        <ul className="tick-list">
                          {pkg.inclusions.map((i) => (<li key={i}><Icon name="check" size={18} strokeWidth={2.2} />{i}</li>))}
                        </ul>
                      </div>
                    )}
                    {pkg.exclusions && pkg.exclusions.length > 0 && (
                      <div>
                        <h2>Exclusions</h2>
                        <ul className="tick-list tick-list--muted">
                          {pkg.exclusions.map((i) => (<li key={i}><Icon name="minus" size={18} strokeWidth={2.2} />{i}</li>))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {pkg.booking_conditions && (
                    <>
                      <h2>Booking conditions</h2>
                      <p>{pkg.booking_conditions}</p>
                    </>
                  )}
                </div>

                <aside className="detail-aside" aria-labelledby="reserve-title">
                  <h2 id="reserve-title">{visa ? "Visa assistance" : hajj ? "Register your interest" : "Reserve your place"}</h2>
                  {hajj ? (
                    <>
                      <p>Hajj programmes are arranged by enquiry. Register your interest and our team will contact you with the details.</p>
                      <Button to="/hajj" block>Register Hajj Interest</Button>
                    </>
                  ) : visa ? (
                    <>
                      <p>Visa assistance is handled by enquiry. Tell us your travel dates and we will guide you.</p>
                      <Button to="/visa-assistance" block>Start a Visa Enquiry</Button>
                    </>
                  ) : (
                    <>
                      <p>Submitting a reservation request does not confirm your booking. You receive a reference and our team follows up in writing.</p>
                      {pkg.departures.length > 0 ? <Button to={`/umrah-booking?package=${pkg.slug}`} block>Reserve This Package</Button> : <Button to="/contact" block variant="secondary">Ask About Dates</Button>}
                      <p className="small-note">Questions first? <a href="/contact">Contact our team</a>.</p>
                    </>
                  )}
                </aside>
              </div>
            </section>
          </>
        );
      }}
    </Async>
  );
}
