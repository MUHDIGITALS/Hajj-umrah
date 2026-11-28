import { useEffect, useState } from "react";
import { useAuth } from "../../lib/auth";
import { supabase } from "../../lib/supabase";
import { useLoad } from "../../hooks/useLoad";
import { useSearchParams } from "../../router";
import { Badge, Btn, Card, DataTable, Empty, errMsg, Field, FilterSelect, LoadView, Modal, Notice, PageHeader, Pagination, SearchBox, Tabs, downloadCsv, fmtDate, label, opts, rpc, useDebounced, useFeedback, type Rec } from "./kit";
import { BookingPicker } from "./Crud";
import { CommLog } from "./Comms";

const DOC = ["not_started", "requested", "received", "verified", "issue"];

export default function Pilgrims() {
  const { can } = useAuth();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("search") ?? "");
  const [dep, setDep] = useState("");
  const [grp, setGrp] = useState("");
  const [doc, setDoc] = useState("");
  const [page, setPage] = useState(0);
  const [sel, setSel] = useState<Rec | "new" | null>(params.get("new") ? "new" : null);
  const booking = params.get("booking");
  const dq = useDebounced(q);
  const size = 15;
  const mayEdit = can("pilgrims.manage") || can("bookings.manage");
  const [deps] = useLoad(async () => (await supabase.from("package_departures").select("id,depart_date,packages(name)").order("depart_date", { ascending: false }).limit(100)).data ?? [], []);
  const [state, reload] = useLoad(() => rpc<{ total: number; rows: Rec[] }>("admin_pilgrims", { p_search: dq, p_departure: dep || null, p_group: grp, p_booking: booking, p_doc_status: doc, p_limit: size, p_offset: page * size }), [dq, dep, grp, doc, page, booking]);
  useEffect(() => setPage(0), [dq, dep, grp, doc]);
  const exportCsv = async () => {
    const r = await rpc<{ rows: Rec[] }>("admin_pilgrims", { p_search: dq, p_departure: dep || null, p_group: grp, p_booking: booking, p_doc_status: doc, p_limit: 100, p_offset: 0 });
    // passport details are never part of exports
    downloadCsv("pilgrims.csv", r.rows.map((p) => ({ name: p.full_name, type: p.traveller_type, age: p.age, booking: p.reference, package: p.package_name, departs: p.depart_date, group: p.travel_group, documents: p.doc_status, phone: p.phone, email: p.email, assistance: p.special_assistance })));
    void supabase.rpc("log_staff_event", { p_action: "record_export", p_entity: "pilgrims" });
  };
  return (
    <>
      <PageHeader title="Pilgrims" subtitle="Everyone travelling, grouped by booking and departure. Passport details are held separately with stronger access controls."
        actions={<><Btn icon="download" onClick={exportCsv}>Export CSV (no passport data)</Btn>{mayEdit && <Btn kind="gold" icon="plus" onClick={() => setSel("new")}>Register pilgrim</Btn>}</>} />
      {booking && <Notice tone="info">Showing pilgrims for one booking. <a href="/admin/pilgrims">Show all</a></Notice>}
      <Card pad={false}><div className="ad-card-body">
        <div className="ad-toolbar">
          <SearchBox value={q} onChange={setQ} placeholder="Name, booking reference, phone or email" />
          <FilterSelect label="Departure" value={dep} onChange={setDep} options={deps.status === "ok" ? (deps.data as Rec[]).map((d) => ({ value: d.id, label: `${fmtDate(d.depart_date)} · ${d.packages?.name ?? ""}` })) : []} />
          <label className="ad-filter"><span>Travel group</span><input value={grp} onChange={(e) => setGrp(e.target.value)} placeholder="Exact group name" /></label>
          <FilterSelect label="Documents" value={doc} onChange={setDoc} options={opts(DOC)} />
        </div>
        <LoadView state={state} retry={reload}>
          {({ total, rows }) => (<>
            <DataTable rows={rows} rowKey={(r) => r.id} onRowClick={setSel} empty={<Empty title="No pilgrims found" text="Pilgrims appear here once travellers are added to bookings." />} cols={[
              { key: "n", header: "Name", render: (r) => <>{r.full_name}{r.is_lead && <> <Badge status="info" text="lead" /></>}<span className="ad-sub">{r.traveller_type}{r.age != null ? `, ${r.age}` : ""}</span></> },
              { key: "b", header: "Booking", render: (r) => <>{r.reference}<span className="ad-sub">{r.package_name}</span></> },
              { key: "d", header: "Departs", render: (r) => fmtDate(r.depart_date) },
              { key: "g", header: "Group", render: (r) => r.travel_group ?? "—" },
              { key: "doc", header: "Documents", render: (r) => <Badge status={r.doc_status} /> },
              { key: "a", header: "Assistance", render: (r) => r.special_assistance ?? "—" }]} />
            <Pagination page={page} pageSize={size} total={total} onPage={setPage} />
          </>)}
        </LoadView>
      </div></Card>
      {sel && <PilgrimModal p={sel === "new" ? null : sel} mayEdit={mayEdit} defaultBooking={booking} onClose={() => setSel(null)} onSaved={() => { setSel(null); reload(); }} />}
    </>
  );
}

