import { useMemo, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "../router";
import { createBooking, formatDate, formatNaira, getPackage, searchPackages, type BookingInput } from "../services/api";
import { friendlyError } from "../lib/supabase";
import { useLoad } from "../hooks/useLoad";
import { useSeo } from "../hooks/useSeo";
import { isEmail, isPhone } from "../services/validation";
import { SEASON_LABEL, type BookingResult, type DbPackage } from "../types/db";
import { SelectField, TextArea, TextField } from "../components/ui/Fields";
import Async from "../components/ui/Async";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";
import PageHero from "../components/ui/PageHero";
import { Icon } from "../components/Icons";

type Trav = { name: string; age: string };
const STEPS = ["Package", "Travellers", "Review"];

export default function UmrahBooking() {
  useSeo("Reserve Umrah", "Reserve your Umrah package with Wetravels Nusuk Services.", { noindex: true });
  const params = useSearchParams();
  const [list, retryList] = useLoad(async () => (await searchPackages()).filter((p) => p.category !== "visa_assistance" && p.category !== "hajj"), []);
  const [slug, setSlug] = useState(params.get("package") ?? "");
  const [done, setDone] = useState<BookingResult | null>(null);

  if (done) return <Confirmation result={done} />;

  return (
    <>
      <PageHero title="Reserve Your Umrah" text="Three short steps. No payment is taken online." crumbs={[{ label: "Reserve Umrah" }]} />
      <section className="section">
        <div className="container prose-block">
          <Async state={list} retry={retryList}>
            {(pkgs) =>
              pkgs.length === 0 ? (
                <div className="empty-state">
                  <h2>No packages open for reservation yet</h2>
                  <p>Send us a message and we will tell you when dates are confirmed.</p>
                  <Button to="/contact">Contact Our Team</Button>
                </div>
              ) : (
                <Wizard pkgs={pkgs} slug={slug} setSlug={setSlug} onDone={setDone} />
              )
            }
          </Async>
        </div>
      </section>
    </>
  );
}

function Wizard({ pkgs, slug, setSlug, onDone }: { pkgs: DbPackage[]; slug: string; setSlug: (s: string) => void; onDone: (r: BookingResult) => void }) {
  const [step, setStep] = useState(0);
  const [depId, setDepId] = useState("");
  const [adults, setAdults] = useState(1);
  const [kids, setKids] = useState<string[]>([]);
  const [infants, setInfants] = useState(0);
  const [lead, setLead] = useState({ name: "", email: "", phone: "" });
  const [trav, setTrav] = useState<Trav[]>([{ name: "", age: "" }]);
  const [extra, setExtra] = useState({ room: "", assistance: "", message: "" });
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState("");
  const key = useRef(crypto.randomUUID());

  const [detail] = useLoad(() => (slug ? getPackage(slug) : Promise.resolve(null)), [slug]);
  const pkg = detail.status === "ok" ? detail.data : null;
  const dep = pkg?.departures.find((d) => d.id === depId);

  const quote = useMemo(() => {
    if (!pkg?.price_approved || !dep || dep.price_adult == null) return null;
    if (kids.length && dep.price_child == null) return null;
    if (infants && dep.price_infant == null) return null;
    return adults * dep.price_adult + kids.length * (dep.price_child ?? 0) + infants * (dep.price_infant ?? 0);
  }, [pkg, dep, adults, kids.length, infants]);

  const total = adults + kids.length + infants;
  const seats = dep?.seats_left;
  const needSeats = adults + kids.length;

  const next = () => {
    const e: Record<string, string> = {};
    if (step === 0) {
      if (!pkg) e.slug = "Choose a package.";
      if (!dep) e.dep = "Choose a departure.";
      else if (seats != null && needSeats > seats) e.adults = `Only ${seats} seat${seats === 1 ? "" : "s"} left on this departure.`;
    }
    if (step === 1) {
      if (lead.name.trim().length < 2) e.name = "Enter the lead traveller's full name.";
      if (!isEmail(lead.email)) e.email = "Enter a valid email address.";
      if (!isPhone(lead.phone)) e.phone = "Enter a phone number with 7 to 20 digits.";
      kids.forEach((a, i) => {
        if (!/^\d{1,2}$/.test(a) || Number(a) > 17) e[`kid${i}`] = "Enter an age from 0 to 17.";
      });
    }
    setErrors(e);
    if (Object.keys(e).length === 0) setStep((s) => s + 1);
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!pkg || !dep) return;
    if (!consent) return setErrors({ consent: "Please tick the box to continue." });
    setBusy(true);
    setFail("");
    const travellers: BookingInput["travellers"] = [
      ...trav.filter((t) => t.name.trim().length >= 2).map((t) => {
        const age = t.age && /^\d{1,3}$/.test(t.age) ? Number(t.age) : undefined;
        return { full_name: t.name.trim(), type: age == null || age >= 18 ? ("adult" as const) : age < 2 ? ("infant" as const) : ("child" as const), age };
      }),
    ];
    try {
      const r = await createBooking({
        package_slug: pkg.slug,
        departure_id: dep.id,
        lead_name: lead.name.trim(),
        email: lead.email.trim(),
        phone: lead.phone.trim(),
        adults,
        children: kids.length,
        infants,
        children_ages: kids.map(Number),
        room_preference: extra.room || undefined,
        special_assistance: extra.assistance || undefined,
        message: extra.message || undefined,
        travellers,
        consent_terms: true,
        idempotency_key: key.current,
      });
      onDone(r);
    } catch (e) {
      setFail(friendlyError(e));
      setBusy(false);
    }
  };

  const setCount = (set: (n: number) => void, n: number, min: number, max: number) => set(Math.min(max, Math.max(min, n)));

  return (
    <form onSubmit={submit} noValidate className="enquiry-form booking-form" aria-label="Umrah reservation">
      <ol className="stepper-list" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s} className={i === step ? "is-current" : i < step ? "is-done" : ""} aria-current={i === step ? "step" : undefined}>
            <span>{i < step ? <Icon name="check" size={14} strokeWidth={3} /> : i + 1}</span> {s}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <>
          <SelectField label="Package" value={slug} error={errors.slug} onChange={(e) => { setSlug(e.target.value); setDepId(""); }}>
            <option value="">Choose a package</option>
            {pkgs.map((p) => (<option key={p.slug} value={p.slug}>{p.name}</option>))}
          </SelectField>

          {slug && detail.status === "loading" && <p role="status">Loading departures…</p>}
          {pkg && (
            <fieldset className="radio-cards">
              <legend>Departure</legend>
              {pkg.departures.length === 0 && <Notice>No departures are open for this package. Please contact us.</Notice>}
              {pkg.departures.map((d) => (
                <label key={d.id} className={`radio-card${depId === d.id ? " is-selected" : ""}${d.seats_left === 0 ? " is-disabled" : ""}`}>
                  <input type="radio" name="dep" value={d.id} checked={depId === d.id} disabled={d.seats_left === 0} onChange={() => setDepId(d.id)} />
                  <span>
                    <strong>{formatDate(d.depart_date)} → {formatDate(d.return_date)}</strong>
                    <small>{SEASON_LABEL[d.season]}{d.duration_nights ? ` · ${d.duration_nights} nights` : ""}{d.airline ? ` · ${d.airline}` : ""} · {d.seats_left == null ? "Seats available" : d.seats_left === 0 ? "Full" : `${d.seats_left} seats left`}</small>
                    {pkg.price_approved && d.price_adult != null && <small>{formatNaira(d.price_adult)} per adult</small>}
                  </span>
                </label>
              ))}
              {errors.dep && <p className="field-error" role="alert">{errors.dep}</p>}
            </fieldset>
          )}

          <div className="form-grid">
            <Counter label="Adults" value={adults} onChange={(n) => setCount(setAdults, n, 1, 20)} />
            <Counter label="Infants" value={infants} onChange={(n) => setCount(setInfants, n, 0, 10)} />
            <Counter label="Children (2 to 17)" value={kids.length} onChange={(n) => setKids((k) => n > k.length ? [...k, ""] : k.slice(0, Math.max(0, n)))} />
          </div>
          {errors.adults && <p className="field-error" role="alert">{errors.adults}</p>}
        </>
      )}

      {step === 1 && (
        <>
          <div className="form-grid">
            <TextField label="Lead traveller full name" autoComplete="name" value={lead.name} error={errors.name} onChange={(e) => setLead({ ...lead, name: e.target.value })} required />
            <TextField label="Email" type="email" autoComplete="email" value={lead.email} error={errors.email} onChange={(e) => setLead({ ...lead, email: e.target.value })} required />
            <TextField label="Phone number" type="tel" autoComplete="tel" value={lead.phone} error={errors.phone} onChange={(e) => setLead({ ...lead, phone: e.target.value })} required />
            <TextField label="Room preference" value={extra.room} maxLength={80} hint="Optional. For example twin or family room." onChange={(e) => setExtra({ ...extra, room: e.target.value })} />
          </div>

          {kids.length > 0 && (
            <div className="form-grid">
              {kids.map((a, i) => (
                <TextField key={i} label={`Child ${i + 1} age`} inputMode="numeric" value={a} error={errors[`kid${i}`]} onChange={(e) => setKids((k) => k.map((x, j) => (j === i ? e.target.value : x)))} />
              ))}
            </div>
          )}

          <h3>Other travellers (optional)</h3>
          <p className="small-note">Names as they appear on the passport. Do not enter passport numbers here.</p>
          {trav.map((t, i) => (
            <div className="form-grid" key={i}>
              <TextField label={`Traveller ${i + 1} name`} value={t.name} maxLength={120} onChange={(e) => setTrav((a) => a.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
              <TextField label="Age" inputMode="numeric" value={t.age} maxLength={3} onChange={(e) => setTrav((a) => a.map((x, j) => (j === i ? { ...x, age: e.target.value } : x)))} />
            </div>
          ))}
          {trav.length < Math.min(total, 30) && (
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => setTrav((a) => [...a, { name: "", age: "" }])}>
              <span>Add another traveller</span>
            </button>
          )}

          <TextArea label="Special assistance" rows={2} maxLength={600} value={extra.assistance} hint="Optional. Mobility, wheelchair or other needs." onChange={(e) => setExtra({ ...extra, assistance: e.target.value })} />
          <TextArea label="Message" rows={3} maxLength={1500} value={extra.message} onChange={(e) => setExtra({ ...extra, message: e.target.value })} />
          <Notice>Please do not enter passport numbers or upload identity documents here. We will explain a secure way to share them.</Notice>
        </>
      )}

      {step === 2 && pkg && dep && (
        <>
          <h3>Review your reservation</h3>
          <dl className="facts facts--table">
            <div><dt>Package</dt><dd>{pkg.name}</dd></div>
            <div><dt>Departure</dt><dd>{formatDate(dep.depart_date)} → {formatDate(dep.return_date)}</dd></div>
            <div><dt>Travellers</dt><dd>{adults} adult{adults === 1 ? "" : "s"}{kids.length ? `, ${kids.length} child${kids.length === 1 ? "" : "ren"}` : ""}{infants ? `, ${infants} infant${infants === 1 ? "" : "s"}` : ""}</dd></div>
            <div><dt>Lead traveller</dt><dd>{lead.name}<br />{lead.email}<br />{lead.phone}</dd></div>
            <div><dt>Estimated total</dt><dd>{quote != null ? formatNaira(quote) : "Provided in your written quotation"}</dd></div>
          </dl>
          <Notice>The final amount is confirmed in writing by our team. No payment is taken online.</Notice>
          <label className="check-row">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>I have read the <a href="/terms" target="_blank" rel="noopener">Terms and Conditions</a> and <a href="/privacy" target="_blank" rel="noopener">Privacy Policy</a>, and I understand this is a reservation request, not a confirmed booking.</span>
          </label>
          {errors.consent && <p className="field-error" role="alert">{errors.consent}</p>}
          {fail && <p className="field-error" role="alert">{fail}</p>}
        </>
      )}

      <div className="wizard-actions">
        {step > 0 && (
          <button type="button" className="btn btn--secondary" onClick={() => setStep(step - 1)} disabled={busy}><span>Back</span></button>
        )}
        {step < 2 ? (
          <button type="button" className="btn btn--primary" onClick={next}><span>Continue</span></button>
        ) : (
          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? <><span className="spinner" aria-hidden="true" /><span>Submitting…</span></> : <span>Submit Reservation</span>}
          </button>
        )}
      </div>
    </form>
  );
}

