import { supabase } from "../../lib/supabase";
import { useLoad } from "../../hooks/useLoad";
import { formatNaira } from "../../services/api";
import Async from "../../components/ui/Async";
import { Link } from "../../router";
import { Badge, when } from "./ui";

interface Summary {
  total_enquiries: number | null; new_enquiries: number | null;
  total_bookings: number | null; pending_bookings: number | null; confirmed_bookings: number | null;
  payments_received_total: number | null; outstanding_payment_records: number | null; published_packages: number;
  recent_enquiries: { id: string; kind: string; full_name: string; status: string; created_at: string }[] | null;
  recent_bookings: { id: string; reference: string; lead_name: string; status: string; created_at: string }[] | null;
}

export default function Dashboard() {
  const [state, retry] = useLoad(async () => {
    const { data, error } = await supabase.rpc("dashboard_summary");
    if (error) throw error;
    return data as Summary;
  }, []);
  return (
    <>
      <h1>Dashboard</h1>
      <Async state={state} retry={retry}>
        {(s) => {
          const cards: [string, string | number | null][] = [
            ["New enquiries", s.new_enquiries], ["Total enquiries", s.total_enquiries],
            ["Pending bookings", s.pending_bookings], ["Confirmed bookings", s.confirmed_bookings],
            ["Awaiting payment", s.outstanding_payment_records],
            ["Payments received", s.payments_received_total != null ? formatNaira(s.payments_received_total) : null],
            ["Published packages", s.published_packages],
          ];
          return (
            <>
              <div className="stat-grid">
                {cards.filter(([, v]) => v != null).map(([k, v]) => (<div className="stat" key={k}><small>{k}</small><strong>{v}</strong></div>))}
              </div>
              <div className="admin-cols">
                {s.recent_bookings && (
                  <section><h2>Recent bookings</h2>
                    <ul className="admin-list">{s.recent_bookings.length === 0 && <li>None yet.</li>}
                      {s.recent_bookings.map((b) => (<li key={b.id}><Link to={`/admin/bookings?id=${b.id}`}>{b.reference} · {b.lead_name}</Link><Badge status={b.status} /><small>{when(b.created_at)}</small></li>))}
                    </ul></section>
                )}
                {s.recent_enquiries && (
                  <section><h2>Recent enquiries</h2>
                    <ul className="admin-list">{s.recent_enquiries.length === 0 && <li>None yet.</li>}
                      {s.recent_enquiries.map((e) => (<li key={e.id}><Link to={`/admin/enquiries?id=${e.id}`}>{e.full_name} · {e.kind.replace("_", " ")}</Link><Badge status={e.status} /><small>{when(e.created_at)}</small></li>))}
                    </ul></section>
                )}
              </div>
            </>
          );
        }}
      </Async>
    </>
  );
}
