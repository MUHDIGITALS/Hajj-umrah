import { useState } from "react";
import { useAuth } from "../../lib/auth";
import { useLoad } from "../../hooks/useLoad";
import { useSearchParams } from "../../router";
import { AI, Badge, Btn, Check, Field, Modal, Notice, errMsg, fmtDate, fmtDateTime, label, money, opts, rpc, todayISO, useFeedback, type Rec } from "./kit";
import Crud, { BookingPicker, useStaffDirectory } from "./Crud";

function AskText({ title, fieldLabel, required = true, onSubmit, onClose }: { title: string; fieldLabel: string; required?: boolean; onSubmit: (t: string) => Promise<void>; onClose: () => void }) {
  const [t, setT] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" disabled={busy || (required && t.trim().length < 3)} onClick={async () => { setBusy(true); await onSubmit(t.trim()); setBusy(false); }}>Confirm</Btn></>}>
      <Field label={fieldLabel} required={required}><textarea rows={3} value={t} maxLength={1000} onChange={(e) => setT(e.target.value)} /></Field>
    </Modal>
  );
}

/* ---------------- payments ---------------- */
export function Payments() {
  const { can } = useAuth();
  const { toast } = useFeedback();
  const params = useSearchParams();
  const [record, setRecord] = useState(!!params.get("record"));
  const [n, setN] = useState(0);
  const [ask, setAsk] = useState<Rec | null>(null);
  const staff = useStaffDirectory();
  const [sum] = useLoad(() => rpc<Rec>("dashboard_analytics", { p_from: todayISO(), p_to: todayISO() }), [n]);
  const act = async (id: string, status: "successful" | "failed", note?: string) => {
    try { await rpc("verify_payment", { p_id: id, p_status: status, p_note: note ?? null }); toast(status === "successful" ? "Payment verified." : "Payment marked failed."); setAsk(null); setN((x) => x + 1); }
    catch (e) { toast(errMsg(e), "bad"); }
  };
  return (
    <>
      <Notice tone="warn">Online payment processing is switched off. No payment provider has been approved, so no transaction here is automatic. Staff record bank transfers and verify them manually.</Notice>
      {sum.status === "ok" && sum.data.kpis?.payments_total != null && (
        <div className="ad-kpis" style={{ marginTop: 0, marginBottom: 18 }}>
          <div className="ad-kpi"><span className="ad-kpi-ico"><AI name="card" size={24} /></span><div><small>Verified payments (all time)</small><strong>{money(sum.data.kpis.payments_total)}</strong></div></div>
          <div className="ad-kpi"><span className="ad-kpi-ico gold"><AI name="receipt" size={24} /></span><div><small>Outstanding balances</small><strong>{money(sum.data.kpis.outstanding_payments)}</strong><em>Quoted minus verified payments</em></div></div>
          <div className="ad-kpi"><span className="ad-kpi-ico"><AI name="card" size={24} /></span><div><small>Awaiting verification</small><strong>{sum.data.outstanding_actions?.pending_payments ?? 0}</strong></div></div>
        </div>
      )}
      <Crud<Rec> key={n} table="payments" select="*, bookings(reference,lead_name)" title="Payments" noun="payment" subtitle="Bank transfer records and their verification status."
        orderBy={{ col: "paid_at" }} searchCols={["reference_note", "notes"]} searchPlaceholder="Payment reference or note"
        filters={[{ name: "status", label: "Status", options: opts(["pending", "successful", "failed", "refunded"]) }, { name: "method", label: "Method", options: opts(["bank_transfer", "gateway"]) }]}
        headerActions={can("payments.record") ? <Btn kind="gold" icon="plus" onClick={() => setRecord(true)}>Record payment</Btn> : undefined}
        columns={[{ key: "d", header: "Date", render: (r) => fmtDate(r.paid_at) }, { key: "r", header: "Reference", render: (r) => <>{r.reference_note}{r.notes && <span className="ad-sub">{r.notes}</span>}</> },
          { key: "b", header: "Booking", render: (r) => <>{r.bookings?.reference}<span className="ad-sub">{r.bookings?.lead_name}</span></> }, { key: "a", header: "Amount", className: "num", render: (r) => <b>{money(r.amount)}</b> },
          { key: "m", header: "Method", render: (r) => label(r.method) }, { key: "s", header: "Status", render: (r) => <Badge status={r.status} /> }, { key: "by", header: "Recorded by", render: (r) => staff.find((s) => s.id === r.recorded_by)?.full_name ?? "—" }]}
        rowActions={(r) => can("payments.record") && r.status === "pending" ? <><Btn size="sm" icon="check" onClick={() => act(r.id, "successful")}>Verify</Btn><Btn size="sm" kind="danger" onClick={() => setAsk(r)}>Reject</Btn></> : null}
        fields={[]} />
      {record && <RecordPayment defaultBooking={params.get("booking")} onClose={() => setRecord(false)} onSaved={() => { setRecord(false); setN((x) => x + 1); }} />}
      {ask && <AskText title="Reject this payment" fieldLabel="Reason" onClose={() => setAsk(null)} onSubmit={(t) => act(ask.id, "failed", t)} />}
    </>
  );
}

