import { useState } from "react";
import { useAuth } from "../../lib/auth";
import { friendlyError, supabase } from "../../lib/supabase";
import { useLoad } from "../../hooks/useLoad";
import { useNavigate, useSearchParams } from "../../router";
import { formatNaira } from "../../services/api";
import Async from "../../components/ui/Async";
import { Badge, STATUS_LABEL, when } from "./ui";

const STATUSES = ["new", "pending_review", "awaiting_payment", "payment_received", "processing", "confirmed", "completed", "cancelled"];

interface Row { id: string; reference: string; lead_name: string; status: string; adults: number; children: number; infants: number; quoted_total: number | null; created_at: string; packages: { name: string } | null }

export default function Bookings() {
  const params = useSearchParams();
  const navigate = useNavigate();
  const id = params.get("id");
  const [filter, setFilter] = useState("");
  const [q, setQ] = useState("");
  const [state, retry] = useLoad(async () => {
    let query = supabase.from("bookings").select("id,reference,lead_name,status,adults,children,infants,quoted_total,created_at,packages(name)").order("created_at", { ascending: false }).limit(200);
    if (filter) query = query.eq("status", filter);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []) as unknown as Row[];
  }, [filter, id]);

  if (id) return <Detail id={id} back={() => navigate("/admin/bookings")} />;

  return (
    <>
      <h1>Bookings</h1>
      <div className="filter-bar">
        <label><span>Status</span>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All</option>
            {STATUSES.map((s) => (<option key={s} value={s}>{STATUS_LABEL(s)}</option>))}
          </select></label>
        <label><span>Search</span><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Reference or name" /></label>
      </div>
      <Async state={state} retry={retry}>
        {(rows) => {
          const list = rows.filter((r) => !q || (r.reference + r.lead_name).toLowerCase().includes(q.toLowerCase()));
          return list.length === 0 ? <p>No bookings found.</p> : (
            <div className="table-wrap"><table className="data-table">
              <thead><tr><th>Reference</th><th>Lead</th><th>Package</th><th>Travellers</th><th>Total</th><th>Status</th><th>Created</th></tr></thead>
              <tbody>{list.map((r) => (
                <tr key={r.id} className="row-link" onClick={() => navigate(`/admin/bookings?id=${r.id}`)}>
                  <td><a href={`/admin/bookings?id=${r.id}`} onClick={(e) => e.preventDefault()}>{r.reference}</a></td>
                  <td>{r.lead_name}</td><td>{r.packages?.name ?? "·"}</td>
                  <td>{r.adults + r.children + r.infants}</td><td>{formatNaira(r.quoted_total) ?? "TBC"}</td>
                  <td><Badge status={r.status} /></td><td>{when(r.created_at)}</td>
                </tr>))}</tbody>
            </table></div>
          );
        }}
      </Async>
    </>
  );
}

interface Full {
  b: Record<string, any>;
  trav: { id: string; full_name: string; traveller_type: string; age: number | null }[];
  hist: { id: string; from_status: string | null; to_status: string; note: string | null; created_at: string }[];
  notes: { id: string; body: string; created_at: string }[];
  pays: { id: string; amount: number; status: string; reference_note: string | null; paid_at: string }[];
}

