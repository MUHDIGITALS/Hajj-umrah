import { useState } from "react";
import { useAuth } from "../../lib/auth";
import { useLoad } from "../../hooks/useLoad";
import { Badge, Btn, Card, DataTable, Empty, Field, LoadView, Modal, Notice, PageHeader, errMsg, fmtDateTime, label, rpc, useFeedback, type Rec } from "./kit";
import { supabase } from "../../lib/supabase";

const ROLES: [string, string][] = [["super_admin", "Super Administrator: full system control"], ["administrator", "Administrator: general business administration"], ["booking_manager", "Booking Manager: bookings, pilgrims, packages, departures"], ["customer_support", "Customer Support: enquiries, follow-ups, permitted customer records"], ["finance", "Finance: payments, financial reports, refund records"], ["content_manager", "Content Manager: pages, articles, gallery, testimonials"]];

export default function Staff() {
  const { staff: me } = useAuth();
  const { toast, confirm } = useFeedback();
  const [add, setAdd] = useState(false);
  const [sel, setSel] = useState<Rec | null>(null);
  const [state, reload] = useLoad(() => rpc<Rec[]>("list_staff"), []);
  const [perms] = useLoad(async () => { const { data, error } = await supabase.from("role_permissions").select("role,permission").order("permission"); if (error) throw error; return (data ?? []) as Rec[]; }, []);
  const update = async (s: Rec, role: string, active: boolean) => {
    if (!active && s.active && !(await confirm({ title: `Deactivate ${s.full_name}?`, text: "They will lose access to the admin area immediately.", confirmLabel: "Deactivate", danger: true }))) return;
    try { await rpc("update_staff", { p_id: s.id, p_role: role, p_active: active }); toast("Staff member updated."); setSel(null); reload(); } catch (e) { toast(errMsg(e), "bad"); }
  };
  return (
    <>
      <PageHeader title="Staff & Roles" subtitle="Roles decide what each person can do. Permissions are enforced by the database, not just by hiding menu items." actions={<Btn kind="gold" icon="plus" onClick={() => setAdd(true)}>Add staff member</Btn>} />
      <Notice tone="info">You cannot change your own role or deactivate yourself, and at least one active super administrator must always remain. Only super administrators reach this page.</Notice>
      <Card pad={false}><div className="ad-card-body">
        <LoadView state={state} retry={reload}>
          {(rows) => <DataTable rows={rows} rowKey={(r) => r.id} onRowClick={setSel} empty={<Empty title="No staff" />} cols={[
            { key: "n", header: "Name", render: (r) => <><b>{r.full_name}</b>{r.id === me?.id && " (you)"}<span className="ad-sub">{r.email}</span></> }, { key: "r", header: "Role", render: (r) => label(r.role) },
            { key: "s", header: "Status", render: (r) => <Badge status={r.active ? "published" : "archived"} text={r.active ? "Active" : "Inactive"} /> }, { key: "l", header: "Last sign-in", render: (r) => fmtDateTime(r.last_sign_in_at) }]} />}
        </LoadView>
      </div></Card>
      <h2 style={{ margin: "26px 0 12px", fontFamily: "var(--serif)", color: "var(--navy)" }}>Permissions by role</h2>
      <Card><LoadView state={perms} retry={() => undefined}>
        {(rows) => <div className="ad-stack">{ROLES.map(([r, d]) => <div key={r}><b>{d}</b><div className="ad-pill-list" style={{ marginTop: 8 }}>{rows.filter((p) => p.role === r).map((p) => <span key={p.permission} className="ad-pill">{p.permission}</span>)}</div></div>)}</div>}
      </LoadView></Card>
      {sel && <EditStaff s={sel} self={sel.id === me?.id} onClose={() => setSel(null)} onSave={update} />}
      {add && <AddStaff onClose={() => setAdd(false)} onDone={() => { setAdd(false); reload(); }} />}
    </>
  );
}

