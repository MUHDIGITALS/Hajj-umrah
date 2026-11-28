import { useState } from "react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";
import { useLoad } from "../../hooks/useLoad";
import { Badge, Btn, Empty, errMsg, Field, LoadView, fmtDateTime, label, useFeedback, type Rec } from "./kit";
import { useStaffDirectory } from "./Crud";

export const CHANNELS = ["phone", "whatsapp", "email", "sms", "in_person", "other"];

/** Append-only log of contact with a customer. Recording an entry does not send anything. */
export function CommLog({ entity, entityId }: { entity: "booking" | "enquiry" | "visa" | "pilgrim"; entityId: string }) {
  const { can, session } = useAuth();
  const { toast } = useFeedback();
  const staff = useStaffDirectory();
  const [state, reload] = useLoad(async () => {
    const { data, error } = await supabase.from("communications").select("*").eq("entity", entity).eq("entity_id", entityId).order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as Rec[];
  }, [entity, entityId]);
  const [f, setF] = useState({ channel: "phone", direction: "outbound", summary: "" });
  const add = async () => {
    const { error } = await supabase.from("communications").insert({ entity, entity_id: entityId, channel: f.channel, direction: f.direction, summary: f.summary.trim(), created_by: session!.user.id });
    if (error) return toast(errMsg(error), "bad");
    toast("Communication recorded."); setF({ ...f, summary: "" }); reload();
  };
  const name = (id: string) => staff.find((s) => s.id === id)?.full_name ?? "Staff";
  return (
    <div>
      {can("communications.manage") && (
        <div className="ad-inline" style={{ marginBottom: 12 }}>
          <Field label="Channel"><select value={f.channel} onChange={(e) => setF({ ...f, channel: e.target.value })}>{CHANNELS.map((c) => <option key={c} value={c}>{label(c)}</option>)}</select></Field>
          <Field label="Direction"><select value={f.direction} onChange={(e) => setF({ ...f, direction: e.target.value })}><option value="outbound">We contacted them</option><option value="inbound">They contacted us</option></select></Field>
          <Field label="What was discussed" wide><input value={f.summary} maxLength={2000} onChange={(e) => setF({ ...f, summary: e.target.value })} placeholder="Short summary of the conversation" /></Field>
          <Btn kind="primary" icon="plus" disabled={f.summary.trim().length < 2} onClick={add}>Record</Btn>
        </div>
      )}
      <p style={{ color: "var(--muted)", fontSize: 13, margin: "0 0 8px" }}>This is a record only. Messages are not sent from here until an email or WhatsApp provider is connected.</p>
      <LoadView state={state} retry={reload}>
        {(rows) => rows.length === 0 ? <Empty title="No communication recorded" /> : (
          <ul className="ad-list">{rows.map((r) => (
            <li key={r.id}><Badge status={r.direction === "inbound" ? "info" : "mute"} text={`${label(r.channel)} · ${r.direction}`} /><span className="ad-when">{name(r.created_by)} · {fmtDateTime(r.created_at)}</span><span className="ad-note">{r.summary}</span></li>
          ))}</ul>
        )}
      </LoadView>
    </div>
  );
}

/** Internal notes stored in booking_notes / enquiry_notes. */
export function Notes({ table, fk, id, canAdd }: { table: "booking_notes" | "enquiry_notes"; fk: "booking_id" | "enquiry_id"; id: string; canAdd: boolean }) {
  const { session } = useAuth();
  const { toast } = useFeedback();
  const staff = useStaffDirectory();
  const [note, setNote] = useState("");
  const [state, reload] = useLoad(async () => {
    const { data, error } = await supabase.from(table).select("*").eq(fk, id).order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as Rec[];
  }, [table, id]);
  return (
    <div>
      {canAdd && (
        <div className="ad-inline" style={{ marginBottom: 10 }}>
          <Field label="Add internal note" wide><textarea rows={2} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} /></Field>
          <Btn kind="primary" icon="plus" disabled={note.trim().length < 2} onClick={async () => {
            const { error } = await supabase.from(table).insert({ [fk]: id, body: note.trim(), author_id: session!.user.id });
            if (error) return toast(errMsg(error), "bad");
            setNote(""); toast("Note added."); reload();
          }}>Add note</Btn>
        </div>
      )}
      <LoadView state={state} retry={reload}>
        {(rows) => rows.length === 0 ? <Empty title="No notes yet" /> : <ul className="ad-list">{rows.map((n) => <li key={n.id}><span className="ad-when">{staff.find((s) => s.id === n.author_id)?.full_name ?? "Staff"} · {fmtDateTime(n.created_at)}</span><span className="ad-note">{n.body}</span></li>)}</ul>}
      </LoadView>
    </div>
  );
}

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
/** Opens a clean printable document (user can Print or Save as PDF). All values are HTML-escaped. */
export function printDocument(title: string, rows: [string, unknown][], footer?: string) {
  const w = window.open("", "_blank", "width=820,height=900");
  if (!w) return;
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
    body{font:15px/1.5 Georgia,serif;color:#22262b;margin:40px;max-width:720px}
    h1{color:#101d2b;margin:0 0 4px}h2{font:600 13px sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#7d5c14;margin:0 0 24px;border-bottom:3px solid #c99a36;padding-bottom:10px}
    table{width:100%;border-collapse:collapse}td{padding:9px 6px;border-bottom:1px solid #e2dfd3;vertical-align:top}td:first-child{width:34%;color:#5d656e;font:600 13px sans-serif}
    p{color:#5d656e;font-size:13px;margin-top:28px}@media print{button{display:none}}</style></head><body>
    <h2>Wetravels Nusuk Services Limited</h2><h1>${esc(title)}</h1><table>${rows.filter(([, v]) => v != null && v !== "").map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")}</table>
    <p>${esc(footer ?? "")}</p><button onclick="print()">Print / Save as PDF</button></body></html>`);
  w.document.close();
}