function Detail({ id, back }: { id: string; back: () => void }) {
  const { can, session } = useAuth();
  const [state, retry] = useLoad<Full>(async () => {
    const [b, t, h, n, p] = await Promise.all([
      supabase.from("bookings").select("*, packages(name), package_departures(depart_date,return_date,season)").eq("id", id).single(),
      supabase.from("booking_travellers").select("*").eq("booking_id", id),
      supabase.from("booking_status_history").select("*").eq("booking_id", id).order("created_at"),
      supabase.from("booking_notes").select("*").eq("booking_id", id).order("created_at", { ascending: false }),
      supabase.from("payments").select("*").eq("booking_id", id).order("created_at", { ascending: false }),
    ]);
    if (b.error) throw b.error;
    return { b: b.data, trav: t.data ?? [], hist: h.data ?? [], notes: n.data ?? [], pays: p.data ?? [] };
  }, [id]);
  const [status, setStatus] = useState("");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [pay, setPay] = useState({ amount: "", ref: "" });
  const [msg, setMsg] = useState("");

  const run = async (fn: () => PromiseLike<{ error: { message: string } | null }>, after?: () => void) => {
    const { error } = await fn();
    if (error) return setMsg(friendlyError(error));
    setMsg("");
    after?.();
    retry();
  };

  return (
    <>
      <button className="btn btn--secondary btn--sm" onClick={back}><span>← All bookings</span></button>
      <Async state={state} retry={retry}>
        {({ b, trav, hist, notes, pays }) => {
          const closed = b.status === "cancelled" || b.status === "completed";
          const paid = pays.filter((p) => p.status === "successful").reduce((a, p) => a + Number(p.amount), 0);
          return (
            <>
              <h1>{b.reference} <Badge status={b.status} /></h1>
              {msg && <p className="field-error" role="alert">{msg}</p>}
              <div className="admin-cols">
                <section>
                  <h2>Booking</h2>
                  <dl className="facts facts--table">
                    <div><dt>Lead</dt><dd>{b.lead_name}<br /><a href={`mailto:${b.email}`}>{b.email}</a><br /><a href={`tel:${b.phone}`}>{b.phone}</a></dd></div>
                    <div><dt>Package</dt><dd>{b.packages?.name}</dd></div>
                    <div><dt>Departure</dt><dd>{b.package_departures ? `${b.package_departures.depart_date} → ${b.package_departures.return_date}` : "·"}</dd></div>
                    <div><dt>Travellers</dt><dd>{b.adults} adults, {b.children} children{b.children_ages?.length ? ` (ages ${b.children_ages.join(", ")})` : ""}, {b.infants} infants</dd></div>
                    <div><dt>Quoted total</dt><dd>{formatNaira(b.quoted_total) ?? "Not quoted"}</dd></div>
                    {can("payments.view") && <div><dt>Paid</dt><dd>{formatNaira(paid)}</dd></div>}
                    {b.room_preference && <div><dt>Room</dt><dd>{b.room_preference}</dd></div>}
                    {b.special_assistance && <div><dt>Assistance</dt><dd>{b.special_assistance}</dd></div>}
                    {b.message && <div><dt>Message</dt><dd>{b.message}</dd></div>}
                    {b.cancellation_reason && <div><dt>Cancelled because</dt><dd>{b.cancellation_reason}</dd></div>}
                  </dl>
                  {trav.length > 0 && (<><h3>Named travellers</h3><ul className="plain-list">{trav.map((t) => (<li key={t.id}>{t.full_name} · {t.traveller_type}{t.age != null ? `, ${t.age}` : ""}</li>))}</ul></>)}
                </section>

                <section>
                  {can("bookings.manage") && !closed && (
                    <>
                      <h2>Change status</h2>
                      <div className="inline-form">
                        <select value={status} onChange={(e) => setStatus(e.target.value)}>
                          <option value="">Choose status</option>
                          {STATUSES.filter((s) => s !== b.status).map((s) => (<option key={s} value={s}>{STATUS_LABEL(s)}</option>))}
                        </select>
                        <input placeholder={status === "cancelled" ? "Reason (required)" : "Note (optional)"} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
                        <button className="btn btn--primary btn--sm" disabled={!status}
                          onClick={() => run(() => supabase.rpc("set_booking_status", { p_booking: id, p_status: status, p_note: reason || null }), () => { setStatus(""); setReason(""); })}><span>Update</span></button>
                      </div>
                    </>
                  )}
                  {can("payments.record") && (
                    <>
                      <h2>Record bank transfer</h2>
                      <div className="inline-form">
                        <input type="number" min="1" placeholder="Amount (NGN)" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} />
                        <input placeholder="Transfer reference" value={pay.ref} onChange={(e) => setPay({ ...pay, ref: e.target.value })} maxLength={300} />
                        <button className="btn btn--primary btn--sm" disabled={!pay.amount || pay.ref.length < 4}
                          onClick={() => run(() => supabase.rpc("record_manual_payment", { p_booking: id, p_amount: Number(pay.amount), p_reference: pay.ref }), () => setPay({ amount: "", ref: "" }))}><span>Record</span></button>
                      </div>
                    </>
                  )}
                  {pays.length > 0 && (<><h3>Payments</h3><ul className="admin-list">{pays.map((p) => (<li key={p.id}><span>{formatNaira(Number(p.amount))} · {p.reference_note}</span><Badge status={p.status} /><small>{when(p.paid_at)}</small></li>))}</ul></>)}

                  <h2>Internal notes</h2>
                  {can("bookings.manage") && (
                    <div className="inline-form">
                      <input placeholder="Add a note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
                      <button className="btn btn--secondary btn--sm" disabled={note.trim().length < 2}
                        onClick={() => run(() => supabase.from("booking_notes").insert({ booking_id: id, body: note.trim(), author_id: session!.user.id }), () => setNote(""))}><span>Add</span></button>
                    </div>
                  )}
                  <ul className="admin-list">{notes.length === 0 && <li>No notes.</li>}{notes.map((n) => (<li key={n.id}><span>{n.body}</span><small>{when(n.created_at)}</small></li>))}</ul>

                  <h2>History</h2>
                  <ul className="admin-list">{hist.map((h) => (<li key={h.id}><span>{h.from_status ? `${STATUS_LABEL(h.from_status)} → ` : ""}{STATUS_LABEL(h.to_status)}{h.note ? ` · ${h.note}` : ""}</span><small>{when(h.created_at)}</small></li>))}</ul>
                </section>
              </div>
            </>
          );
        }}
      </Async>
    </>
  );
}
