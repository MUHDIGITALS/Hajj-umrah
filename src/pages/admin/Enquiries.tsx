import { useState } from "react";
import { useAuth } from "../../lib/auth";
import { friendlyError, supabase } from "../../lib/supabase";
import { useLoad } from "../../hooks/useLoad";
import { useNavigate, useSearchParams } from "../../router";
import Async from "../../components/ui/Async";
import { Badge, STATUS_LABEL, when } from "./ui";

const STATUSES = ["new", "in_progress", "awaiting_customer", "resolved", "closed"];
interface Enq { id: string; kind: string; full_name: string; email: string; phone: string | null; pilgrims: number | null; preferred_contact: string | null; subject: string | null; message: string | null; details: Record<string, string>; status: string; created_at: string }

export default function Enquiries() {
  const params = useSearchParams();
  const navigate = useNavigate();
  const id = params.get("id");
  const { session } = useAuth();
  const [filter, setFilter] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");
  const [list, retry] = useLoad(async () => {
    let q = supabase.from("enquiries").select("*").order("created_at", { ascending: false }).limit(200);
    if (filter) q = q.eq("status", filter);
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []) as Enq[];
  }, [filter]);
  const [notes, retryNotes] = useLoad(async () => {
    if (!id) return [];
    const { data } = await supabase.from("enquiry_notes").select("*").eq("enquiry_id", id).order("created_at", { ascending: false });
    return (data ?? []) as { id: string; body: string; created_at: string }[];
  }, [id]);

  const setStatus = async (e: Enq, status: string) => {
    const { error } = await supabase.from("enquiries").update({ status }).eq("id", e.id);
    if (error) setMsg(friendlyError(error)); else { setMsg(""); retry(); }
  };

  return (
    <>
      <h1>Enquiries</h1>
      {msg && <p className="field-error" role="alert">{msg}</p>}
      <div className="filter-bar">
        <label><span>Status</span>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All</option>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL(s)}</option>)}
          </select></label>
      </div>
      <Async state={list} retry={retry}>
        {(rows) => {
          const sel = rows.find((r) => r.id === id);
          return (
            <div className="admin-cols">
              <section>
                {rows.length === 0 ? <p>No enquiries.</p> : (
                  <ul className="admin-list">{rows.map((r) => (
                    <li key={r.id} className={r.id === id ? "is-selected" : ""}>
                      <a href={`/admin/enquiries?id=${r.id}`} onClick={(ev) => { ev.preventDefault(); navigate(`/admin/enquiries?id=${r.id}`); }}>{r.full_name} · {r.kind.replace("_", " ")}</a>
                      <Badge status={r.status} /><small>{when(r.created_at)}</small>
                    </li>))}</ul>
                )}
              </section>
              <section>
                {!sel ? <p>Select an enquiry.</p> : (
                  <>
                    <h2>{sel.full_name}</h2>
                    <dl className="facts facts--table">
                      <div><dt>Kind</dt><dd>{sel.kind.replace("_", " ")}</dd></div>
                      <div><dt>Contact</dt><dd><a href={`mailto:${sel.email}`}>{sel.email}</a>{sel.phone && <><br /><a href={`tel:${sel.phone}`}>{sel.phone}</a></>}</dd></div>
                      {sel.preferred_contact && <div><dt>Prefers</dt><dd>{sel.preferred_contact}</dd></div>}
                      {sel.pilgrims != null && <div><dt>Pilgrims</dt><dd>{sel.pilgrims}</dd></div>}
                      {sel.subject && <div><dt>Subject</dt><dd>{sel.subject}</dd></div>}
                      {Object.entries(sel.details ?? {}).map(([k, v]) => <div key={k}><dt>{k.replace(/_/g, " ")}</dt><dd>{v}</dd></div>)}
                      {sel.message && <div><dt>Message</dt><dd>{sel.message}</dd></div>}
                      <div><dt>Received</dt><dd>{when(sel.created_at)}</dd></div>
                    </dl>
                    <label className="field-group"><span>Status</span>
                      <select value={sel.status} onChange={(e) => setStatus(sel, e.target.value)}>
                        {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL(s)}</option>)}
                      </select></label>
                    <h3>Notes</h3>
                    <div className="inline-form">
                      <input placeholder="Add a note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
                      <button className="btn btn--secondary btn--sm" disabled={note.trim().length < 2} onClick={async () => {
                        const { error } = await supabase.from("enquiry_notes").insert({ enquiry_id: sel.id, body: note.trim(), author_id: session!.user.id });
                        if (error) setMsg(friendlyError(error)); else { setNote(""); setMsg(""); retryNotes(); }
                      }}><span>Add</span></button>
                    </div>
                    <Async state={notes} retry={retryNotes}>
                      {(ns) => <ul className="admin-list">{ns.length === 0 && <li>No notes.</li>}{ns.map((n) => <li key={n.id}><span>{n.body}</span><small>{when(n.created_at)}</small></li>)}</ul>}
                    </Async>
                  </>
                )}
              </section>
            </div>
          );
        }}
      </Async>
    </>
  );
}
