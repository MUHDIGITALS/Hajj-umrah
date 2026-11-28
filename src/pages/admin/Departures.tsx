import { useEffect, useState } from "react";
import { useLoad } from "../../hooks/useLoad";
import { Link } from "../../router";
import { Badge, Card, DataTable, Empty, FilterSelect, LoadView, PageHeader, Pagination, SearchBox, downloadCsv, fmtDate, label, rpc, useDebounced, type Rec } from "./kit";
import { Btn } from "./kit";

export default function Departures() {
  const [q, setQ] = useState("");
  const [season, setSeason] = useState("");
  const [when, setWhen] = useState("upcoming");
  const [page, setPage] = useState(0);
  const dq = useDebounced(q);
  const size = 15;
  const [state, retry] = useLoad(() => rpc<{ total: number; rows: Rec[] }>("admin_departures", { p_search: dq, p_season: season, p_when: when, p_limit: size, p_offset: page * size }), [dq, season, when, page]);
  useEffect(() => setPage(0), [dq, season, when]);
  return (
    <>
      <PageHeader title="Accommodation & Departures" subtitle="Every departure across all packages with seats, bookings and the hotels set for that package. Edit dates and hotels inside the package."
        actions={state.status === "ok" ? <Btn icon="download" onClick={() => downloadCsv("departures.csv", state.data.rows.map((r) => ({ package: r.package_name, period: r.season, departs: r.depart_date, returns: r.return_date, airline: r.airline, capacity: r.capacity, seats_left: r.seats_left, bookings: r.bookings, hotels: r.hotels, public: r.published })))}>Export CSV</Btn> : undefined} />
      <Card pad={false}><div className="ad-card-body">
        <div className="ad-toolbar"><SearchBox value={q} onChange={setQ} placeholder="Package or airline" />
          <FilterSelect label="Period" value={season} onChange={setSeason} options={[{ value: "december", label: "December" }, { value: "january", label: "January" }, { value: "ramadan", label: "Ramadan" }, { value: "other", label: "Other" }]} />
          <FilterSelect label="When" value={when} onChange={setWhen} all="All dates" options={[{ value: "upcoming", label: "Upcoming" }, { value: "past", label: "Past" }]} /></div>
        <LoadView state={state} retry={retry}>
          {({ rows, total }) => (<>
            <DataTable rows={rows} rowKey={(r) => r.id} empty={<Empty title="No departures" text="Add departures inside a package." />} cols={[
              { key: "p", header: "Package", render: (r) => <><Link to={`/admin/packages?id=${r.package_id}`}>{r.package_name}</Link><span className="ad-sub">{label(r.season)}</span></> },
              { key: "d", header: "Dates", render: (r) => <>{fmtDate(r.depart_date)}<span className="ad-sub">to {fmtDate(r.return_date)}{r.duration_nights ? ` · ${r.duration_nights} nights` : ""}</span></> },
              { key: "a", header: "Airline", render: (r) => r.airline ?? "—" }, { key: "h", header: "Hotels", render: (r) => r.hotels ?? "Not set" },
              { key: "c", header: "Capacity", className: "num", render: (r) => r.capacity ?? "No limit" }, { key: "b", header: "Booked", className: "num", render: (r) => `${r.booked} (${r.bookings} bookings)` },
              { key: "l", header: "Seats left", className: "num", render: (r) => (r.seats_left == null ? "—" : r.seats_left) }, { key: "s", header: "Public", render: (r) => <Badge status={r.published ? "published" : "draft"} text={r.published ? "Published" : "Hidden"} /> }]} />
            <Pagination page={page} pageSize={size} total={total} onPage={setPage} />
          </>)}
        </LoadView>
      </div></Card>
    </>
  );
}
