import { useAuth } from "../../lib/auth";
import { useSearchParams } from "../../router";
import { Badge, Notice, label, fmtDate, opts, type Rec } from "./kit";
import Crud, { useStaffDirectory, staffOpts, type CheckItem } from "./Crud";
import { CommLog } from "./Comms";

export const VISA_STATUSES = ["not_started", "documents_required", "documents_received", "under_review", "submitted", "processing", "approved", "rejected", "completed"];

export default function Visas() {
  const { can } = useAuth();
  const staff = useStaffDirectory();
  const manage = can("visas.manage");
  const openNew = !!useSearchParams().get("new");
  return (
    <Crud<Rec> table="visa_applications" select="*, bookings(reference)" title="Visa Applications" noun="application" openNew={openNew}
      subtitle="Track each applicant's documents and progress. Wetravels assists with applications; visa decisions rest with the relevant authorities."
      notice={<Notice tone="info">Never promise approval or processing times. Use the communication log to record updates sent to customers. Messages are not sent automatically until an email or WhatsApp provider is connected.</Notice>}
      orderBy={{ col: "updated_at" }} searchCols={["applicant_name", "reference"]} searchPlaceholder="Applicant or application reference"
      filters={[{ name: "status", label: "Status", options: opts(VISA_STATUSES) }, { name: "assigned_to", label: "Responsible", options: staffOpts(staff) }]}
      canCreate={manage} canEdit emptyText="Add an application when a customer asks for visa assistance."
      columns={[
        { key: "r", header: "Reference", render: (r) => <b>{r.reference}</b> }, { key: "a", header: "Applicant", render: (r) => <>{r.applicant_name}<span className="ad-sub">{r.bookings?.reference ?? "No booking linked"}</span></> },
        { key: "d", header: "Documents", render: (r) => { const d = (r.required_docs ?? []) as CheckItem[]; return d.length ? `${d.filter((x) => x.verified).length}/${d.length} verified` : "—"; } },
        { key: "sub", header: "Submitted", render: (r) => fmtDate(r.submitted_at) }, { key: "s", header: "Status", render: (r) => <Badge status={r.status} /> },
        { key: "who", header: "Responsible", render: (r) => staff.find((s) => s.id === r.assigned_to)?.full_name ?? "—" }, { key: "u", header: "Last update", render: (r) => fmtDate(r.updated_at) }]}
      fields={[
        { name: "applicant_name", label: "Applicant name", type: "text", required: true }, { name: "booking_id", label: "Associated booking", type: "booking" },
        { name: "status", label: "Processing status", type: "select", required: true, options: opts(VISA_STATUSES), defaultValue: "not_started" }, { name: "submitted_at", label: "Date submitted", type: "date" },
        { name: "assigned_to", label: "Staff responsible", type: "staff" }, { name: "docs_verified", label: "All required documents have been verified", type: "check" },
        { name: "required_docs", label: "Required documents", type: "checklist" }, { name: "notes", label: "Internal notes", type: "textarea", rows: 3 }]}
      extraForm={(_v, _s, editing) => editing ? <div className="ad-field--wide"><h3 style={{ fontSize: 16, margin: "8px 0" }}>Communication with the applicant</h3><CommLog entity="visa" entityId={editing.id} /></div> : null} />
  );
}
