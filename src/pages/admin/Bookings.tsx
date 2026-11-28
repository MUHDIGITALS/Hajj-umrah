import { useEffect, useState } from "react";
import { useAuth } from "../../lib/auth";
import { supabase } from "../../lib/supabase";
import { useLoad } from "../../hooks/useLoad";
import { useNavigate, useSearchParams } from "../../router";
import { Badge, Btn, BtnLink, Card, Check, DataTable, Empty, errMsg, Facts, Field, FilterSelect, LoadView, Modal, Notice, PageHeader, Pagination, SearchBox, Tabs, downloadCsv, fmtDate, fmtDateTime, label, money, opts, rpc, useDebounced, useFeedback, type Rec } from "./kit";
import { CommLog, Notes, printDocument } from "./Comms";
import { staffOpts, useStaffDirectory } from "./Crud";
import { Link } from "../../router";

export const BOOKING_STATUSES = ["new", "pending_review", "awaiting_payment", "payment_received", "processing", "confirmed", "completed", "cancelled"];
const PAY = [{ value: "unpaid", label: "Unpaid" }, { value: "part_paid", label: "Part paid" }, { value: "paid", label: "Paid in full" }, { value: "unquoted", label: "No quote" }];

export default function Bookings() {
  const params = useSearchParams();
  const id = params.get("id");
  if (id === "new") return <CreateBooking />;
  if (id) return <Detail id={id} />;
  return <List />;
}

function List() {
  const { can } = useAuth();
  const params = useSearchParams();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState(params.get("status") ?? "");
  const [pkg, setPkg] = useState("");
  const [pay, setPay] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(0);
  const dq = useDebounced(q);
  const size = 15;
  const [pk] = useLoad(async () => (await supabase.from("packages").select("id,name").order("name")).data ?? [], []);
  const [state, retry] = useLoad(() => rpc<{ total: number; rows: Rec[] }>("admin_bookings", { p_search: dq, p_status: status, p_package: pkg || null, p_payment: pay, p_from: from || null, p_to: to || null, p_limit: size, p_offset: page * size }), [dq, status, pkg, pay, from, to, page]);
  useEffect(() => setPage(0), [dq, status, pkg, pay, from, to]);
  const exportAll = async () => {
    const r = await rpc<{ rows: Rec[] }>("admin_bookings", { p_search: dq, p_status: status, p_package: pkg || null, p_payment: pay, p_from: from || null, p_to: to || null, p_limit: 100, p_offset: 0 });
    downloadCsv("bookings.csv", r.rows.map((b) => ({ reference: b.reference, lead: b.lead_name, email: b.email, phone: b.phone, package: b.package_name, departs: b.depart_date, travellers: b.travellers, status: b.status, quoted: b.quoted_total, paid: b.paid, payment_status: b.payment_status, created: b.created_at })));
    void supabase.rpc("log_staff_event", { p_action: "record_export", p_entity: "bookings" });
  };
  return (
    <>
      <PageHeader title="Bookings" subtitle="All Umrah reservations. Search, filter and open a booking to manage it."
        actions={<><Btn icon="download" onClick={exportAll}>Export CSV (first 100)</Btn>{can("bookings.manage") && <BtnLink to="/admin/bookings?id=new" kind="gold" icon="plus">Create booking</BtnLink>}</>} />
      <Card pad={false}><div className="ad-card-body">
        <div className="ad-toolbar">
          <SearchBox value={q} onChange={setQ} placeholder="Reference, name, email or phone" />
          <FilterSelect label="Status" value={status} onChange={setStatus} options={opts(BOOKING_STATUSES)} />
          <FilterSelect label="Package" value={pkg} onChange={setPkg} options={pk.status === "ok" ? (pk.data as Rec[]).map((p) => ({ value: p.id, label: p.name })) : []} />
          {can("payments.view") && <FilterSelect label="Payment" value={pay} onChange={setPay} options={PAY} />}
          <label className="ad-filter"><span>Departs from</span><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label className="ad-filter"><span>Departs to</span><input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        </div>
        <LoadView state={state} retry={retry}>
          {({ total, rows }) => (<>
            <DataTable rows={rows} rowKey={(r) => r.id} onRowClick={(r) => navigate(`/admin/bookings?id=${r.id}`)}
              empty={<Empty title="No bookings found" text="Change the filters, or create a booking for a customer." />}
              cols={[
                { key: "ref", header: "Reference", render: (r) => <b>{r.reference}</b> },
                { key: "lead", header: "Lead traveller", render: (r) => <>{r.lead_name}<span className="ad-sub">{r.email}</span></> },
                { key: "pkg", header: "Package", render: (r) => <>{r.package_name}<span className="ad-sub">{fmtDate(r.depart_date)}</span></> },
                { key: "trav", header: "Travellers", className: "num", render: (r) => r.travellers },
                ...(can("payments.view") ? [{ key: "tot", header: "Total", className: "num", render: (r: Rec) => (r.quoted_total != null ? money(r.quoted_total) : "TBC") }, { key: "pay", header: "Payment", render: (r: Rec) => <Badge status={r.payment_status ?? ""} text={label(r.payment_status)} /> }] : []),
                { key: "st", header: "Status", render: (r) => <Badge status={r.status} /> },
                { key: "as", header: "Assigned", render: (r) => r.assigned_name ?? "—" },
              ]} />
            <Pagination page={page} pageSize={size} total={total} onPage={setPage} />
          </>)}
        </LoadView>
      </div></Card>
    </>
  );
}

