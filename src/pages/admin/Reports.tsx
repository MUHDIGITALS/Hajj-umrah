import { useState } from "react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";
import { useLoad } from "../../hooks/useLoad";
import { Btn, Card, DataTable, Empty, LoadView, Notice, PageHeader, Tabs, addDays, downloadCsv, fmtDate, iso, label, money, rpc, todayISO, type Rec } from "./kit";

interface Def { id: string; title: string; perm: string; method: string; money?: string[] }
const REPORTS: Def[] = [
  { id: "bookings", title: "Bookings", perm: "bookings.view", method: "Every booking created in the date range, one row each. Travellers = adults + children + infants." },
  { id: "packages", title: "Package performance", perm: "bookings.view", method: "Bookings created in the range, grouped by package, excluding cancelled bookings. Confirmed counts bookings whose status is Confirmed or Completed." },
  { id: "pilgrims", title: "Pilgrim counts", perm: "pilgrims.view", method: "Named travellers on non-cancelled bookings created in the range, grouped by package and departure date." },
  { id: "revenue", title: "Revenue", perm: "payments.view", method: "Verified (successful) payments by the month they were paid. Pending and failed payments are not counted. Refunds are not deducted here.", money: ["collected"] },
  { id: "payments", title: "Payments", perm: "payments.view", method: "Every payment record dated within the range, whatever its status.", money: ["amount"] },
  { id: "outstanding", title: "Outstanding payments", perm: "payments.view", method: "Non-cancelled bookings created in the range that have a quoted total. Balance = quoted total minus verified payments. Bookings with no quote are excluded.", money: ["quoted", "paid", "balance"] },
  { id: "enquiries", title: "Enquiries", perm: "enquiries.manage", method: "Enquiries received in the range, counted by type and status." },
  { id: "hajj", title: "Hajj interest", perm: "enquiries.manage", method: "Each Hajj interest registration received in the range with its current status and follow-up date." },
  { id: "visas", title: "Visa processing", perm: "visas.view", method: "Visa applications created in the range, counted by current processing status." },
  { id: "staff_activity", title: "Staff activity", perm: "audit.view", method: "Audit-log events in the range, counted per staff member, record type and action." },
];

export default function Reports({ finance = false }: { finance?: boolean }) {
  const { can } = useAuth();
  const list = REPORTS.filter((r) => can(r.perm) && (!finance || ["revenue", "payments", "outstanding"].includes(r.id)));
  const [id, setId] = useState(list[0]?.id ?? "");
  const [from, setFrom] = useState(iso(addDays(new Date(), -89)));
  const [to, setTo] = useState(todayISO());
  const def = list.find((r) => r.id === id);
  const [state, retry] = useLoad(async () => (def ? rpc<Rec[]>("report_data", { p_kind: def.id, p_from: from, p_to: to }) : []), [id, from, to]);
  if (!def) return <Empty title="No reports available" text="Your role does not include any report permissions." />;
  const fmt = (k: string, v: unknown) => (v == null || v === "" ? "—" : def.money?.includes(k) ? money(v as number) : /(date|_on|created|received|departs|depart_date)$/.test(k) && typeof v === "string" ? fmtDate(v) : typeof v === "string" ? label(v) : String(v));
  return (
    <>
      <PageHeader title={finance ? "Financial Reports" : "Reports & Analytics"} subtitle="Every figure is calculated from live records. The calculation method is shown under each report." actions={state.status === "ok" && state.data.length > 0 ? <><Btn icon="print" onClick={() => window.print()}>Print</Btn><Btn icon="download" onClick={() => { downloadCsv(`${def.id}-${from}-to-${to}.csv`, state.data); void supabase.rpc("log_staff_event", { p_action: "report_export", p_entity: def.id }); }}>Download CSV</Btn></> : undefined} />
      <Tabs active={id} onChange={setId} tabs={list.map((r) => ({ id: r.id, label: r.title }))} />
      <div className="ad-toolbar ad-no-print">
        <label className="ad-filter"><span>From</span><input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="ad-filter"><span>To</span><input type="date" value={to} min={from} max={todayISO()} onChange={(e) => setTo(e.target.value)} /></label>
        {[["Last 30 days", 29], ["Last 90 days", 89], ["Last 12 months", 364]].map(([l, d]) => <Btn key={l as string} size="sm" onClick={() => { setFrom(iso(addDays(new Date(), -(d as number)))); setTo(todayISO()); }}>{l as string}</Btn>)}
      </div>
      <Card title={`${def.title} · ${fmtDate(from)} to ${fmtDate(to)}`}>
        <Notice tone="info"><b>How this is calculated:</b> {def.method}</Notice>
        <LoadView state={state} retry={retry}>
          {(rows) => rows.length === 0 ? <Empty title="No records in this period" /> : (
            <DataTable rows={rows} rowKey={(r) => JSON.stringify(r)} cols={Object.keys(rows[0]).map((k) => ({ key: k, header: label(k), className: def.money?.includes(k) || typeof rows[0][k] === "number" ? "num" : undefined, render: (r: Rec) => fmt(k, r[k]) }))} />
          )}
        </LoadView>
      </Card>
    </>
  );
}
