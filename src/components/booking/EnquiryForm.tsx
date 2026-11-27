import { useRef, useState, type FormEvent } from "react";
import { packages } from "../../data/packages";
import { submitEnquiry } from "../../services/enquiry";
import { MAX_PILGRIMS, isEmail, isFutureOrToday, isPhone, todayISO } from "../../services/validation";
import { SelectField, TextArea, TextField } from "../ui/Fields";
import Notice from "../ui/Notice";
import { Icon } from "../Icons";

interface Props {
  defaultPackage?: string;
  defaultPilgrims?: number;
  defaultDate?: string;
}

type Errors = Partial<Record<"fullName" | "email" | "phone" | "pilgrims" | "preferredDate" | "message", string>>;

export default function EnquiryForm({ defaultPackage = "", defaultPilgrims = 1, defaultDate = "" }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "demo" | "sent">("idle");
  const [failure, setFailure] = useState("");

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    const pilgrims = Number(v("pilgrims"));

    const next: Errors = {};
    if (v("fullName").length < 2) next.fullName = "Enter your full name.";
    if (!isEmail(v("email"))) next.email = "Enter a valid email address, for example name@example.com.";
    if (!isPhone(v("phone"))) next.phone = "Enter a phone number with 7 to 20 digits. You may include +, spaces and dashes.";
    if (!Number.isInteger(pilgrims) || pilgrims < 1 || pilgrims > MAX_PILGRIMS) {
      next.pilgrims = `Enter a number from 1 to ${MAX_PILGRIMS}.`;
    }
    if (v("preferredDate") && !isFutureOrToday(v("preferredDate"))) next.preferredDate = "Choose today or a later date.";
    if (v("message").length > 1500) next.message = "Please keep your message under 1,500 characters.";

    setErrors(next);
    setFailure("");
    if (Object.keys(next).length) {
      const first = Object.keys(next)[0];
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    setStatus("sending");
    const result = await submitEnquiry({
      fullName: v("fullName"),
      email: v("email"),
      phone: v("phone"),
      packageSlug: v("packageSlug"),
      pilgrims,
      preferredDate: v("preferredDate"),
      message: v("message"),
    });
    if (result.ok) {
      setStatus(result.mode);
      formRef.current?.reset();
    } else {
      setStatus("idle");
      setFailure(result.message);
    }
  };

  if (status === "demo" || status === "sent") {
    return (
      <div className="form-success" role="status">
        <Icon name="check" size={32} strokeWidth={2} />
        <h3>{status === "sent" ? "Enquiry received" : "Demonstration only"}</h3>
        <p>
          {status === "sent"
            ? "Thank you. Our team will contact you using the details you provided. This is an enquiry, not a confirmed booking."
            : "The form works, but no server is connected yet, so nothing was sent or saved. This is not a booking."}
        </p>
        <button type="button" className="btn btn--secondary" onClick={() => setStatus("idle")}>
          <span>Send another enquiry</span>
        </button>
      </div>
    );
  }

  return (
    <form className="enquiry-form" ref={formRef} onSubmit={onSubmit} noValidate aria-label="Booking enquiry">
      <div className="form-grid">
        <TextField label="Full name" name="fullName" autoComplete="name" error={errors.fullName} required />
        <TextField label="Email" name="email" type="email" autoComplete="email" inputMode="email" error={errors.email} required />
        <TextField label="Phone number" name="phone" type="tel" autoComplete="tel" inputMode="tel" error={errors.phone} required />
        <SelectField label="Selected package" name="packageSlug" defaultValue={defaultPackage}>
          <option value="">Not sure yet</option>
          {packages.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.name}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Number of pilgrims"
          name="pilgrims"
          type="number"
          min={1}
          max={MAX_PILGRIMS}
          defaultValue={defaultPilgrims}
          error={errors.pilgrims}
          required
        />
        <TextField
          label="Preferred date"
          name="preferredDate"
          type="date"
          min={todayISO()}
          defaultValue={defaultDate}
          hint="Optional. Dates are confirmed by our team."
          error={errors.preferredDate}
        />
      </div>
      <TextArea label="Additional information" name="message" rows={4} maxLength={1600} error={errors.message} hint="Tell us about your group or any questions." />

      <Notice>Please do not enter passport numbers or upload identity documents here. We will explain a secure way to share them.</Notice>

      {failure && (
        <p className="field-error" role="alert">
          {failure}
        </p>
      )}

      <button type="submit" className="btn btn--primary btn--block" disabled={status === "sending"}>
        {status === "sending" ? (
          <>
            <span className="spinner" aria-hidden="true" />
            <span>Sending enquiry…</span>
          </>
        ) : (
          <span>Send Booking Enquiry</span>
        )}
      </button>
      <p className="small-note">Sending an enquiry does not reserve a place. A booking is confirmed only in writing.</p>
    </form>
  );
}