/* ---------------- create ---------------- */
function CreateBooking() {
  const navigate = useNavigate();
  const params = useSearchParams();
  const { toast } = useFeedback();
  const { can } = useAuth();
  const [pk] = useLoad(async () => (await supabase.from("packages").select("id,name,category,status").neq("status", "archived").neq("category", "visa_assistance").order("name")).data ?? [], []);
  const [f, setF] = useState<Rec>({ package_id: "", departure_id: "", lead_name: params.get("name") ?? "", email: params.get("email") ?? "", phone: params.get("phone") ?? "", adults: 1, children: 0, infants: 0, children_ages: [], room_preference: "", special_assistance: "", message: "", add_lead: true, consent: false });
  const [deps, setDeps] = useState<Rec[]>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!f.package_id) { setDeps([]); return; }
    supabase.from("package_departures").select("id,depart_date,return_date,season,capacity").eq("package_id", f.package_id).gt("depart_date", new Date().toISOString().slice(0, 10)).order("depart_date").then(({ data }) => setDeps(data ?? []));
  }, [f.package_id]);
  if (!can("bookings.manage")) return <Notice tone="warn">You do not have permission to create bookings.</Notice>;
  const set = (k: string, v: unknown) => setF((x) => ({ ...x, [k]: v }));
  const submit = async () => {
    setErr(""); setBusy(true);
    try {
      const r = await rpc<{ id: string; reference: string }>("staff_create_booking", { p: {
        package_id: f.package_id, departure_id: f.departure_id, lead_name: f.lead_name, email: f.email, phone: f.phone, adults: String(f.adults), children: String(f.children), infants: String(f.infants),
        children_ages: (f.children_ages as string[]).map((a) => Number(a)), room_preference: f.room_preference, special_assistance: f.special_assistance, message: f.message,
        add_lead_as_traveller: f.add_lead, consent_confirmed: f.consent, enquiry_id: params.get("enquiry") ?? null } });
      toast(`Booking ${r.reference} created.`);
      navigate(`/admin/bookings?id=${r.id}`);
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  const kids = Number(f.children) || 0;
  return (
    <>
      <PageHeader title="Create booking" subtitle="Record a reservation on behalf of a customer. Prices come only from management-approved package rates." back={{ to: "/admin/bookings", label: "All bookings" }} />
      {err && <Notice tone="bad">{err}</Notice>}
      <Card title="Package & departure"><div className="ad-form">
        <Field label="Package" required><select value={f.package_id} onChange={(e) => { set("package_id", e.target.value); set("departure_id", ""); }}><option value="">Choose…</option>{pk.status === "ok" && (pk.data as Rec[]).map((p) => <option key={p.id} value={p.id}>{p.name}{p.status !== "published" ? ` (${p.status})` : ""}</option>)}</select></Field>
        <Field label="Departure" required help={f.package_id && deps.length === 0 ? "This package has no upcoming departures. Add one in Umrah Packages." : undefined}>
          <select value={f.departure_id} onChange={(e) => set("departure_id", e.target.value)} disabled={!deps.length}><option value="">Choose…</option>{deps.map((d) => <option key={d.id} value={d.id}>{fmtDate(d.depart_date)} → {fmtDate(d.return_date)} ({label(d.season)})</option>)}</select></Field>
      </div></Card>
      <div style={{ height: 20 }} />
      <Card title="Lead traveller & party"><div className="ad-form">
        <Field label="Full name" required><input value={f.lead_name} onChange={(e) => set("lead_name", e.target.value)} /></Field>
        <Field label="Email" required><input type="email" value={f.email} onChange={(e) => set("email", e.target.value)} /></Field>
        <Field label="Phone" required><input value={f.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
        <Field label="Room requirements"><input value={f.room_preference} onChange={(e) => set("room_preference", e.target.value)} placeholder="e.g. Quad, family room" /></Field>
        <Field label="Adults" required><input type="number" min={1} max={20} value={f.adults} onChange={(e) => set("adults", e.target.value)} /></Field>
        <Field label="Children (2–17)"><input type="number" min={0} max={20} value={f.children} onChange={(e) => { set("children", e.target.value); set("children_ages", Array.from({ length: Number(e.target.value) || 0 }, (_, i) => (f.children_ages as string[])[i] ?? "")); }} /></Field>
        <Field label="Infants"><input type="number" min={0} max={10} value={f.infants} onChange={(e) => set("infants", e.target.value)} /></Field>
        {kids > 0 && <Field label="Children's ages" wide><div className="ad-inline">{Array.from({ length: kids }, (_, i) => <input key={i} className="ad-input" style={{ width: 80 }} type="number" min={0} max={17} aria-label={`Age of child ${i + 1}`} value={(f.children_ages as string[])[i] ?? ""} onChange={(e) => set("children_ages", (f.children_ages as string[]).map((a, k) => (k === i ? e.target.value : a)))} />)}</div></Field>}
        <Field label="Special assistance" wide><input value={f.special_assistance} onChange={(e) => set("special_assistance", e.target.value)} /></Field>
        <Field label="Message / internal context" wide><textarea rows={3} value={f.message} onChange={(e) => set("message", e.target.value)} /></Field>
        <div className="ad-field--wide"><Check checked={f.add_lead} onChange={(v) => set("add_lead", v)}>Also add the lead traveller to the pilgrim register</Check></div>
        <div className="ad-field--wide"><Check checked={f.consent} onChange={(v) => set("consent", v)}>The customer has agreed to the terms and to being contacted about this booking.</Check></div>
      </div>
        <div className="ad-page-actions" style={{ marginTop: 18 }}><Btn kind="primary" disabled={busy || !f.package_id || !f.departure_id || !f.consent} onClick={submit}>{busy ? "Creating…" : "Create booking"}</Btn></div>
      </Card>
    </>
  );
}

/* ---------------- detail ---------------- */
function Detail({ id }: { id: string }) {
  const { can } = useAuth();
  const { toast, confirm } = useFeedback();
  const staff = useStaffDirectory();
  const [tab, setTab] = useState("overview");
  const [edit, setEdit] = useState(false);
  const [state, reload] = useLoad(async () => {
    const [b, t, h, p, d] = await Promise.all([
      supabase.from("bookings").select("*, packages(name,category), package_departures(depart_date,return_date,season,airline)").eq("id", id).single(),
      supabase.from("booking_travellers").select("*").eq("booking_id", id).order("created_at"),
      supabase.from("booking_status_history").select("*").eq("booking_id", id).order("changed_at", { ascending: false }),
      can("payments.view") ? supabase.from("payments").select("*").eq("booking_id", id).order("created_at", { ascending: false }) : Promise.resolve({ data: [] as Rec[], error: null }),
      can("documents.view") ? supabase.from("documents").select("id,doc_type,file_name,status,created_at").eq("booking_id", id).order("created_at", { ascending: false }) : Promise.resolve({ data: [] as Rec[], error: null }),
    ]);
    if (b.error) throw b.error;
    return { b: b.data as Rec, trav: (t.data ?? []) as Rec[], hist: (h.data ?? []) as Rec[], pays: (p.data ?? []) as Rec[], docs: (d.data ?? []) as Rec[] };
  }, [id]);
  const [status, setStatus] = useState("");
  const [reason, setReason] = useState("");

  return (
    <LoadView state={state} retry={reload}>
      {({ b, trav, hist, pays, docs }) => {
        const closed = b.status === "cancelled" || b.status === "completed";
        const paid = pays.filter((p) => p.status === "successful").reduce((a, p) => a + Number(p.amount), 0);
        const balance = b.quoted_total != null ? Number(b.quoted_total) - paid : null;
        const who = (uid: string | null) => staff.find((s) => s.id === uid)?.full_name ?? "—";
        const doPrint = () => printDocument(["confirmed", "completed"].includes(b.status) ? `Booking confirmation ${b.reference}` : `Booking summary ${b.reference}`, [
          ["Reference", b.reference], ["Status", label(b.status)], ["Lead traveller", b.lead_name], ["Email", b.email], ["Phone", b.phone], ["Package", b.packages?.name],
          ["Departure", b.package_departures ? fmtDate(b.package_departures.depart_date) : ""], ["Return", b.package_departures ? fmtDate(b.package_departures.return_date) : ""],
          ["Travellers", `${b.adults} adult(s), ${b.children} child(ren), ${b.infants} infant(s)`], ["Named travellers", trav.map((t) => t.full_name).join(", ")], ["Room requirements", b.room_preference],
          ["Quoted total", b.quoted_total != null && can("payments.view") ? money(b.quoted_total) : ""], ["Verified payments", can("payments.view") ? money(paid) : ""], ["Balance", balance != null && can("payments.view") ? money(balance) : ""],
        ], "This document summarises the booking record held by Wetravels Nusuk Services Limited. Visa processing and approval remain subject to the relevant authorities.");
        const changeStatus = async () => {
          if (b.status !== "cancelled" && status === "cancelled" && !(await confirm({ title: "Cancel this booking?", text: "Cancelled bookings cannot be re-opened.", confirmLabel: "Cancel booking", danger: true }))) return;
          try { await rpc("set_booking_status", { p_booking: id, p_status: status, p_note: reason || null }); toast("Status updated."); setStatus(""); setReason(""); reload(); }
          catch (e) { toast(errMsg(e), "bad"); }
        };
        return (
          <>
            <PageHeader title={b.reference} subtitle={`${b.lead_name} · ${b.packages?.name ?? ""}`} back={{ to: "/admin/bookings", label: "All bookings" }}
              actions={<><Badge status={b.status} /><Btn icon="print" onClick={doPrint}>Print / confirmation</Btn>{can("bookings.manage") && <Btn icon="edit" onClick={() => setEdit(true)}>Edit details</Btn>}</>} />
            <Tabs active={tab} onChange={setTab} tabs={[{ id: "overview", label: "Overview" }, { id: "travellers", label: "Travellers", count: trav.length }, ...(can("payments.view") ? [{ id: "payments", label: "Payments", count: pays.length }] : []), ...(can("documents.view") ? [{ id: "documents", label: "Documents", count: docs.length }] : []), { id: "comms", label: "Communication" }, { id: "notes", label: "Staff notes" }, { id: "history", label: "History", count: hist.length }]} />

            {tab === "overview" && (
              <div className="ad-grid2e" style={{ marginTop: 0 }}>
                <Card title="Booking">
                  <Facts items={[["Lead traveller", <>{b.lead_name}<br /><a href={`mailto:${b.email}`}>{b.email}</a> · <a href={`tel:${b.phone}`}>{b.phone}</a></>], ["Package", b.packages?.name], ["Travel dates", b.package_departures ? `${fmtDate(b.package_departures.depart_date)} → ${fmtDate(b.package_departures.return_date)}` : "—"],
                    ["Airline", b.package_departures?.airline], ["Pilgrims", `${b.adults} adults, ${b.children} children${b.children_ages?.length ? ` (ages ${b.children_ages.join(", ")})` : ""}, ${b.infants} infants`],
                    ["Room requirements", b.room_preference], ["Special assistance", b.special_assistance], ["Customer message", b.message], ["Created", fmtDateTime(b.created_at)], ["Cancellation reason", b.cancellation_reason]]} />
                </Card>
                <div className="ad-stack">
                  {can("payments.view") && <Card title="Payment summary">
                    <div className="ad-kv"><span>Quoted total</span><b>{b.quoted_total != null ? money(b.quoted_total) : "Not quoted"}</b></div>
                    <div className="ad-kv"><span>Verified payments</span><b>{money(paid)}</b></div>
                    <div className="ad-kv"><span>Balance</span><b>{balance != null ? money(balance) : "—"}</b></div>
                    <div style={{ marginTop: 12 }}><BtnLink to={`/admin/payments?record=1&booking=${id}`} icon="card" size="sm">Record payment</BtnLink></div>
                  </Card>}
                  {can("bookings.manage") && <Card title="Workflow">
                    <Field label="Assigned to"><select value={b.assigned_to ?? ""} onChange={async (e) => { const { error } = await supabase.from("bookings").update({ assigned_to: e.target.value || null }).eq("id", id); if (error) toast(errMsg(error), "bad"); else { toast("Assignment saved."); reload(); } }}>
                      <option value="">Unassigned</option>{staffOpts(staff).map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></Field>
                    {!closed && <div style={{ marginTop: 14 }}>
                      <div className="ad-inline">
                        <Field label="Change status"><select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Choose status</option>{BOOKING_STATUSES.filter((s) => s !== b.status).map((s) => <option key={s} value={s}>{label(s)}</option>)}</select></Field>
                        <Field label={status === "cancelled" ? "Reason (required)" : "Note (optional)"}><input value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} /></Field>
                        <Btn kind="primary" disabled={!status || (status === "cancelled" && reason.trim().length < 3)} onClick={changeStatus}>Update</Btn>
                      </div></div>}
                    {closed && <p style={{ color: "var(--muted)" }}>This booking is {b.status} and its status can no longer be changed.</p>}
                  </Card>}
                </div>
              </div>
            )}
            {tab === "travellers" && <TravellerTab bookingId={id} trav={trav} reload={reload} />}
            {tab === "payments" && <Card title="Payments"><DataTable rows={pays} rowKey={(r) => r.id} empty={<Empty title="No payments recorded" />} cols={[
              { key: "d", header: "Date", render: (r) => fmtDate(r.paid_at) }, { key: "r", header: "Reference", render: (r) => r.reference_note }, { key: "a", header: "Amount", className: "num", render: (r) => money(r.amount) }, { key: "s", header: "Status", render: (r) => <Badge status={r.status} /> }, { key: "by", header: "Recorded by", render: (r) => who(r.recorded_by) }]} /></Card>}
            {tab === "documents" && <Card title="Travel documents" actions={<Link to={`/admin/documents?booking=${id}`}>Open documents →</Link>}><DataTable rows={docs} rowKey={(r) => r.id} empty={<Empty title="No documents uploaded" />} cols={[
              { key: "t", header: "Type", render: (r) => label(r.doc_type) }, { key: "f", header: "File", render: (r) => r.file_name }, { key: "s", header: "Status", render: (r) => <Badge status={r.status} /> }, { key: "d", header: "Uploaded", render: (r) => fmtDateTime(r.created_at) }]} /></Card>}
            {tab === "comms" && <Card title="Communication history"><CommLog entity="booking" entityId={id} /></Card>}
            {tab === "notes" && <Card title="Internal staff notes"><Notes table="booking_notes" fk="booking_id" id={id} canAdd={can("bookings.manage")} /></Card>}
            {tab === "history" && <Card title="Booking history"><ul className="ad-list">{hist.map((h) => <li key={h.id}><span>{h.from_status ? `${label(h.from_status)} → ` : ""}<b>{label(h.to_status)}</b></span><span className="ad-when">{who(h.changed_by)} · {fmtDateTime(h.changed_at)}</span>{h.note && <span className="ad-note">{h.note}</span>}</li>)}</ul></Card>}
            {edit && <EditBooking b={b} onClose={() => setEdit(false)} onSaved={() => { setEdit(false); toast("Booking saved."); reload(); }} />}
          </>
        );
      }}
    </LoadView>
  );
}

function EditBooking({ b, onClose, onSaved }: { b: Rec; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState<Rec>({ lead_name: b.lead_name, email: b.email, phone: b.phone, room_preference: b.room_preference ?? "", special_assistance: b.special_assistance ?? "", quoted_total: b.quoted_total ?? "" });
  const [err, setErr] = useState("");
  const save = async () => {
    const { error } = await supabase.from("bookings").update({ lead_name: f.lead_name.trim(), email: f.email.trim().toLowerCase(), phone: f.phone.trim(), room_preference: f.room_preference || null, special_assistance: f.special_assistance || null, quoted_total: f.quoted_total === "" ? null : Number(f.quoted_total) }).eq("id", b.id);
    if (error) setErr(errMsg(error)); else onSaved();
  };
  return (
    <Modal title="Edit booking details" onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" onClick={save}>Save</Btn></>}>
      {err && <Notice tone="bad">{err}</Notice>}
      <div className="ad-form">
        <Field label="Lead name"><input value={f.lead_name} onChange={(e) => setF({ ...f, lead_name: e.target.value })} /></Field>
        <Field label="Email"><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Phone"><input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="Room requirements"><input value={f.room_preference} onChange={(e) => setF({ ...f, room_preference: e.target.value })} /></Field>
        <Field label="Special assistance" wide><input value={f.special_assistance} onChange={(e) => setF({ ...f, special_assistance: e.target.value })} /></Field>
        <Field label="Quoted total (NGN)" wide help="Use only a total that management has approved."><input type="number" min={0} value={f.quoted_total} onChange={(e) => setF({ ...f, quoted_total: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}

function TravellerTab({ bookingId, trav, reload }: { bookingId: string; trav: Rec[]; reload: () => void }) {
  const { can } = useAuth();
  const { toast } = useFeedback();
  const [n, setN] = useState({ full_name: "", traveller_type: "adult", age: "" });
  const mayEdit = can("bookings.manage") || can("pilgrims.manage");
  return (
    <Card title="Travellers on this booking" actions={<Link to={`/admin/pilgrims?booking=${bookingId}`}>Open pilgrim records →</Link>}>
      <DataTable rows={trav} rowKey={(r) => r.id} empty={<Empty title="No named travellers yet" text="Add the people travelling on this booking." />} cols={[
        { key: "n", header: "Name", render: (r) => <>{r.full_name}{r.is_lead && <> <Badge status="info" text="lead" /></>}</> }, { key: "t", header: "Type", render: (r) => r.traveller_type }, { key: "a", header: "Age", render: (r) => r.age ?? "—" }, { key: "d", header: "Documents", render: (r) => <Badge status={r.doc_status} /> }]} />
      {mayEdit && (
        <div className="ad-inline" style={{ marginTop: 14 }}>
          <Field label="Full name"><input value={n.full_name} onChange={(e) => setN({ ...n, full_name: e.target.value })} /></Field>
          <Field label="Type"><select value={n.traveller_type} onChange={(e) => setN({ ...n, traveller_type: e.target.value })}><option>adult</option><option>child</option><option>infant</option></select></Field>
          <Field label="Age"><input type="number" min={0} max={120} value={n.age} onChange={(e) => setN({ ...n, age: e.target.value })} /></Field>
          <Btn kind="primary" icon="plus" disabled={n.full_name.trim().length < 2} onClick={async () => {
            const { error } = await supabase.from("booking_travellers").insert({ booking_id: bookingId, full_name: n.full_name.trim(), traveller_type: n.traveller_type, age: n.age === "" ? null : Number(n.age) });
            if (error) toast(errMsg(error), "bad"); else { toast("Traveller added."); setN({ full_name: "", traveller_type: "adult", age: "" }); reload(); }
          }}>Add traveller</Btn>
        </div>)}
    </Card>
  );
}
