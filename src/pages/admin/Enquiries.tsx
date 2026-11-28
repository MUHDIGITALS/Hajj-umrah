import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";
import { useLoad } from "../../hooks/useLoad";
import { Link, useNavigate, useSearchParams } from "../../router";
import { Badge, Btn, Card, Check, DataTable, Empty, Facts, Field, FilterSelect, LoadView, Notice, PageHeader, Pagination, SearchBox, Tabs, downloadCsv, errMsg, fmtDate, fmtDateTime, label, rpc, todayISO, useDebounced, useFeedback, type Rec } from "./kit";
import { CommLog, Notes } from "./Comms";
import { staffOpts, useStaffDirectory } from "./Crud";

const KINDS = [{ value: "umrah", label: "Umrah package" }, { value: "hajj_interest", label: "Hajj interest" }, { value: "visa_assistance", label: "Visa assistance" }, { value: "contact", label: "Contact" }, { value: "support", label: "Support" }];
const GENERAL = ["new", "in_progress", "awaiting_customer", "resolved", "closed", "converted"];
const HAJJ = ["new", "contacted", "follow_up_required", "interested", "awaiting_season_details", "converted", "closed"];
const PRIORITY = ["low", "normal", "high", "urgent"];

export default function Enquiries({ hajj = false }: { hajj?: boolean }) {
  const id = useSearchParams().get("id");
  return id ? <Detail id={id} hajj={hajj} /> : <List hajj={hajj} />;
}

