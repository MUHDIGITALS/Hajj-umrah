import { useState } from "react";
import { useAuth } from "../../lib/auth";
import { useLoad } from "../../hooks/useLoad";
import { Link } from "../../router";
import { AI, Badge, BtnLink, Card, DataTable, Empty, LoadView, Notice, addDays, fmtDate, fmtDateTime, iso, label, money, num, rpc, todayISO, type IconName, type Rec } from "./kit";
import { ColumnChart, Donut, HBars, LineChart, Sparkline } from "./charts";

type Range = "today" | "7" | "30" | "90" | "year" | "custom";
const RANGES: [Range, string][] = [["today", "Today"], ["7", "Last 7 days"], ["30", "Last 30 days"], ["90", "Last 90 days"], ["year", "This year"], ["custom", "Custom"]];
function bounds(r: Range, from: string, to: string): [string, string] {
  const now = new Date();
  if (r === "today") return [iso(now), iso(now)];
  if (r === "year") return [`${now.getFullYear()}-01-01`, iso(now)];
  if (r === "custom") return [from || iso(addDays(now, -29)), to || iso(now)];
  return [iso(addDays(now, -(Number(r) - 1))), iso(now)];
}
const STATUS_COLOR: Record<string, string> = { confirmed: "#101d2b", completed: "#3f5e7d", new: "#e0b44c", pending_review: "#c99a36", awaiting_payment: "#e5c578", payment_received: "#2f7d4f", processing: "#4a89c8", cancelled: "#d9372f" };
const greeting = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; };