function RecordPayment({ defaultBooking, onClose, onSaved }: { defaultBooking: string | null; onClose: () => void; onSaved: () => void }) {
  const { toast } = useFeedback();
  const [f, setF] = useState({ booking: defaultBooking, amount: "", reference: "", date: todayISO(), notes: "", verified: false });
  const [err, setErr] = useState("");
  const save = async () => {
    setErr("");
    try {
      await rpc("record_payment", { p_booking: f.booking, p_amount: Number(f.amount), p_reference: f.reference, p_paid_at: new Date(`${f.date}T12:00:00`).toISOString(), p_verified: f.verified, p_notes: f.notes || null });
      toast(f.verified ? "Payment recorded and verified." : "Payment recorded, awaiting verification."); onSaved();
    } catch (e) { setErr(errMsg(e)); }
  };
  return (
    <Modal title="Record bank transfer" onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" disabled={!f.booking || !f.amount || f.reference.trim().length < 4} onClick={save}>Record payment</Btn></>}>
      {err && <Notice tone="bad">{err}</Notice>}
      <div className="ad-form" style={{ gridTemplateColumns: "1fr" }}>
        <BookingPicker value={f.booking} onChange={(v) => setF({ ...f, booking: v })} />
        <Field label="Amount (NGN)" required><input type="number" min={1} value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
        <Field label="Transfer reference" required><input value={f.reference} maxLength={300} onChange={(e) => setF({ ...f, reference: e.target.value })} /></Field>
        <Field label="Payment date"><input type="date" max={todayISO()} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <Field label="Supporting notes"><textarea rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
        <Check checked={f.verified} onChange={(v) => setF({ ...f, verified: v })}>I have confirmed this transfer in the company bank statement. Leave unticked to record it as pending for a second check.</Check>
      </div>
    </Modal>
  );
}

/* ---------------- refunds ---------------- */
export function Refunds() {
  const { can, session } = useAuth();
  const { toast } = useFeedback();
  const [n, setN] = useState(0);
  const [ask, setAsk] = useState<{ r: Rec; to: "approved" | "rejected" | "processed" } | null>(null);
  const decide = async (id: string, status: string, note?: string, reference?: string) => {
    try { await rpc("decide_refund", { p_id: id, p_status: status, p_note: note ?? null, p_reference: reference ?? null }); toast("Refund updated."); setAsk(null); setN((x) => x + 1); }
    catch (e) { toast(errMsg(e), "bad"); }
  };
  return (
    <>
      <Notice tone="warn">Refunds here are records and approvals only. This system does not send money. "Refunded" means a person has paid the customer outside the system and entered the reference. Refund terms must follow the policy management has approved.</Notice>
      <Crud<Rec> key={n} table="refunds" select="*, bookings(reference,lead_name)" title="Refunds" noun="refund request" subtitle="Request, review, approve and record refunds with a full audit trail."
        orderBy={{ col: "created_at" }} searchCols={["reason", "decision_note"]} filters={[{ name: "status", label: "Status", options: opts(["requested", "under_review", "approved", "rejected", "processed"]) }]}
        canCreate={can("refunds.manage")} toRow={(v) => ({ ...v, status: "requested", requested_by: session!.user.id })}
        columns={[{ key: "d", header: "Requested", render: (r) => fmtDateTime(r.created_at) }, { key: "b", header: "Booking", render: (r) => <>{r.bookings?.reference}<span className="ad-sub">{r.bookings?.lead_name}</span></> },
          { key: "a", header: "Amount", className: "num", render: (r) => <b>{money(r.amount)}</b> }, { key: "r", header: "Reason", render: (r) => <>{r.reason}{r.decision_note && <span className="ad-sub">Decision: {r.decision_note}</span>}{r.processed_reference && <span className="ad-sub">Paid ref: {r.processed_reference}</span>}</> }, { key: "s", header: "Status", render: (r) => <Badge status={r.status} text={r.status === "processed" ? "Refunded (recorded)" : undefined} /> }]}
        rowActions={(r) => (<>
          {can("refunds.manage") && r.status === "requested" && <Btn size="sm" onClick={() => decide(r.id, "under_review")}>Start review</Btn>}
          {can("refunds.approve") && ["requested", "under_review"].includes(r.status) && <><Btn size="sm" icon="check" onClick={() => setAsk({ r, to: "approved" })}>Approve</Btn><Btn size="sm" kind="danger" onClick={() => setAsk({ r, to: "rejected" })}>Reject</Btn></>}
          {can("refunds.approve") && r.status === "approved" && <Btn size="sm" onClick={() => setAsk({ r, to: "processed" })}>Record as refunded</Btn>}
        </>)}
        fields={[{ name: "booking_id", label: "Booking", type: "booking", required: true }, { name: "amount", label: "Refund amount (NGN)", type: "number", required: true, min: 1, help: "Cannot exceed verified payments on the booking, minus other refunds." }, { name: "reason", label: "Reason", type: "textarea", required: true, rows: 3 }]} />
      {ask && <AskText title={ask.to === "approved" ? "Approve refund" : ask.to === "rejected" ? "Reject refund" : "Record refund as paid"} fieldLabel={ask.to === "processed" ? "Bank reference of the refund you paid" : "Decision note"}
        onClose={() => setAsk(null)} onSubmit={(t) => (ask.to === "processed" ? decide(ask.r.id, "processed", undefined, t) : decide(ask.r.id, ask.to, t))} />}
    </>
  );
}