function List({ hajj }: { hajj: boolean }) {
  const navigate = useNavigate();
  const params = useSearchParams();
  const staff = useStaffDirectory();
  const base = hajj ? "/admin/hajj" : "/admin/enquiries";
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("");
  const [status, setStatus] = useState(params.get("status") ?? "");
  const [pri, setPri] = useState("");
  const [asg, setAsg] = useState("");
  const [arch, setArch] = useState("no");
  const [page, setPage] = useState(0);
  const dq = useDebounced(q);
  const size = 15;
  const [state, reload] = useLoad(async () => {
    let query = supabase.from("enquiries").select("id,kind,full_name,email,phone,pilgrims,preferred_contact,subject,status,priority,assigned_to,follow_up_date,archived,created_at", { count: "exact" });
    if (hajj) query = query.eq("kind", "hajj_interest"); else if (kind) query = query.eq("kind", kind);
    if (status) query = query.eq("status", status);
    if (pri) query = query.eq("priority", pri);
    if (asg) query = asg === "none" ? query.is("assigned_to", null) : query.eq("assigned_to", asg);
    if (arch !== "all") query = query.eq("archived", arch === "yes");
    const term = dq.trim().replace(/[,()%*]/g, " ");
    if (term) query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%,subject.ilike.%${term}%`);
    const { data, count, error } = await query.order("created_at", { ascending: false }).range(page * size, page * size + size - 1);
    if (error) throw error;
    return { rows: (data ?? []) as Rec[], total: count ?? 0 };
  }, [dq, kind, status, pri, asg, arch, page, hajj]);
  useEffect(() => setPage(0), [dq, kind, status, pri, asg, arch]);
  const statuses = hajj ? HAJJ : GENERAL;
  const exportCsv = () => state.status === "ok" && downloadCsv(hajj ? "hajj-interest.csv" : "enquiries.csv", state.data.rows.map((r) => ({ received: r.created_at, name: r.full_name, email: r.email, phone: r.phone, type: r.kind, pilgrims: r.pilgrims, contact_via: r.preferred_contact, status: r.status, priority: r.priority, follow_up: r.follow_up_date, assigned: staff.find((s) => s.id === r.assigned_to)?.full_name ?? "" })));
  return (
    <>
      <PageHeader title={hajj ? "Hajj Enquiries" : "Customer Enquiries"} subtitle={hajj ? "Hajj interest registrations. Hajj remains enquiry-only: there is no Hajj booking or payment flow until management confirms the season's arrangements." : "Contact, Umrah, visa assistance, Hajj interest and support requests in one workspace."} actions={<Btn icon="download" onClick={exportCsv}>Export this page (CSV)</Btn>} />
      <Card pad={false}><div className="ad-card-body">
        <div className="ad-toolbar">
          <SearchBox value={q} onChange={setQ} placeholder="Name, email, phone or subject" />
          {!hajj && <FilterSelect label="Type" value={kind} onChange={setKind} options={KINDS} />}
          <FilterSelect label="Status" value={status} onChange={setStatus} options={[...new Set([...statuses, ...HAJJ, ...GENERAL])].filter((s) => statuses.includes(s) || s === status).map((s) => ({ value: s, label: label(s) }))} />
          <FilterSelect label="Priority" value={pri} onChange={setPri} options={PRIORITY.map((p) => ({ value: p, label: label(p) }))} />
          <FilterSelect label="Assigned" value={asg} onChange={setAsg} options={[{ value: "none", label: "Unassigned" }, ...staffOpts(staff)]} />
          <FilterSelect label="Archive" value={arch} onChange={setArch} all="All" options={[{ value: "no", label: "Active" }, { value: "yes", label: "Archived" }]} />
        </div>
        <LoadView state={state} retry={reload}>
          {({ rows, total }) => (<>
            <DataTable rows={rows} rowKey={(r) => r.id} onRowClick={(r) => navigate(`${base}?id=${r.id}`)} empty={<Empty title="No enquiries found" text="New enquiries from the website appear here automatically." />} cols={[
              { key: "n", header: "Customer", render: (r) => <><b>{r.full_name}</b><span className="ad-sub">{r.email}</span></> },
              { key: "k", header: "Type", render: (r) => label(r.kind) },
              ...(hajj ? [{ key: "p", header: "Pilgrims", className: "num", render: (r: Rec) => r.pilgrims ?? "—" }, { key: "c", header: "Prefers", render: (r: Rec) => r.preferred_contact ?? "—" }] : [{ key: "s", header: "Subject", render: (r: Rec) => r.subject ?? "—" }]),
              { key: "pr", header: "Priority", render: (r) => <Badge status={r.priority} /> }, { key: "st", header: "Status", render: (r) => <Badge status={r.status} /> },
              { key: "a", header: "Assigned", render: (r) => staff.find((s) => s.id === r.assigned_to)?.full_name ?? "—" },
              { key: "f", header: "Follow-up", render: (r) => (r.follow_up_date ? <span style={{ color: r.follow_up_date < todayISO() && !["converted", "closed", "resolved"].includes(r.status) ? "var(--danger)" : undefined }}>{fmtDate(r.follow_up_date)}</span> : "—") },
              { key: "d", header: "Received", render: (r) => fmtDate(r.created_at) }]} />
            <Pagination page={page} pageSize={size} total={total} onPage={setPage} />
          </>)}
        </LoadView>
      </div></Card>
    </>
  );
}

function Detail({ id, hajj }: { id: string; hajj: boolean }) {
  const { can } = useAuth();
  const { toast, confirm } = useFeedback();
  const navigate = useNavigate();
  const staff = useStaffDirectory();
  const [tab, setTab] = useState("overview");
  const [state, reload] = useLoad(async () => {
    const { data, error } = await supabase.from("enquiries").select("*").eq("id", id).single();
    if (error) throw error;
    return data as Rec;
  }, [id]);
  const [fu, setFu] = useState({ title: "", due: todayISO() });
  const patch = async (p: Rec, ok = "Saved.") => {
    const { error } = await supabase.from("enquiries").update(p).eq("id", id);
    if (error) toast(errMsg(error), "bad"); else { toast(ok); reload(); }
  };
  const back = hajj ? "/admin/hajj" : "/admin/enquiries";
  return (
    <LoadView state={state} retry={reload}>
      {(e) => {
        const isHajj = e.kind === "hajj_interest";
        const statuses = isHajj ? HAJJ : GENERAL;
        const closed = ["converted", "closed"].includes(e.status);
        return (<>
          <PageHeader title={e.full_name} subtitle={`${label(e.kind)} · received ${fmtDateTime(e.created_at)}`} back={{ to: back, label: "All enquiries" }}
            actions={<><Badge status={e.status} />{e.archived && <Badge status="archived" />}
              {!isHajj && e.kind !== "support" && !e.converted_booking_id && can("bookings.manage") && <Btn kind="gold" icon="calendar" onClick={() => navigate(`/admin/bookings?id=new&enquiry=${e.id}&name=${encodeURIComponent(e.full_name)}&email=${encodeURIComponent(e.email)}&phone=${encodeURIComponent(e.phone ?? "")}`)}>Convert to booking</Btn>}
              <Btn icon={e.archived ? "undo" : "folder"} onClick={async () => { if (e.archived || await confirm({ title: "Archive this enquiry?", text: "It is hidden from the active list but kept for the record.", confirmLabel: "Archive" })) patch({ archived: !e.archived }, e.archived ? "Restored." : "Archived."); }}>{e.archived ? "Restore" : "Archive"}</Btn></>} />
          {isHajj && <Notice tone="info">Hajj is interest registration only. Do not take payment or promise a place until management confirms the season's arrangements.</Notice>}
          <Tabs active={tab} onChange={setTab} tabs={[{ id: "overview", label: "Overview" }, { id: "comms", label: "Communication" }, { id: "notes", label: "Internal notes" }, { id: "customer", label: "Customer profile" }]} />
          {tab === "overview" && (
            <div className="ad-grid2e" style={{ marginTop: 0 }}>
              <Card title="Enquiry"><Facts items={[["Contact", <><a href={`mailto:${e.email}`}>{e.email}</a>{e.phone && <> · <a href={`tel:${e.phone}`}>{e.phone}</a></>}</>], ["Prefers", e.preferred_contact], ["Intended pilgrims", e.pilgrims], ["Subject", e.subject], ["Message", e.message],
                ...Object.entries((e.details ?? {}) as Rec).map(([k, v]) => [label(k), String(v)] as [string, string]), ["Converted booking", e.converted_booking_id ? <Link to={`/admin/bookings?id=${e.converted_booking_id}`}>Open booking</Link> : null]]} /></Card>
              <Card title="Manage"><div className="ad-form" style={{ gridTemplateColumns: "1fr" }}>
                <Field label="Status"><select value={e.status} onChange={(x) => patch({ status: x.target.value }, "Status updated.")} disabled={e.converted_booking_id != null && e.status === "converted"}>{[...new Set([...statuses, e.status])].map((s) => <option key={s} value={s}>{label(s)}</option>)}</select></Field>
                <Field label="Priority"><select value={e.priority} onChange={(x) => patch({ priority: x.target.value }, "Priority updated.")}>{PRIORITY.map((p) => <option key={p} value={p}>{label(p)}</option>)}</select></Field>
                <Field label="Assigned to"><select value={e.assigned_to ?? ""} onChange={(x) => patch({ assigned_to: x.target.value || null }, "Assignment saved.")}><option value="">Unassigned</option>{staffOpts(staff).map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></Field>
                <Field label="Follow-up date"><input type="date" value={e.follow_up_date ?? ""} onChange={(x) => patch({ follow_up_date: x.target.value || null }, "Follow-up date saved.")} /></Field>
                {can("followups.manage") && !closed && (<div className="ad-inline"><Field label="Create follow-up task"><input value={fu.title} onChange={(x) => setFu({ ...fu, title: x.target.value })} placeholder="e.g. Call back with season details" /></Field>
                  <Field label="Due"><input type="date" value={fu.due} onChange={(x) => setFu({ ...fu, due: x.target.value })} /></Field>
                  <Btn kind="primary" disabled={fu.title.trim().length < 2} onClick={async () => { const { error } = await supabase.from("followups").insert({ title: fu.title.trim(), entity: "enquiry", entity_id: id, due_date: fu.due, assigned_to: e.assigned_to }); if (error) toast(errMsg(error), "bad"); else { toast("Follow-up created."); setFu({ ...fu, title: "" }); } }}>Add</Btn></div>)}
              </div></Card>
            </div>)}
          {tab === "comms" && <Card title="Communication history"><CommLog entity="enquiry" entityId={id} /></Card>}
          {tab === "notes" && <Card title="Internal notes"><Notes table="enquiry_notes" fk="enquiry_id" id={id} canAdd /></Card>}
          {tab === "customer" && <CustomerProfile email={e.email} currentEnquiry={id} />}
        </>);
      }}
    </LoadView>
  );
}

/** Shows only the customer's bookings and enquiries (no documents, passports or payments). */
function CustomerProfile({ email, currentEnquiry }: { email: string; currentEnquiry: string }) {
  const [state, retry] = useLoad(() => rpc<{ bookings: Rec[] | null; enquiries: Rec[] | null }>("customer_profile", { p_email: email }), [email]);
  return (
    <LoadView state={state} retry={retry}>
      {(d) => (
        <div className="ad-grid2e" style={{ marginTop: 0 }}>
          {d.bookings && <Card title="Bookings">{d.bookings.length === 0 ? <Empty title="No bookings with this email" /> : <ul className="ad-list">{d.bookings.map((b) => <li key={b.id}><Link to={`/admin/bookings?id=${b.id}`}>{b.reference}</Link><span>{b.package_name}</span><Badge status={b.status} /><span className="ad-when">{fmtDate(b.created_at)}</span></li>)}</ul>}</Card>}
          {d.enquiries && <Card title="Enquiries">{d.enquiries.length === 0 ? <Empty title="No enquiries" /> : <ul className="ad-list">{d.enquiries.map((x) => <li key={x.id}>{x.id === currentEnquiry ? <b>This enquiry</b> : <Link to={`/admin/enquiries?id=${x.id}`}>{label(x.kind)}</Link>}<span>{x.subject ?? ""}</span><Badge status={x.status} /><span className="ad-when">{fmtDate(x.created_at)}</span></li>)}</ul>}</Card>}
        </div>
      )}
    </LoadView>
  );
}
