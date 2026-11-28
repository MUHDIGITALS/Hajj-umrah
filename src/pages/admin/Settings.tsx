import { useEffect, useState } from "react";
import { useAuth } from "../../lib/auth";
import { supabase } from "../../lib/supabase";
import { useLoad } from "../../hooks/useLoad";
import { Link } from "../../router";
import { Badge, Btn, Card, Facts, Field, LoadView, Notice, PageHeader, Tabs, errMsg, useFeedback, type Rec } from "./kit";

export default function Settings() {
  const { can } = useAuth();
  const { toast } = useFeedback();
  const manage = can("settings.manage");
  const [tab, setTab] = useState("company");
  const [state, reload] = useLoad(async () => {
    const { data, error } = await supabase.from("app_settings").select("*");
    if (error) throw error;
    return Object.fromEntries((data ?? []).map((r) => [r.key, r.value])) as Record<string, Rec>;
  }, []);
  const [contact] = useLoad(async () => (await supabase.from("site_content").select("value,status").eq("key", "contact").maybeSingle()).data as Rec | null, []);
  return (
    <>
      <PageHeader title="Settings" subtitle="Company details and the status of external connections. Secret keys are never stored or shown here." />
      <Tabs active={tab} onChange={setTab} tabs={[["company", "Company"], ["booking", "Bookings & currency"], ["notify", "Notifications & email"], ["payments", "Payments"], ["storage", "Document storage"], ["security", "Staff & security"]].map(([id, l]) => ({ id, label: l }))} />
      <LoadView state={state} retry={reload}>
        {(s) => (<>
          {tab === "company" && <CompanyForm initial={s.company_profile ?? {}} manage={manage} onSaved={() => { toast("Company profile saved."); reload(); }}
            contact={contact.status === "ok" ? contact.data : null} />}
          {tab === "booking" && <Card title="Bookings & currency">
            <Facts items={[["Currency", "Nigerian Naira (NGN), fixed in the database for packages, bookings and payments"], ["Booking reference format", "WNS-YYMM-XXXXXX, generated automatically"], ["Statuses", "New → Pending review → Awaiting payment → Payment received → Processing → Confirmed → Completed (or Cancelled)"],
              ["Seat control", "A departure with a capacity blocks bookings once seats run out"], ["Customer accounts", "Not required. Customers book without an account."], ["Hajj", "Interest registration only. No Hajj booking or payment flow exists."]]} />
            <p style={{ color: "var(--muted)" }}>These rules are enforced in the database so they cannot be bypassed from the browser. Ask your developer to change them.</p>
          </Card>}
          {tab === "notify" && <NotifyForm initial={s.notification_settings ?? {}} manage={manage} onSaved={() => { toast("Saved."); reload(); }} />}
          {tab === "payments" && <Card title="Payment provider">
            <Facts items={[["Online payments", <Badge status="mute" text="Not configured" />], ["Provider", "None selected by the client yet"], ["Bank transfers", <Badge status="ok" text="Manual recording and verification available" />]]} />
            <Notice tone="warn">No payment gateway has been chosen, so no real or simulated card transaction can happen. Once management approves a provider, its secret keys go in server environment variables, never in the browser, and a developer connects it.</Notice>
          </Card>}
          {tab === "storage" && <Card title="Document storage"><Facts items={[["Bucket", "travel-documents (private)"], ["Public access", <Badge status="ok" text="Off: files open only through 60-second signed links" />], ["Allowed types", "PDF, JPG, PNG, WebP"], ["Maximum size", "10 MB per file"], ["Passport scans", "Readable only by roles with passport access"], ["Access logging", "Every view and download is written to the activity log"]]} /></Card>}
          {tab === "security" && <Card title="Staff & security">
            <Facts items={[["Roles & permissions", <Link to="/admin/staff">Manage staff and roles</Link>], ["Database protection", "Row Level Security is on for every table; permissions are checked by the database"], ["Self-promotion", "Staff cannot change their own role"], ["Audit trail", <Link to="/admin/activity">Open the activity log</Link>], ["Sign-in events", "Recorded once per browser session"]]} />
            <Notice tone="info">Recommended in Supabase → Authentication: turn on leaked-password protection, require a minimum password length of 10, and enable multi-factor authentication for administrators.</Notice>
            <Notice tone="info"><b>Environment variables:</b> VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (public, safe for the browser). Never put the Supabase service_role key, payment keys or email keys in any VITE_ variable.</Notice>
          </Card>}
        </>)}
      </LoadView>
    </>
  );
}

function save(key: string, value: Rec) { return supabase.from("app_settings").upsert({ key, value }); }

function CompanyForm({ initial, manage, onSaved, contact }: { initial: Rec; manage: boolean; onSaved: () => void; contact: Rec | null }) {
  const { toast } = useFeedback();
  const [f, setF] = useState<Rec>(initial);
  useEffect(() => setF(initial), [initial]);
  return (
    <div className="ad-stack">
      <Card title="Company profile"><fieldset disabled={!manage} style={{ border: 0, padding: 0, margin: 0 }}><div className="ad-form">
        <Field label="Company name"><input value={f.name ?? ""} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Tagline"><input value={f.tagline ?? ""} onChange={(e) => setF({ ...f, tagline: e.target.value })} /></Field>
        <Field label="Registration number"><input value={f.registration_number ?? ""} onChange={(e) => setF({ ...f, registration_number: e.target.value })} /></Field>
        <Field label="Website"><input value={f.website ?? ""} onChange={(e) => setF({ ...f, website: e.target.value })} /></Field>
      </div></fieldset>
        {manage && <div style={{ marginTop: 16 }}><Btn kind="primary" onClick={async () => { const { error } = await save("company_profile", f); if (error) toast(errMsg(error), "bad"); else onSaved(); }}>Save company profile</Btn></div>}</Card>
      <Card title="Official contact details & address">
        <p>Contact details and the address are edited once, in Website Pages → Contact, so the website and the admin never disagree.</p>
        {contact ? <Badge status={contact.status} text={`Currently ${contact.status}`} /> : null} <Link to="/admin/pages">Edit in Website Pages →</Link>
      </Card>
    </div>
  );
}

function NotifyForm({ initial, manage, onSaved }: { initial: Rec; manage: boolean; onSaved: () => void }) {
  const { toast } = useFeedback();
  const [from, setFrom] = useState<string>(initial.from_address ?? "");
  return (
    <Card title="Notifications & email">
      <Facts items={[["In-app notifications", <Badge status="ok" text="Active" />], ["Email notifications", <Badge status="mute" text="Not connected" />], ["WhatsApp messaging", <Badge status="mute" text="Not connected" />]]} />
      <Notice tone="warn">Email and WhatsApp are prepared but switched off. Staff preferences are stored. The system does not claim to send customer messages: communication logs only record what staff did. Connecting a provider needs a developer to add its keys as server-side secrets and an Edge Function.</Notice>
      <Field label="Sender address to use when email is connected"><input type="email" value={from} disabled={!manage} onChange={(e) => setFrom(e.target.value)} placeholder="bookings@yourdomain" /></Field>
      {manage && <div style={{ marginTop: 14 }}><Btn kind="primary" onClick={async () => { const { error } = await save("notification_settings", { ...initial, from_address: from }); if (error) toast(errMsg(error), "bad"); else onSaved(); }}>Save</Btn></div>}
    </Card>
  );
}
