import { useEffect, useState } from "react";
import { useAuth } from "../../lib/auth";
import { supabase } from "../../lib/supabase";
import { useLoad } from "../../hooks/useLoad";
import { useNavigate } from "../../router";
import { Badge, Btn, Card, Check, Empty, FilterSelect, LoadView, Notice, PageHeader, Pagination, errMsg, fmtDateTime, label, rpc, useFeedback, type Rec } from "./kit";

const TYPES = ["booking_created", "enquiry_new", "payment_recorded", "visa_status", "document_uploaded", "refund_requested", "refund_approved"];
const target = (n: Rec) => {
  const m: Record<string, string> = { bookings: "/admin/bookings?id=", booking: "/admin/bookings?id=", enquiries: "/admin/enquiries?id=", enquiry: "/admin/enquiries?id=", visa_applications: "/admin/visas", refunds: "/admin/refunds", documents: "/admin/documents", payments: "/admin/payments" };
  const b = m[n.entity as string];
  return b ? (b.endsWith("=") ? b + n.entity_id : b) : null;
};

export default function Notifications() {
  const { session } = useAuth();
  const { toast } = useFeedback();
  const navigate = useNavigate();
  const uid = session!.user.id;
  const [only, setOnly] = useState("unread");
  const [type, setType] = useState("");
  const [page, setPage] = useState(0);
  const size = 20;
  const [state, reload] = useLoad(async () => {
    let q = supabase.from("notifications").select("*", { count: "exact" });
    if (only === "unread") q = q.not("read_by", "cs", `{${uid}}`);
    if (type) q = q.like("type", `${type}%`);
    const { data, count, error } = await q.order("created_at", { ascending: false }).range(page * size, page * size + size - 1);
    if (error) throw error;
    return { rows: (data ?? []) as Rec[], total: count ?? 0 };
  }, [only, type, page]);
  useEffect(() => setPage(0), [only, type]);
  const read = async (n: Rec) => { if (!(n.read_by ?? []).includes(uid)) await rpc("mark_notification_read", { p_id: n.id }); };
  return (
    <>
      <PageHeader title="Notifications" subtitle="Internal alerts for activity you have permission to see." actions={<Btn icon="check" onClick={async () => { try { await rpc("mark_all_notifications_read"); toast("All marked as read."); reload(); } catch (e) { toast(errMsg(e), "bad"); } }}>Mark all read</Btn>} />
      <Prefs />
      <Card pad={false}><div className="ad-card-body">
        <div className="ad-toolbar"><FilterSelect label="Show" value={only} onChange={setOnly} all="Full history" options={[{ value: "unread", label: "Unread only" }]} />
          <FilterSelect label="Type" value={type} onChange={setType} options={[{ value: "booking", label: "Bookings" }, { value: "enquiry", label: "Enquiries" }, { value: "payment", label: "Payments" }, { value: "visa", label: "Visa" }, { value: "document", label: "Documents" }, { value: "refund", label: "Refunds" }]} /></div>
        <LoadView state={state} retry={reload}>
          {({ rows, total }) => rows.length === 0 ? <Empty title={only === "unread" ? "You are all caught up" : "No notifications"} /> : (<>
            <ul className="ad-list">{rows.map((n) => {
              const unread = !(n.read_by ?? []).includes(uid);
              const to = target(n);
              return <li key={n.id} style={{ background: unread ? "#fffbef" : undefined, paddingLeft: 8 }}>
                <Badge status={unread ? "new" : "mute"} text={unread ? "New" : "Read"} /><b>{n.title}</b><span className="ad-when">{fmtDateTime(n.created_at)}</span>
                {n.body && <span className="ad-note">{n.body}</span>}
                <span className="ad-actions-cell" style={{ flex: "1 1 100%", justifyContent: "flex-start" }}>
                  {to && <Btn size="sm" onClick={async () => { await read(n); navigate(to); }}>Open</Btn>}{unread && <Btn size="sm" kind="ghost" onClick={async () => { await read(n); reload(); }}>Mark read</Btn>}</span>
                <small style={{ display: "none" }}>{label(n.type)}</small></li>;
            })}</ul>
            <Pagination page={page} pageSize={size} total={total} onPage={setPage} />
          </>)}
        </LoadView>
      </div></Card>
    </>
  );
}

function Prefs() {
  const { session } = useAuth();
  const { toast } = useFeedback();
  const uid = session!.user.id;
  const [state, reload] = useLoad(async () => (await supabase.from("notification_preferences").select("*").eq("staff_id", uid).maybeSingle()).data as Rec | null, []);
  const save = async (email_enabled: boolean, muted: string[]) => {
    const { error } = await supabase.from("notification_preferences").upsert({ staff_id: uid, email_enabled, muted_types: muted, updated_at: new Date().toISOString() });
    if (error) toast(errMsg(error), "bad"); else { toast("Preferences saved."); reload(); }
  };
  return (
    <div style={{ marginBottom: 18 }}><Card title="My notification preferences">
      <LoadView state={state} retry={reload}>
        {(p) => (<>
          <Notice tone="info">Email notifications are prepared but not active. They will start once an email provider is connected in Settings. Your choices below are saved for then.</Notice>
          <Check checked={!!p?.email_enabled} onChange={(v) => save(v, p?.muted_types ?? [])}>Email me about new activity (when email is connected)</Check>
          <p style={{ margin: "12px 0 6px", fontWeight: 600 }}>Mute in-app alerts for:</p>
          <div className="ad-pill-list">{TYPES.map((t) => { const muted = (p?.muted_types ?? []).includes(t); return <Check key={t} checked={muted} onChange={(v) => save(!!p?.email_enabled, v ? [...(p?.muted_types ?? []), t] : (p?.muted_types ?? []).filter((x: string) => x !== t))}>{label(t)}</Check>; })}</div>
          <p style={{ color: "var(--muted)", fontSize: 13 }}>WhatsApp alerts are not available: no WhatsApp provider has been approved or connected.</p>
        </>)}
      </LoadView>
    </Card></div>
  );
}
