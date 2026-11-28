import { useEffect, useState } from "react";
import { useAuth } from "../../lib/auth";
import { friendlyError, supabase } from "../../lib/supabase";
import { useLoad } from "../../hooks/useLoad";
import { useNavigate, useSearchParams } from "../../router";
import { formatNaira } from "../../services/api";
import Async from "../../components/ui/Async";
import { Badge } from "./ui";

interface Pkg {
  id: string; slug: string; name: string; category: string; summary: string | null; description: string | null; status: string;
  price_adult: number | null; price_child: number | null; price_infant: number | null; visa_fee: number | null; price_approved: boolean;
  transfers: string | null; flight_info: string | null; booking_conditions: string | null; inclusions: string[]; exclusions: string[]; image_path: string | null; image_alt: string | null;
}
interface Dep { id: string; season: string; depart_date: string; return_date: string; duration_nights: number | null; capacity: number | null; airline: string | null; flight_info: string | null; published: boolean }

const blank = { name: "", slug: "", category: "standard", status: "draft" } as Partial<Pkg>;
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const num = (v: string) => (v.trim() === "" ? null : Number(v));
const lines = (v: string) => v.split("\n").map((x) => x.trim()).filter(Boolean);

export default function PackagesAdmin() {
  const params = useSearchParams();
  const navigate = useNavigate();
  const id = params.get("id");
  const { can } = useAuth();
  const [list, retry] = useLoad(async () => {
    const { data, error } = await supabase.from("packages").select("id,slug,name,category,status,price_adult,price_approved").order("sort_order").order("name");
    if (error) throw error;
    return data as Pick<Pkg, "id" | "slug" | "name" | "category" | "status" | "price_adult" | "price_approved">[];
  }, [id]);

  if (id) return <Editor id={id} back={() => navigate("/admin/packages")} />;
  return (
    <>
      <h1>Packages</h1>
      {can("packages.manage") && <button className="btn btn--primary btn--sm" onClick={() => navigate("/admin/packages?id=new")}><span>New package</span></button>}
      <Async state={list} retry={retry}>
        {(rows) => rows.length === 0 ? <p>No packages yet.</p> : (
          <div className="table-wrap"><table className="data-table">
            <thead><tr><th>Name</th><th>Type</th><th>Price</th><th>Status</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id} className="row-link" onClick={() => navigate(`/admin/packages?id=${r.id}`)}>
                <td>{r.name}</td><td>{r.category}</td>
                <td>{r.price_adult != null ? `${formatNaira(r.price_adult)}${r.price_approved ? "" : " (not approved)"}` : "·"}</td>
                <td><Badge status={r.status} /></td>
              </tr>))}</tbody>
          </table></div>
        )}
      </Async>
    </>
  );
}

