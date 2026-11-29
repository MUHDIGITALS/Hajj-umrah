import { useRef, useState, type FormEvent } from "react";
import { submitEnquiry, type EnquiryInput } from "../../services/api";
import { friendlyError } from "../../lib/supabase";
import { isEmail, isPhone } from "../../services/validation";
import { SelectField, TextArea, TextField } from "../ui/Fields";
import { Icon } from "../Icons";

interface Props {
  kind: EnquiryInput["kind"];
  /** Show pilgrim count + preferred contact (Hajj interest). */
  hajj?: boolean;
  /** Extra detail fields stored in `details` (e.g. travel month for visa). */
  detailFields?: { name: string; label: string; type?: string; hint?: string; placeholder?: string }[];
  subject?: string;
  submitLabel?: string;
  successTitle?: string;
}

export default function EnquiryForm({ kind, hajj, detailFields = [], subject, submitLabel = "Send Enquiry", successTitle = "Enquiry received" }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [failure, setFailure] = useState("");

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    const next: Record<string, string> = {};
    if (v("full_name").length < 2) next.full_name = "Enter your full name.";
    if (!isEmail(v("email"))) next.email = "Enter a valid email address, for example name@example.com.";
    if (v("phone") ? !isPhone(v("phone")) : hajj) next.phone = "Enter a phone number with 7 to 20 digits.";
    const pil = Number(v("pilgrims"));
    if (hajj && (!Number.isInteger(pil) || pil < 1 || pil > 100)) next.pilgrims = "Enter a number from 1 to 100.";
    if (hajj && !v("preferred_contact")) next.preferred_contact = "Choose how we should contact you.";
    if (v("message").length > 3000) next.message = "Please keep your message under 3,000 characters.";
    if (!f.get("consent")) next.consent = "Please tick the box so we can contact you.";
    setErrors(next);
    setFailure("");
    if (Object.keys(next).length) {
      formRef.current?.querySelector<HTMLElement>(`[name="${Object.keys(next)[0]}"]`)?.focus();
      return;
    }

    const details: Record<string, string> = {};
    for (const d of detailFields) if (v(d.name)) details[d.name] = v(d.name);

    setBusy(true);
    try {
      await submitEnquiry({
        kind,
        full_name: v("full_name"),
        email: v("email"),
        phone: v("phone") || undefined,
        pilgrims: hajj ? pil : undefined,
        preferred_contact: (v("preferred_contact") as EnquiryInput["preferred_contact"]) || undefined,
        subject: subject ?? (v("subject") || undefined),
        message: v("message") || undefined,
        details,
        consent_contact: true,
      });
      setSent(true);
      formRef.current?.reset();
    } catch (err) {
      setFailure(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div className="form-success" role="status">
        <Icon name="check" size={32} strokeWidth={2} />
        <h3>{successTitle}</h3>
        <p>Thank you. Our team will contact you using the details you provided. This is an enquiry, not a confirmed booking.</p>
        <button type="button" className="btn btn--secondary" onClick={() => setSent(false)}><span>Send another enquiry</span></button>
      </div>
    );
  }

  return (
    <form className="enquiry-form" ref={formRef} onSubmit={onSubmit} noValidate aria-label="Enquiry">
      <div className="form-grid">
        <TextField label="Full name" name="full_name" placeholder="Your full name" autoComplete="name" error={errors.full_name} required />
        <TextField label="Email" name="email" placeholder="name@example.com" type="email" autoComplete="email" inputMode="email" error={errors.email} required />
        <TextField label="Phone number" name="phone" placeholder="+234 …" type="tel" autoComplete="tel" inputMode="tel" error={errors.phone} required={hajj} hint={hajj ? undefined : "Optional"} />
        {hajj && (
          <>
            <TextField label="Number of pilgrims" name="pilgrims" type="number" min={1} max={100} defaultValue={1} error={errors.pilgrims} required />
            <SelectField label="Preferred contact method" name="preferred_contact" error={errors.preferred_contact} defaultValue="">
              <option value="">Choose one</option>
              <option value="phone">Phone call</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="email">Email</option>
            </SelectField>
          </>
        )}
        {detailFields.map((d) => (
          <TextField key={d.name} label={d.label} name={d.name} type={d.type} maxLength={300} hint={d.hint} placeholder={d.placeholder} />
        ))}
      </div>
      <TextArea label="Message" name="message" rows={5} placeholder="Tell us what you are planning, such as the month you would like to travel and how many people will be going." maxLength={3000} error={errors.message} />
      <label className="check-row">
        <input type="checkbox" name="consent" />
        <span>I agree that Wetravels Nusuk Services may contact me about this enquiry. See the <a href="/privacy" target="_blank" rel="noopener">Privacy Policy</a>.</span>
      </label>
      {errors.consent && <p className="field-error" role="alert">{errors.consent}</p>}
      {failure && <p className="field-error" role="alert">{failure}</p>}
      <button type="submit" className="btn btn--primary btn--block" disabled={busy}>
        {busy ? <><span className="spinner" aria-hidden="true" /><span>Sending…</span></> : <span>{submitLabel}</span>}
      </button>
    </form>
  );
}