function Counter({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <div className="field-group">
      <span className="field-label">{label}</span>
      <div className="stepper stepper--field" role="group" aria-label={label}>
        <button type="button" onClick={() => onChange(value - 1)} aria-label={`Fewer ${label}`}><Icon name="minus" size={18} strokeWidth={2.4} /></button>
        <output aria-live="polite">{value}</output>
        <button type="button" onClick={() => onChange(value + 1)} aria-label={`More ${label}`}><Icon name="plus" size={18} strokeWidth={2.4} /></button>
      </div>
    </div>
  );
}

function Confirmation({ result }: { result: BookingResult }) {
  return (
    <>
      <PageHero title="Reservation Received" crumbs={[{ label: "Reserve Umrah" }]} />
      <section className="section">
        <div className="container prose-block">
          <div className="form-success" role="status">
            <Icon name="check" size={32} strokeWidth={2} />
            <h3>Thank you. Your reference is {result.reference}</h3>
            <p>Keep this reference. Our team will contact you to confirm availability, the final amount and the next steps. This is a request, not a confirmed booking.</p>
            {result.quoted_total != null && <p>Estimated total: <strong>{formatNaira(result.quoted_total)}</strong></p>}
            <Button to="/" variant="secondary">Back to Home</Button>
          </div>
        </div>
      </section>
    </>
  );
}