function Editor({ id, back }: { id: string; back: () => void }) {
  const { can } = useAuth();
  const manage = can("packages.manage");
  const isNew = id === "new";
  const [state, reload] = useLoad<{ p: Partial<Pkg>; deps: Dep[] }>(async () => {
    if (isNew) return { p: blank, deps: [] };
    const [p, d] = await Promise.all([
      supabase.from("packages").select("*").eq("id", id).single(),
      supabase.from("package_departures").select("*").eq("package_id", id).order("depart_date"),
    ]);
    if (p.error) throw p.error;
    return { p: p.data, deps: (d.data ?? []) as Dep[] };
  }, [id]);
  const [f, setF] = useState<Partial<Pkg>>(blank);
  const [msg, setMsg] = useState("");
  const [ok, setOk] = useState("");
  useEffect(() => { if (state.status === "ok") setF(state.data.p); }, [state]);

  const set = <K extends keyof Pkg>(k: K, v: Pkg[K] | null) => setF((x) => ({ ...x, [k]: v }));

  const save = async () => {
    setOk(""); setMsg("");
    const row = {
      name: f.name?.trim(), slug: f.slug?.trim() || slugify(f.name ?? ""), category: f.category, status: f.status,
      summary: f.summary || null, description: f.description || null, transfers: f.transfers || null, flight_info: f.flight_info || null,
      booking_conditions: f.booking_conditions || null, inclusions: f.inclusions ?? [], exclusions: f.exclusions ?? [],
      price_adult: f.price_adult ?? null, price_child: f.price_child ?? null, price_infant: f.price_infant ?? null, visa_fee: f.visa_fee ?? null,
      price_approved: !!f.price_approved, image_path: f.image_path || null, image_alt: f.image_alt || null,
    };
    const q = isNew ? supabase.from("packages").insert(row).select("id").single() : supabase.from("packages").update(row).eq("id", id).select("id").single();
    const { data, error } = await q;
    if (error) return setMsg(friendlyError(error).replace("Something went wrong. Please try again.", error.message));
    setOk("Saved.");
    if (isNew && data) window.location.assign(`/admin/packages?id=${data.id}`);
    else reload();
  };

  const upload = async (file: File) => {
    const path = `packages/${Date.now()}-${slugify(file.name.replace(/\.[^.]+$/, ""))}.${file.name.split(".").pop()}`;
    const { error } = await supabase.storage.from("site-media").upload(path, file, { contentType: file.type });
    if (error) return setMsg(error.message);
    set("image_path", path);
  };

  return (
    <>
      <button className="btn btn--secondary btn--sm" onClick={back}><span>← All packages</span></button>
      <h1>{isNew ? "New package" : f.name || "Package"}</h1>
      <Async state={state} retry={reload}>
        {({ deps }) => (
          <>
            {msg && <p className="field-error" role="alert">{msg}</p>}
            {ok && <p role="status">{ok}</p>}
            <fieldset disabled={!manage} className="admin-form">
              <div className="form-grid">
                <label className="field-group"><span>Name</span><input value={f.name ?? ""} onChange={(e) => { set("name", e.target.value); if (isNew) set("slug", slugify(e.target.value)); }} /></label>
                <label className="field-group"><span>Slug</span><input value={f.slug ?? ""} onChange={(e) => set("slug", slugify(e.target.value))} /></label>
                <label className="field-group"><span>Type</span><select value={f.category} onChange={(e) => set("category", e.target.value)}>{["standard", "premium", "vvip", "visa_assistance"].map((c) => <option key={c}>{c}</option>)}</select></label>
                <label className="field-group"><span>Status</span><select value={f.status} onChange={(e) => set("status", e.target.value)}>{["draft", "published", "archived"].map((c) => <option key={c}>{c}</option>)}</select></label>
                <label className="field-group"><span>Adult price (NGN)</span><input type="number" min="0" value={f.price_adult ?? ""} onChange={(e) => set("price_adult", num(e.target.value))} /></label>
                <label className="field-group"><span>Child price</span><input type="number" min="0" value={f.price_child ?? ""} onChange={(e) => set("price_child", num(e.target.value))} /></label>
                <label className="field-group"><span>Infant price</span><input type="number" min="0" value={f.price_infant ?? ""} onChange={(e) => set("price_infant", num(e.target.value))} /></label>
                <label className="field-group"><span>Visa fee</span><input type="number" min="0" value={f.visa_fee ?? ""} onChange={(e) => set("visa_fee", num(e.target.value))} /></label>
              </div>
              <label className="check-row"><input type="checkbox" checked={!!f.price_approved} onChange={(e) => set("price_approved", e.target.checked)} /><span>Prices approved by management (prices are hidden from the public until this is ticked)</span></label>
              <label className="field-group"><span>Summary</span><input value={f.summary ?? ""} onChange={(e) => set("summary", e.target.value)} /></label>
              <label className="field-group"><span>Description</span><textarea rows={4} value={f.description ?? ""} onChange={(e) => set("description", e.target.value)} /></label>
              <div className="form-grid">
                <label className="field-group"><span>Inclusions (one per line)</span><textarea rows={5} value={(f.inclusions ?? []).join("\n")} onChange={(e) => set("inclusions", lines(e.target.value))} /></label>
                <label className="field-group"><span>Exclusions (one per line)</span><textarea rows={5} value={(f.exclusions ?? []).join("\n")} onChange={(e) => set("exclusions", lines(e.target.value))} /></label>
              </div>
              <label className="field-group"><span>Transfers</span><input value={f.transfers ?? ""} onChange={(e) => set("transfers", e.target.value)} /></label>
              <label className="field-group"><span>Flight information</span><input value={f.flight_info ?? ""} onChange={(e) => set("flight_info", e.target.value)} /></label>
              <label className="field-group"><span>Booking conditions</span><textarea rows={3} value={f.booking_conditions ?? ""} onChange={(e) => set("booking_conditions", e.target.value)} /></label>
              <div className="form-grid">
                <label className="field-group"><span>Image</span><input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} /><small>{f.image_path ?? "None"}</small></label>
                <label className="field-group"><span>Image description (alt text)</span><input value={f.image_alt ?? ""} onChange={(e) => set("image_alt", e.target.value)} /></label>
              </div>
              {manage && <button className="btn btn--primary" onClick={save}><span>Save package</span></button>}
            </fieldset>

            {!isNew && <Departures packageId={id} deps={deps} manage={manage} reload={reload} />}
          </>
        )}
      </Async>
    </>
  );
}