function EditStaff({ s, self, onClose, onSave }: { s: Rec; self: boolean; onClose: () => void; onSave: (s: Rec, role: string, active: boolean) => void }) {
  const [role, setRole] = useState<string>(s.role);
  const [active, setActive] = useState<boolean>(s.active);
  return (
    <Modal title={s.full_name} onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" disabled={self || (role === s.role && active === s.active)} onClick={() => onSave(s, role, active)}>Save</Btn></>}>
      {self && <Notice tone="warn">You cannot change your own role or status.</Notice>}
      <dl className="ad-facts"><div><dt>Email</dt><dd>{s.email}</dd></div><div><dt>Job title</dt><dd>{s.job_title ?? "—"}</dd></div><div><dt>Phone</dt><dd>{s.phone ?? "—"}</dd></div><div><dt>Last sign-in</dt><dd>{fmtDateTime(s.last_sign_in_at)}</dd></div></dl>
      <div className="ad-form" style={{ gridTemplateColumns: "1fr" }}>
        <Field label="Role"><select value={role} disabled={self} onChange={(e) => setRole(e.target.value)}>{ROLES.map(([r, d]) => <option key={r} value={r}>{d}</option>)}</select></Field>
        <Field label="Account status"><select value={active ? "1" : "0"} disabled={self} onChange={(e) => setActive(e.target.value === "1")}><option value="1">Active</option><option value="0">Inactive (no access)</option></select></Field>
      </div>
    </Modal>
  );
}

function AddStaff({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { toast } = useFeedback();
  const [f, setF] = useState({ email: "", name: "", role: "customer_support" });
  const [err, setErr] = useState("");
  return (
    <Modal title="Add staff member" onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" disabled={!f.email || f.name.trim().length < 2} onClick={async () => { try { await rpc("add_staff", { p_email: f.email.trim(), p_name: f.name.trim(), p_role: f.role }); toast("Staff member added."); onDone(); } catch (e) { setErr(errMsg(e)); } }}>Add</Btn></>}>
      <Notice tone="info">First create the person's login in Supabase (Authentication → Users → Add user). Then enter the same email here to give them a staff role. Creating logins from this screen needs a server-side service key, which must never be placed in the browser.</Notice>
      {err && <Notice tone="bad">{err}</Notice>}
      <div className="ad-form" style={{ gridTemplateColumns: "1fr" }}>
        <Field label="Email" required><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Full name" required><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Role"><select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>{ROLES.filter(([r]) => r !== "super_admin").map(([r, d]) => <option key={r} value={r}>{d}</option>)}</select></Field>
      </div>
    </Modal>
  );
}

export function MyProfile() {
  const { staff, session, can } = useAuth();
  const { toast } = useFeedback();
  const [f, setF] = useState({ name: staff!.full_name, phone: "", title: "" });
  const [state] = useLoad(async () => { const { data } = await supabase.from("staff_profiles").select("phone,job_title").eq("id", session!.user.id).maybeSingle(); if (data) setF((x) => ({ ...x, phone: data.phone ?? "", title: data.job_title ?? "" })); return data; }, []);
  void state;
  return (
    <>
      <PageHeader title="My profile" subtitle={`${session!.user.email} · ${label(staff!.role)}`} />
      <Card title="Details"><div className="ad-form">
        <Field label="Full name"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Job title"><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Phone"><input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
      </div><div style={{ marginTop: 16 }}><Btn kind="primary" onClick={async () => { try { await rpc("update_my_profile", { p_name: f.name, p_phone: f.phone || null, p_title: f.title || null }); toast("Profile saved. Reload to see your new name in the header."); } catch (e) { toast(errMsg(e), "bad"); } }}>Save profile</Btn></div></Card>
      <div style={{ height: 18 }} />
      <Card title="Change password"><PasswordForm /></Card>
      <p style={{ color: "var(--muted)", marginTop: 14 }}>Your role is managed by a super administrator.{can("staff.manage") ? "" : " You cannot change it yourself."}</p>
    </>
  );
}

function PasswordForm() {
  const { toast } = useFeedback();
  const [p, setP] = useState("");
  const [c, setC] = useState("");
  return (
    <div className="ad-inline">
      <Field label="New password" help="At least 10 characters."><input type="password" autoComplete="new-password" value={p} onChange={(e) => setP(e.target.value)} /></Field>
      <Field label="Confirm"><input type="password" autoComplete="new-password" value={c} onChange={(e) => setC(e.target.value)} /></Field>
      <Btn kind="primary" disabled={p.length < 10 || p !== c} onClick={async () => { const { error } = await supabase.auth.updateUser({ password: p }); if (error) toast(errMsg(error), "bad"); else { toast("Password changed."); setP(""); setC(""); } }}>Update password</Btn>
    </div>
  );
}