function PilgrimModal({ p, mayEdit, defaultBooking, onClose, onSaved }: { p: Rec | null; mayEdit: boolean; defaultBooking: string | null; onClose: () => void; onSaved: () => void }) {
  const { can } = useAuth();
  const { toast } = useFeedback();
  const [tab, setTab] = useState("profile");
  const [f, setF] = useState<Rec>({ full_name: p?.full_name ?? "", traveller_type: p?.traveller_type ?? "adult", age: p?.age ?? "", phone: p?.phone ?? "", email: p?.email ?? "", nationality: p?.nationality ?? "", travel_group: p?.travel_group ?? "", special_assistance: p?.special_assistance ?? "", emergency_name: p?.emergency_name ?? "", emergency_phone: p?.emergency_phone ?? "", doc_status: p?.doc_status ?? "not_started", staff_notes: p?.staff_notes ?? "", booking_id: p?.booking_id ?? defaultBooking });
  const [err, setErr] = useState("");
  const set = (k: string, v: unknown) => setF((x) => ({ ...x, [k]: v }));
  const save = async () => {
    setErr("");
    if (f.full_name.trim().length < 2) return setErr("Enter the pilgrim's full name.");
    if (!f.booking_id) return setErr("Link the pilgrim to a booking.");
    const row = { booking_id: f.booking_id, full_name: f.full_name.trim(), traveller_type: f.traveller_type, age: f.age === "" ? null : Number(f.age), phone: f.phone || null, email: f.email || null, nationality: f.nationality || null, travel_group: f.travel_group.trim() || null, special_assistance: f.special_assistance || null, emergency_name: f.emergency_name || null, emergency_phone: f.emergency_phone || null, doc_status: f.doc_status, staff_notes: f.staff_notes || null };
    const { error } = p ? await supabase.from("booking_travellers").update(row).eq("id", p.id) : await supabase.from("booking_travellers").insert(row);
    if (error) return setErr(errMsg(error));
    toast("Pilgrim saved."); onSaved();
  };
  return (
    <Modal wide title={p ? p.full_name : "Register pilgrim"} onClose={onClose} footer={<><Btn onClick={onClose}>Close</Btn>{mayEdit && tab === "profile" && <Btn kind="primary" onClick={save}>Save</Btn>}</>}>
      {p && <Tabs active={tab} onChange={setTab} tabs={[{ id: "profile", label: "Profile" }, ...(can("pilgrims.sensitive") ? [{ id: "passport", label: "Passport" }] : []), { id: "comms", label: "Communication" }]} />}
      {tab === "profile" && (<>
        {err && <Notice tone="bad">{err}</Notice>}
        <fieldset disabled={!mayEdit} style={{ border: 0, padding: 0, margin: 0 }}><div className="ad-form">
          <div className="ad-field--wide">{p ? <p style={{ margin: 0 }}>Booking <b>{p.reference}</b> · {p.package_name} · {fmtDate(p.depart_date)}</p> : <BookingPicker value={f.booking_id} onChange={(v) => set("booking_id", v)} />}</div>
          <Field label="Full name" required><input value={f.full_name} onChange={(e) => set("full_name", e.target.value)} /></Field>
          <Field label="Traveller type"><select value={f.traveller_type} onChange={(e) => set("traveller_type", e.target.value)}><option>adult</option><option>child</option><option>infant</option></select></Field>
          <Field label="Age"><input type="number" min={0} max={120} value={f.age} onChange={(e) => set("age", e.target.value)} /></Field>
          <Field label="Nationality"><input value={f.nationality} onChange={(e) => set("nationality", e.target.value)} /></Field>
          <Field label="Phone"><input value={f.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
          <Field label="Email"><input type="email" value={f.email} onChange={(e) => set("email", e.target.value)} /></Field>
          <Field label="Travel group" help="Use the same name for people travelling together."><input value={f.travel_group} onChange={(e) => set("travel_group", e.target.value)} /></Field>
          <Field label="Travel-document status"><select value={f.doc_status} onChange={(e) => set("doc_status", e.target.value)}>{DOC.map((d) => <option key={d} value={d}>{label(d)}</option>)}</select></Field>
          <Field label="Emergency contact name"><input value={f.emergency_name} onChange={(e) => set("emergency_name", e.target.value)} /></Field>
          <Field label="Emergency contact phone"><input value={f.emergency_phone} onChange={(e) => set("emergency_phone", e.target.value)} /></Field>
          <Field label="Special assistance requirements" wide><input value={f.special_assistance} onChange={(e) => set("special_assistance", e.target.value)} /></Field>
          <Field label="Staff notes" wide><textarea rows={3} value={f.staff_notes} onChange={(e) => set("staff_notes", e.target.value)} /></Field>
        </div></fieldset>
      </>)}
      {tab === "passport" && p && <Passport id={p.id} mayEdit={can("pilgrims.sensitive")} />}
      {tab === "comms" && p && <CommLog entity="pilgrim" entityId={p.id} />}
    </Modal>
  );
}

function Passport({ id }: { id: string; mayEdit: boolean }) {
  const { toast } = useFeedback();
  const [data, setData] = useState<Rec | null | undefined>(undefined);
  const [shown, setShown] = useState(false);
  const [f, setF] = useState<Rec>({ passport_number: "", passport_expiry: "", issuing_country: "", date_of_birth: "" });
  const [editing, setEditing] = useState(false);
  const reveal = async () => {
    try {
      const r = await rpc<Rec | null>("get_passport", { p_traveller: id });
      setData(r); setShown(true);
      setF({ passport_number: r?.passport_number ?? "", passport_expiry: r?.passport_expiry ?? "", issuing_country: r?.issuing_country ?? "", date_of_birth: r?.date_of_birth ?? "" });
    } catch (e) { toast(errMsg(e), "bad"); }
  };
  const save = async () => {
    try {
      await rpc("set_passport", { p_traveller: id, p_number: f.passport_number, p_expiry: f.passport_expiry || null, p_country: f.issuing_country, p_dob: f.date_of_birth || null });
      toast("Passport details saved."); setEditing(false); reveal();
    } catch (e) { toast(errMsg(e), "bad"); }
  };
  return (
    <div>
      <Notice tone="warn">Passport details are sensitive. Viewing and changing them is logged against your account. They are never included in exports.</Notice>
      {!shown ? <Btn icon="lock" onClick={reveal}>Reveal passport details</Btn> : editing ? (
        <div className="ad-form">
          <Field label="Passport number"><input className="ad-mask" value={f.passport_number} onChange={(e) => setF({ ...f, passport_number: e.target.value })} autoComplete="off" /></Field>
          <Field label="Expiry date"><input type="date" value={f.passport_expiry} onChange={(e) => setF({ ...f, passport_expiry: e.target.value })} /></Field>
          <Field label="Issuing country"><input value={f.issuing_country} onChange={(e) => setF({ ...f, issuing_country: e.target.value })} /></Field>
          <Field label="Date of birth"><input type="date" value={f.date_of_birth} onChange={(e) => setF({ ...f, date_of_birth: e.target.value })} /></Field>
          <div className="ad-field--wide ad-inline"><Btn kind="primary" onClick={save}>Save passport details</Btn><Btn onClick={() => setEditing(false)}>Cancel</Btn></div>
        </div>
      ) : (
        <>
          {data ? <dl className="ad-facts"><div><dt>Passport number</dt><dd className="ad-mask">{data.passport_number ?? "—"}</dd></div><div><dt>Expiry</dt><dd>{fmtDate(data.passport_expiry)}</dd></div><div><dt>Issuing country</dt><dd>{data.issuing_country ?? "—"}</dd></div><div><dt>Date of birth</dt><dd>{fmtDate(data.date_of_birth)}</dd></div></dl> : <p>No passport details recorded.</p>}
          <div className="ad-inline"><Btn icon="edit" onClick={() => setEditing(true)}>{data ? "Edit" : "Add"} passport details</Btn><Btn onClick={() => { setShown(false); setData(undefined); }}>Hide</Btn></div>
        </>
      )}
    </div>
  );
}
