import { useAuth } from "../../lib/auth";
import { Badge, Btn, errMsg, fmtDate, label, opts, todayISO, useFeedback, type Rec } from "./kit";
import { supabase } from "../../lib/supabase";
import Crud, { staffOpts, useStaffDirectory } from "./Crud";
import { Link } from "../../router";

export default function FollowUps() {
  const { can } = useAuth();
  const { toast } = useFeedback();
  const staff = useStaffDirectory();
  const link = (r: Rec) => (!r.entity_id ? null : r.entity === "enquiry" ? `/admin/enquiries?id=${r.entity_id}` : r.entity === "booking" ? `/admin/bookings?id=${r.entity_id}` : r.entity === "visa" ? "/admin/visas" : "/admin/pilgrims");
  return (
    <Crud<Rec> table="followups" title="Follow-ups" noun="follow-up" subtitle="Tasks to contact or chase customers. Overdue items are highlighted and counted on the dashboard."
      orderBy={{ col: "due_date", asc: true }} searchCols={["title", "notes"]} canCreate={can("followups.manage")} canEdit canDelete
      filters={[{ name: "status", label: "Status", options: opts(["open", "done", "cancelled"]) }, { name: "priority", label: "Priority", options: opts(["low", "normal", "high", "urgent"]) }, { name: "assigned_to", label: "Assigned", options: staffOpts(staff) }]}
      columns={[
        { key: "t", header: "Task", render: (r) => <><b>{r.title}</b>{link(r) && <span className="ad-sub"><Link to={link(r)!}>Open {label(r.entity)}</Link></span>}</> },
        { key: "d", header: "Due", render: (r) => <span style={{ color: r.status === "open" && r.due_date < todayISO() ? "var(--danger)" : undefined, fontWeight: r.status === "open" && r.due_date < todayISO() ? 700 : 400 }}>{fmtDate(r.due_date)}{r.status === "open" && r.due_date < todayISO() ? " · overdue" : ""}</span> },
        { key: "p", header: "Priority", render: (r) => <Badge status={r.priority} /> }, { key: "s", header: "Status", render: (r) => <Badge status={r.status} /> }, { key: "a", header: "Assigned", render: (r) => staff.find((s) => s.id === r.assigned_to)?.full_name ?? "—" }]}
      rowActions={(r, reload) => r.status === "open" ? <Btn size="sm" icon="check" onClick={async () => { const { error } = await supabase.from("followups").update({ status: "done", completed_at: new Date().toISOString() }).eq("id", r.id); if (error) toast(errMsg(error), "bad"); else { toast("Marked done."); reload(); } }}>Done</Btn> : null}
      toRow={(v) => ({ ...v, completed_at: v.status === "done" ? new Date().toISOString() : null })}
      fields={[{ name: "title", label: "Task", type: "text", required: true, max: 200 }, { name: "due_date", label: "Due date", type: "date", required: true }, { name: "priority", label: "Priority", type: "select", options: opts(["low", "normal", "high", "urgent"]), defaultValue: "normal" },
        { name: "status", label: "Status", type: "select", options: opts(["open", "done", "cancelled"]), defaultValue: "open" }, { name: "assigned_to", label: "Assigned to", type: "staff" }, { name: "notes", label: "Notes", type: "textarea", rows: 3 }]} />
  );
}