export default function Dashboard() {
  const { staff, can } = useAuth();
  const [range, setRange] = useState<Range>("30");
  const [cf, setCf] = useState("");
  const [ct, setCt] = useState("");
  const [from, to] = bounds(range, cf, ct);
  const [state, retry] = useLoad(() => rpc<Rec>("dashboard_analytics", { p_from: from, p_to: to }), [from, to]);
  const first = staff!.full_name.split(" ")[0];

  return (
    <>
      <section className="ad-hero" aria-label="Welcome">
        <div className="ad-hero-img" style={{ backgroundImage: "url(/hero.jpg)" }} aria-hidden="true" />
        <div className="ad-hero-copy"><h1>{greeting()}, {first}</h1><p>Here is what is happening across Wetravels today.</p></div>
        <div className="ad-hero-actions">
          {can("reports.view") && <BtnLink to="/admin/reports" icon="download">Export report</BtnLink>}
          {can("bookings.manage") && <BtnLink to="/admin/bookings?id=new" kind="gold" icon="plus">Create booking</BtnLink>}
        </div>
      </section>

      <div className="ad-range" style={{ marginTop: 18 }} role="group" aria-label="Date range">
        {RANGES.map(([k, l]) => <button key={k} className={range === k ? "is-active" : ""} onClick={() => setRange(k)}>{l}</button>)}
        {range === "custom" && (<><input type="date" aria-label="From" value={cf || from} max={ct || todayISO()} onChange={(e) => setCf(e.target.value)} /><span>to</span><input type="date" aria-label="To" value={ct || to} max={todayISO()} onChange={(e) => setCt(e.target.value)} /></>)}
      </div>

      <LoadView state={state} retry={retry}>
        {(d) => {
          const k: Rec = d.kpis ?? {};
          const trend: Rec[] = d.bookings_trend ?? [];
          const spark = trend.map((t) => Number(t.bookings));
          const delta = (v: number | null | undefined) => v == null ? <em>vs previous period: n/a</em> : <em className={v >= 0 ? "up" : "down"}>{v >= 0 ? "▲" : "▼"} {Math.abs(v)}% vs previous period</em>;
          const cards: { l: string; v: string | number | null; icon: IconName; gold?: boolean; to?: string; note?: JSX.Element | string; spark?: boolean }[] = [
            { l: "Total bookings", v: k.total_bookings, icon: "calendar", to: "/admin/bookings", note: "All time", spark: true },
            { l: "New bookings", v: k.new_bookings, icon: "plus", gold: true, to: "/admin/bookings", note: delta(k.new_bookings_delta) },
            { l: "Pending bookings", v: k.pending_bookings, icon: "clock", gold: true, to: "/admin/bookings?status=pending_review" },
            { l: "Confirmed bookings", v: k.confirmed_bookings, icon: "check", to: "/admin/bookings?status=confirmed" },
            { l: "Total pilgrims", v: k.total_pilgrims, icon: "users", to: "/admin/pilgrims", note: "Travellers on active bookings" },
            { l: "Active Umrah packages", v: k.active_packages, icon: "package", gold: true, to: "/admin/packages" },
            { l: "New enquiries", v: k.new_enquiries, icon: "mail", to: "/admin/enquiries?status=new" },
            { l: "Visas in progress", v: k.visas_in_progress, icon: "visa", gold: true, to: "/admin/visas" },
            { l: "Payments received", v: k.payments_received != null ? money(k.payments_received) : null, icon: "card", to: "/admin/payments", note: delta(k.payments_delta) },
            { l: "Outstanding payments", v: k.outstanding_payments != null ? money(k.outstanding_payments) : null, icon: "receipt", gold: true, to: "/admin/reports", note: "Quoted minus verified payments" },
          ];
          const labelsDay = trend.map((t) => fmtDate(t.day).replace(/ \d{4}$/, ""));
          const statusData = ((d.status_distribution ?? []) as Rec[]).map((s) => ({ label: label(s.status), value: Number(s.bookings), color: STATUS_COLOR[s.status] ?? "#8a94a0" }));
          const rev: Rec[] = d.revenue_trend ?? [];
          const mo: Rec[] = d.monthly_activity ?? [];
          const conv: Rec | null = d.enquiry_conversion;
          const act: Rec = d.outstanding_actions ?? {};
          const actions: [string, number | null, string][] = [
            ["Unassigned new enquiries", act.unassigned_enquiries, "/admin/enquiries?status=new"], ["Overdue follow-ups", act.overdue_followups, "/admin/followups"],
            ["Payments awaiting verification", act.pending_payments, "/admin/payments"], ["Refund requests to decide", act.refund_requests, "/admin/refunds"],
            ["Visas needing documents", act.visas_need_documents, "/admin/visas"], ["Documents awaiting verification", act.documents_unverified, "/admin/documents"],
            ["Articles awaiting review", act.articles_in_review, "/admin/journal"],
          ];
          return (
            <>
              {(d.alerts as Rec[]).length > 0 && <div style={{ marginTop: 16 }}>{(d.alerts as Rec[]).map((a) => <Notice key={a.text} tone={a.level === "warn" ? "warn" : "info"}><Link to={a.to}>{a.text}</Link></Notice>)}</div>}
              <div className="ad-kpis">
                {cards.filter((c) => c.v != null).map((c) => {
                  const body = (<>
                    <span className={`ad-kpi-ico${c.gold ? " gold" : ""}`}><AI name={c.icon} size={24} /></span>
                    <div><small>{c.l}</small><strong>{typeof c.v === "number" ? num(c.v) : c.v}</strong>{c.note && (typeof c.note === "string" ? <em>{c.note}</em> : c.note)}</div>
                    {c.spark && <Sparkline values={spark} />}
                  </>);
                  return c.to ? <Link key={c.l} to={c.to} className="ad-kpi">{body}</Link> : <div key={c.l} className="ad-kpi">{body}</div>;
                })}
              </div>

              {d.bookings_trend && (
                <div className="ad-grid2">
                  <Card title={<><AI name="chart" /> Booking overview</>}>
                    {trend.length === 0 ? <Empty title="No bookings in this period" /> :
                      <LineChart labels={labelsDay} series={[{ name: "Bookings", color: "#101d2b", values: trend.map((t) => Number(t.bookings)) }, { name: "Confirmed", color: "#c99a36", values: trend.map((t) => Number(t.confirmed)) }]} />}
                  </Card>
                  <Card title={<><AI name="users" /> Booking status</>}>
                    {statusData.length === 0 ? <Empty title="No bookings in this period" /> : <Donut data={statusData} center="Total" />}
                  </Card>
                </div>
              )}

              <div className="ad-grid3">
                {d.revenue_trend && <Card title="Revenue & payments">{rev.length === 0 ? <Empty title="No verified payments in this period" /> : <LineChart money labels={rev.map((r) => fmtDate(r.day).replace(/ \d{4}$/, ""))} series={[{ name: "Verified payments", color: "#2f7d4f", values: rev.map((r) => Number(r.amount)) }]} height={200} />}</Card>}
                {d.package_popularity && <Card title="Package popularity">{(d.package_popularity as Rec[]).length === 0 ? <Empty title="No package bookings yet" /> : <HBars rows={(d.package_popularity as Rec[]).map((p) => ({ label: p.name, value: Number(p.bookings), sub: `${p.travellers} travellers` }))} />}</Card>}
                {conv && <Card title="Enquiry conversion">
                  <div className="ad-kv"><span>Enquiries received</span><b>{num(conv.enquiries)}</b></div>
                  <div className="ad-kv"><span>Converted to a booking</span><b>{num(conv.converted)}</b></div>
                  <div className="ad-kv"><span>Reservations made</span><b>{num(conv.bookings)}</b></div>
                  <div className="ad-kv"><span>Conversion rate</span><b>{Number(conv.enquiries) > 0 ? `${Math.round((Number(conv.converted) / Number(conv.enquiries)) * 1000) / 10}%` : "n/a"}</b></div>
                  <p style={{ color: "var(--muted)", fontSize: 13 }}>Converted = enquiries marked Converted or linked to a booking, among enquiries received in this period.</p>
                </Card>}
              </div>

              {d.monthly_activity && mo.length > 0 && <div style={{ marginTop: 20 }}><Card title="Monthly reservation activity"><ColumnChart name="bookings per month" labels={mo.map((m) => m.month)} values={mo.map((m) => Number(m.bookings))} /></Card></div>}

              <div className="ad-grid2e">
                {d.recent_bookings && (
                  <Card title={<><AI name="calendar" /> Recent bookings</>} actions={<Link to="/admin/bookings">View all →</Link>}>
                    <DataTable rows={d.recent_bookings as Rec[]} rowKey={(r) => r.id} cols={[
                      { key: "r", header: "Booking", render: (r) => <Link to={`/admin/bookings?id=${r.id}`}>{r.reference}</Link> },
                      { key: "l", header: "Lead", render: (r) => <>{r.lead_name}<span className="ad-sub">{r.package_name}</span></> },
                      { key: "t", header: "Travel", render: (r) => fmtDate(r.depart_date) },
                      { key: "s", header: "Status", render: (r) => <Badge status={r.status} /> }]} empty={<Empty title="No bookings yet" />} />
                  </Card>)}
                {d.recent_enquiries && (
                  <Card title={<><AI name="mail" /> Recent enquiries</>} actions={<Link to="/admin/enquiries">View all →</Link>}>
                    <DataTable rows={d.recent_enquiries as Rec[]} rowKey={(r) => r.id} cols={[
                      { key: "n", header: "Name", render: (r) => <Link to={`/admin/enquiries?id=${r.id}`}>{r.full_name}</Link> },
                      { key: "s", header: "Subject", render: (r) => r.subject || label(r.kind) },
                      { key: "d", header: "Received", render: (r) => fmtDateTime(r.created_at) },
                      { key: "st", header: "Status", render: (r) => <Badge status={r.status} /> }]} empty={<Empty title="No enquiries yet" />} />
                  </Card>)}
                {d.recent_payments && (
                  <Card title={<><AI name="card" /> Recent payments</>} actions={<Link to="/admin/payments">View all →</Link>}>
                    <DataTable rows={d.recent_payments as Rec[]} rowKey={(r) => r.id} cols={[
                      { key: "b", header: "Booking", render: (r) => <>{r.reference}<span className="ad-sub">{r.lead_name}</span></> },
                      { key: "a", header: "Amount", className: "num", render: (r) => money(r.amount) },
                      { key: "s", header: "Status", render: (r) => <Badge status={r.status} /> }]} empty={<Empty title="No payments recorded" />} />
                  </Card>)}
                {d.upcoming_departures && (
                  <Card title={<><AI name="plane" /> Upcoming departures</>} actions={<Link to="/admin/departures">View all →</Link>}>
                    <DataTable rows={d.upcoming_departures as Rec[]} rowKey={(r) => r.id} cols={[
                      { key: "p", header: "Package", render: (r) => <>{r.package_name}<span className="ad-sub">{label(r.season)}</span></> },
                      { key: "d", header: "Departs", render: (r) => fmtDate(r.depart_date) },
                      { key: "s", header: "Seats left", className: "num", render: (r) => (r.seats_left == null ? "No limit" : r.seats_left) }]} empty={<Empty title="No upcoming departures" text="Add departures to a package." />} />
                  </Card>)}
                <Card title={<><AI name="alert" /> Outstanding actions</>}>
                  {actions.filter(([, n]) => n != null).length === 0 ? <Empty title="Nothing to action" /> : (
                    <ul className="ad-list">{actions.filter(([, n]) => n != null).map(([t, n, to]) => <li key={t}><Link to={to}>{t}</Link><span className="ad-when"><Badge status={Number(n) > 0 ? "gold" : "ok"} text={String(n)} /></span></li>)}</ul>)}
                </Card>
                {d.latest_activity && (
                  <Card title={<><AI name="history" /> Latest staff activity</>} actions={<Link to="/admin/activity">Activity log →</Link>}>
                    {(d.latest_activity as Rec[]).length === 0 ? <Empty title="No activity yet" /> : <ul className="ad-list">{(d.latest_activity as Rec[]).map((a) => <li key={a.id}><span>{a.actor_name ?? "System"} · {label(a.action)} · {label(a.entity)}</span><span className="ad-when">{fmtDateTime(a.created_at)}</span></li>)}</ul>}
                  </Card>)}
              </div>
            </>
          );
        }}
      </LoadView>

      <h2 style={{ margin: "26px 0 12px", fontSize: 18, color: "var(--navy)" }}><AI name="bolt" /> Quick actions</h2>
      <div className="ad-quick">
        {can("packages.manage") && <Link to="/admin/packages?id=new"><AI name="package" />Add package</Link>}
        {can("bookings.manage") && <Link to="/admin/bookings?id=new"><AI name="calendar" />Create booking</Link>}
        {(can("pilgrims.manage") || can("bookings.manage")) && <Link to="/admin/pilgrims?new=1"><AI name="users" />Register pilgrim</Link>}
        {can("enquiries.manage") && <Link to="/admin/enquiries"><AI name="mail" />Review enquiries</Link>}
        {can("payments.record") && <Link to="/admin/payments?record=1"><AI name="card" />Record payment</Link>}
        {can("visas.manage") && <Link to="/admin/visas?new=1"><AI name="visa" />Add visa application</Link>}
        {can("content.manage") && <Link to="/admin/journal?new=1"><AI name="pen" />Publish article</Link>}
        {can("content.manage") && <Link to="/admin/gallery?new=1"><AI name="image" />Upload media</Link>}
      </div>
    </>
  );
}
