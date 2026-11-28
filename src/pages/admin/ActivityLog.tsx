import { useEffect, useState } from "react";
import { useLoad } from "../../hooks/useLoad";
import { Btn, Card, DataTable, Empty, FilterSelect, LoadView, Modal, PageHeader, Pagination, SearchBox, fmtDateTime, label, rpc, useDebounced, type Rec } from "./kit";
import { staffOpts, useStaffDirectory } from "./Crud";

export default function ActivityLog() {
  const staff = useStaffDirectory();
  const [q, setQ] = useState("");
  const [entity, setEntity] = useState("");
  const [action, setAction] = useState("");
  const [actor, setActor] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(0);
  const [sel, setSel] = useState<Rec | null>(null);
  const dq = useDebounced(q);
  const size = 25;
  const [state, retry] = useLoad(() => rpc<{ total: number; rows: Rec[] }>("list_audit", { p_search: dq, p_entity: entity, p_action: action, p_actor: actor || null, p_from: from || null, p_to: to || null, p_limit: size, p_offset: page * size }), [dq, entity, action, actor, from, to, page]);
  useEffect(() => setPage(0), [dq, entity, action, actor, from, to]);
  return (
    <>
      <PageHeader title="Activity Log" subtitle="A permanent record of important actions. Entries cannot be edited or deleted from the admin area." />
      <Card pad={false}><div className="ad-card-body">
        <div className="ad-toolbar">
          <SearchBox value={q} onChange={setQ} placeholder="Search actions, records or people" />
          <FilterSelect label="Staff" value={actor} onChange={setActor} options={staffOpts(staff)} />
          <FilterSelect label="Record type" value={entity} onChange={setEntity} options={["bookings", "payments", "refunds", "packages", "articles", "site_content", "documents", "visa_applications", "booking_travellers", "traveller_passports", "staff_profiles", "enquiries", "session"].map((v) => ({ value: v, label: label(v) }))} />
          <FilterSelect label="Action" value={action} onChange={setAction} options={["insert", "update", "delete", "sign_in", "document_view", "document_download", "passport_view", "passport_update", "report_export", "record_export"].map((v) => ({ value: v, label: label(v) }))} />
          <label className="ad-filter"><span>From</span><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label className="ad-filter"><span>To</span><input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        </div>
        <LoadView state={state} retry={retry}>
          {({ rows, total }) => (<>
            <DataTable rows={rows} rowKey={(r) => String(r.id)} onRowClick={setSel} empty={<Empty title="No activity found" />} cols={[
              { key: "t", header: "When", render: (r) => fmtDateTime(r.created_at) }, { key: "a", header: "Staff", render: (r) => r.actor_name ?? (r.actor ? "Staff" : "System / public") },
              { key: "ac", header: "Action", render: (r) => label(String(r.action).toLowerCase()) }, { key: "e", header: "Record type", render: (r) => label(r.entity) },
              { key: "i", header: "Record", render: (r) => <span className="ad-mask" style={{ fontSize: 12 }}>{String(r.entity_id ?? "").slice(0, 8)}</span> }]} />
            <Pagination page={page} pageSize={size} total={total} onPage={setPage} />
          </>)}
        </LoadView>
      </div></Card>
      {sel && <Modal wide title="Change summary" onClose={() => setSel(null)} footer={<Btn onClick={() => setSel(null)}>Close</Btn>}>
        <p><b>{sel.actor_name ?? "System"}</b> · {label(String(sel.action).toLowerCase())} · {label(sel.entity)} · {fmtDateTime(sel.created_at)}</p>
        <pre style={{ background: "#f6f4ec", padding: 14, borderRadius: 10, overflow: "auto", fontSize: 13, whiteSpace: "pre-wrap" }}>{sel.details ? JSON.stringify(sel.details, null, 2) : "No further detail recorded."}</pre></Modal>}
    </>
  );
}