function Departures({ packageId, deps, manage, reload }: { packageId: string; deps: Dep[]; manage: boolean; reload: () => void }) {
  const [n, setN] = useState({ season: "december", depart_date: "", return_date: "", capacity: "", airline: "", price_adult: "" });
  const [msg, setMsg] = useState("");
  const add = async () => {
    const nights = n.depart_date && n.return_date ? Math.round((+new Date(n.return_date) - +new Date(n.depart_date)) / 864e5) : null;
    const { error } = await supabase.from("package_departures").insert({
      package_id: packageId, season: n.season, depart_date: n.depart_date, return_date: n.return_date, duration_nights: nights,
      capacity: num(n.capacity), airline: n.airline || null, price_adult: num(n.price_adult), published: false,
    });
    if (error) setMsg(error.message); else { setMsg(""); setN({ ...n, depart_date: "", return_date: "", capacity: "" }); reload(); }
  };
  const toggle = async (d: Dep) => {
    const { error } = await supabase.from("package_departures").update({ published: !d.published }).eq("id", d.id);
    if (error) setMsg(error.message); else reload();
  };
  const del = async (d: Dep) => {
    if (!window.confirm("Delete this departure?")) return;
    const { error } = await supabase.from("package_departures").delete().eq("id", d.id);
    if (error) setMsg("This departure cannot be deleted. It may have bookings. Unpublish it instead."); else reload();
  };
  return (
    <>
      <h2>Departures</h2>
      {msg && <p className="field-error" role="alert">{msg}</p>}
      <div className="table-wrap"><table className="data-table">
        <thead><tr><th>Period</th><th>Departs</th><th>Returns</th><th>Seats</th><th>Airline</th><th>Public</th>{manage && <th />}</tr></thead>
        <tbody>{deps.length === 0 && <tr><td colSpan={7}>No departures yet.</td></tr>}{deps.map((d) => (
          <tr key={d.id}><td>{d.season}</td><td>{d.depart_date}</td><td>{d.return_date}</td><td>{d.capacity ?? "No limit"}</td><td>{d.airline ?? "·"}</td>
            <td>{manage ? <input type="checkbox" checked={d.published} onChange={() => toggle(d)} aria-label="Published" /> : d.published ? "Yes" : "No"}</td>
            {manage && <td><button className="btn btn--secondary btn--sm" onClick={() => del(d)}><span>Delete</span></button></td>}</tr>))}</tbody>
      </table></div>
      {manage && (
        <div className="inline-form">
          <select value={n.season} onChange={(e) => setN({ ...n, season: e.target.value })}>{["december", "january", "ramadan", "other"].map((s) => <option key={s}>{s}</option>)}</select>
          <input type="date" value={n.depart_date} onChange={(e) => setN({ ...n, depart_date: e.target.value })} aria-label="Departure date" />
          <input type="date" value={n.return_date} onChange={(e) => setN({ ...n, return_date: e.target.value })} aria-label="Return date" />
          <input type="number" min="0" placeholder="Seats" value={n.capacity} onChange={(e) => setN({ ...n, capacity: e.target.value })} />
          <input placeholder="Airline" value={n.airline} onChange={(e) => setN({ ...n, airline: e.target.value })} />
          <input type="number" min="0" placeholder="Adult price override" value={n.price_adult} onChange={(e) => setN({ ...n, price_adult: e.target.value })} />
          <button className="btn btn--primary btn--sm" disabled={!n.depart_date || !n.return_date} onClick={add}><span>Add departure</span></button>
        </div>
      )}
    </>
  );
}
