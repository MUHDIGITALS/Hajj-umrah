import { useEffect, useState } from "react";
import { useAuth } from "../../lib/auth";
import { supabase } from "../../lib/supabase";
import { useLoad } from "../../hooks/useLoad";
import { useNavigate, useSearchParams } from "../../router";
import { Badge, Btn, BtnLink, Card, Check, DataTable, Empty, Field, FilterSelect, LoadView, Notice, PageHeader, SearchBox, addDays, errMsg, fmtDate, iso, label, money, rpc, slugify, useFeedback, type Rec } from "./kit";
import Crud, { ImageUpload } from "./Crud";

const CATS = [{ value: "standard", label: "Standard" }, { value: "premium", label: "Premium" }, { value: "vvip", label: "VVIP" }, { value: "visa_assistance", label: "Umrah Visa Assistance" }];
const SEASONS = [{ value: "december", label: "December" }, { value: "january", label: "January" }, { value: "ramadan", label: "Ramadan" }, { value: "other", label: "Other dates" }];
const catLabel = (c: string) => CATS.find((x) => x.value === c)?.label ?? c;

export default function PackagesAdmin() {
  const id = useSearchParams().get("id");
  return id ? <Editor id={id} /> : <List />;
}

function List() {
  const { can } = useAuth();
  const { toast, confirm } = useFeedback();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [st, setSt] = useState("");
  const [state, reload] = useLoad(async () => {
    const { data, error } = await supabase.from("packages").select("id,name,slug,category,status,price_adult,price_approved,package_departures(id,depart_date,published)").order("sort_order").order("name");
    if (error) throw error;
    return (data ?? []) as Rec[];
  }, []);
  const setStatus = async (p: Rec, status: string) => {
    if (status === "published" && !(await confirm({ title: `Publish "${p.name}"?`, text: p.price_approved ? "It will be visible on the public website." : "Prices are not approved, so the website will show it as enquiry-only without prices.", confirmLabel: "Publish" }))) return;
    if (status === "archived" && !(await confirm({ title: `Archive "${p.name}"?`, text: "It disappears from the website. Existing bookings are kept.", confirmLabel: "Archive", danger: true }))) return;
    const { error } = await supabase.from("packages").update({ status }).eq("id", p.id);
    if (error) toast(errMsg(error), "bad"); else { toast(`Package ${status}.`); reload(); }
  };
  return (
    <>
      <PageHeader title="Umrah Packages" subtitle="Only management-approved details should be published. Drafts are never shown to the public." actions={can("packages.manage") ? <BtnLink to="/admin/packages?id=new" kind="gold" icon="plus">Add package</BtnLink> : undefined} />
      <Card pad={false}><div className="ad-card-body">
        <div className="ad-toolbar"><SearchBox value={q} onChange={setQ} placeholder="Search packages" /><FilterSelect label="Category" value={cat} onChange={setCat} options={CATS} /><FilterSelect label="Status" value={st} onChange={setSt} options={["draft", "published", "archived"].map((v) => ({ value: v, label: label(v) }))} /></div>
        <LoadView state={state} retry={reload}>
          {(rows) => {
            const list = rows.filter((r) => (!q || r.name.toLowerCase().includes(q.toLowerCase())) && (!cat || r.category === cat) && (!st || r.status === st));
            return <DataTable rows={list} rowKey={(r) => r.id} onRowClick={(r) => navigate(`/admin/packages?id=${r.id}`)} empty={<Empty title="No packages" text="Add your first package. Nothing is shown publicly until you publish it." />} cols={[
              { key: "n", header: "Package", render: (r) => <b>{r.name}</b> }, { key: "c", header: "Category", render: (r) => catLabel(r.category) },
              { key: "p", header: "Adult price", className: "num", render: (r) => (r.price_adult != null ? <>{money(r.price_adult)}{!r.price_approved && <span className="ad-sub">not approved</span>}</> : "—") },
              { key: "d", header: "Upcoming departures", className: "num", render: (r) => (r.package_departures as Rec[]).filter((d) => d.depart_date >= iso(new Date())).length },
              { key: "s", header: "Status", render: (r) => <Badge status={r.status} /> },
              ...(can("packages.manage") ? [{ key: "a", header: "Actions", className: "num", render: (r: Rec) => (
                <div className="ad-actions-cell" onClick={(e) => e.stopPropagation()}>
                  {r.status !== "published" && r.status !== "archived" && <Btn size="sm" onClick={() => setStatus(r, "published")}>Publish</Btn>}
                  {r.status === "published" && <Btn size="sm" onClick={() => setStatus(r, "draft")}>Unpublish</Btn>}
                  {r.status !== "archived" ? <Btn size="sm" kind="danger" onClick={() => setStatus(r, "archived")}>Archive</Btn> : <Btn size="sm" onClick={() => setStatus(r, "draft")}>Restore</Btn>}
                </div>) }] : [])]} />;
          }}
        </LoadView>
      </div></Card>
    </>
  );
}

const blank: Rec = { name: "", slug: "", category: "standard", status: "draft", price_approved: false, inclusions: [], exclusions: [] };
const numOrNull = (v: unknown) => (v === "" || v == null ? null : Number(v));

function Editor({ id }: { id: string }) {
  const { can } = useAuth();
  const { toast } = useFeedback();
  const navigate = useNavigate();
  const manage = can("packages.manage");
  const isNew = id === "new";
  const [state, reload] = useLoad(async () => {
    if (isNew) return blank;
    const { data, error } = await supabase.from("packages").select("*").eq("id", id).single();
    if (error) throw error;
    return data as Rec;
  }, [id]);
  const [f, setF] = useState<Rec>(blank);
  const [msg, setMsg] = useState("");
  useEffect(() => { if (state.status === "ok") setF(state.data); }, [state]);
  const set = (k: string, v: unknown) => setF((x) => ({ ...x, [k]: v }));
  const save = async () => {
    setMsg("");
    if ((f.name ?? "").trim().length < 3) return setMsg("Enter a package name (at least 3 characters).");
    const row = { name: f.name.trim(), slug: (f.slug || slugify(f.name)).trim(), category: f.category, status: f.status, summary: f.summary || null, description: f.description || null, transfers: f.transfers || null, flight_info: f.flight_info || null,
      booking_conditions: f.booking_conditions || null, visa_arrangement: f.visa_arrangement || null, discount_note: f.discount_note || null, inclusions: (f.inclusions ?? []).filter((x: string) => x.trim()), exclusions: (f.exclusions ?? []).filter((x: string) => x.trim()),
      price_adult: numOrNull(f.price_adult), price_child: numOrNull(f.price_child), price_infant: numOrNull(f.price_infant), visa_fee: numOrNull(f.visa_fee), price_approved: !!f.price_approved, image_path: f.image_path || null, image_alt: f.image_alt || null };
    const q = isNew ? supabase.from("packages").insert(row).select("id").single() : supabase.from("packages").update(row).eq("id", id).select("id").single();
    const { data, error } = await q;
    if (error) return setMsg(errMsg(error));
    toast("Package saved.");
    if (isNew && data) navigate(`/admin/packages?id=${data.id}`); else reload();
  };
  return (
    <>
      <PageHeader title={isNew ? "New package" : f.name || "Package"} back={{ to: "/admin/packages", label: "All packages" }} actions={!isNew ? <Badge status={f.status} /> : undefined} />
      <LoadView state={state} retry={reload}>
        {() => (<>
          {msg && <Notice tone="bad">{msg}</Notice>}
          {!manage && <Notice tone="info">You can view this package but not change it.</Notice>}
          <fieldset disabled={!manage} style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 20 }}>
            <Card title="Details"><div className="ad-form">
              <Field label="Package name" required><input value={f.name ?? ""} onChange={(e) => { set("name", e.target.value); if (isNew) set("slug", slugify(e.target.value)); }} /></Field>
              <Field label="Web address (slug)"><input value={f.slug ?? ""} onChange={(e) => set("slug", slugify(e.target.value))} /></Field>
              <Field label="Category"><select value={f.category} onChange={(e) => set("category", e.target.value)}>{CATS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select></Field>
              <Field label="Status" help="Draft and archived packages are never public."><select value={f.status} onChange={(e) => set("status", e.target.value)}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></Field>
              <Field label="Short summary" wide><input value={f.summary ?? ""} onChange={(e) => set("summary", e.target.value)} /></Field>
              <Field label="Description" wide><textarea rows={5} value={f.description ?? ""} onChange={(e) => set("description", e.target.value)} /></Field>
              <div className="ad-field--wide"><ImageUpload value={f.image_path ?? null} onChange={(v) => set("image_path", v)} folder="packages" label="Package image" /></div>
              <Field label="Image description (alt text)" wide><input value={f.image_alt ?? ""} onChange={(e) => set("image_alt", e.target.value)} /></Field>
            </div></Card>
            <Card title="Approved prices (NGN)"><div className="ad-form">
              <Field label="Adult"><input type="number" min={0} value={f.price_adult ?? ""} onChange={(e) => set("price_adult", e.target.value)} /></Field>
              <Field label="Child"><input type="number" min={0} value={f.price_child ?? ""} onChange={(e) => set("price_child", e.target.value)} /></Field>
              <Field label="Infant"><input type="number" min={0} value={f.price_infant ?? ""} onChange={(e) => set("price_infant", e.target.value)} /></Field>
              <Field label="Visa fee"><input type="number" min={0} value={f.visa_fee ?? ""} onChange={(e) => set("visa_fee", e.target.value)} /></Field>
              <Field label="Discount note" wide><input value={f.discount_note ?? ""} onChange={(e) => set("discount_note", e.target.value)} /></Field>
              <div className="ad-field--wide"><Check checked={!!f.price_approved} onChange={(v) => set("price_approved", v)}>These prices are approved by management. Prices stay hidden from the public until this is ticked.</Check></div>
            </div></Card>
            <Card title="Travel arrangements"><div className="ad-form">
              <Field label="Inclusions (one per line)"><textarea rows={6} value={(f.inclusions ?? []).join("\n")} onChange={(e) => set("inclusions", e.target.value.split("\n"))} /></Field>
              <Field label="Exclusions (one per line)"><textarea rows={6} value={(f.exclusions ?? []).join("\n")} onChange={(e) => set("exclusions", e.target.value.split("\n"))} /></Field>
              <Field label="Transportation / transfers" wide><input value={f.transfers ?? ""} onChange={(e) => set("transfers", e.target.value)} /></Field>
              <Field label="Flight information" wide><input value={f.flight_info ?? ""} onChange={(e) => set("flight_info", e.target.value)} /></Field>
              <Field label="Visa arrangements" wide help="Do not promise approval. Say who applies and what is covered."><textarea rows={2} value={f.visa_arrangement ?? ""} onChange={(e) => set("visa_arrangement", e.target.value)} /></Field>
              <Field label="Booking conditions" wide><textarea rows={3} value={f.booking_conditions ?? ""} onChange={(e) => set("booking_conditions", e.target.value)} /></Field>
            </div></Card>
          </fieldset>
          {manage && <div style={{ marginTop: 16 }}><Btn kind="primary" onClick={save}>Save package</Btn></div>}
          {!isNew && <PackageParts id={id} manage={manage} />}
        </>)}
      </LoadView>
    </>
  );
}

export function PackageParts({ id, manage }: { id: string; manage: boolean }) {
  const nights = (v: Rec) => (v.depart_date && v.return_date ? Math.round((+new Date(v.return_date) - +new Date(v.depart_date)) / 864e5) : null);
  return (
    <>
      <Crud<Rec> embedded table="package_departures" where={{ package_id: id }} createDefaults={{ package_id: id }} title="Departures" noun="departure" orderBy={{ col: "depart_date", asc: true }} pageSize={10}
        subtitle="Add real, confirmed dates only. A departure is hidden from the public until you publish it." canCreate={manage} canEdit={manage} canDelete={manage}
        toRow={(v) => ({ ...v, package_id: id, duration_nights: nights(v) })} validate={(v) => (v.return_date && v.depart_date && v.return_date <= v.depart_date ? "The return date must be after the departure date." : null)}
        columns={[{ key: "s", header: "Period", render: (r) => label(r.season) }, { key: "d", header: "Departs", render: (r) => fmtDate(r.depart_date) }, { key: "r", header: "Returns", render: (r) => fmtDate(r.return_date) }, { key: "n", header: "Nights", className: "num", render: (r) => r.duration_nights ?? "—" },
          { key: "c", header: "Capacity", className: "num", render: (r) => r.capacity ?? "No limit" }, { key: "a", header: "Airline", render: (r) => r.airline ?? "—" }, { key: "p", header: "Public", render: (r) => <Badge status={r.published ? "published" : "draft"} text={r.published ? "Published" : "Hidden"} /> }]}
        fields={[{ name: "season", label: "Departure period", type: "select", options: SEASONS, required: true }, { name: "depart_date", label: "Departure date", type: "date", required: true }, { name: "return_date", label: "Return date", type: "date", required: true },
          { name: "capacity", label: "Capacity (seats)", type: "number", min: 0, help: "Leave empty for no limit." }, { name: "airline", label: "Airline", type: "text" }, { name: "flight_info", label: "Flight details", type: "text" },
          { name: "price_adult", label: "Adult price override (NGN)", type: "number", min: 0 }, { name: "price_child", label: "Child price override", type: "number", min: 0 }, { name: "price_infant", label: "Infant price override", type: "number", min: 0 },
          { name: "notes", label: "Internal notes", type: "textarea", rows: 2 }, { name: "published", label: "Publish this departure", type: "check" }]} />
      <Crud<Rec> embedded table="package_accommodations" where={{ package_id: id }} createDefaults={{ package_id: id }} title="Accommodation" noun="hotel" orderBy={{ col: "sort_order", asc: true }} pageSize={10}
        canCreate={manage} canEdit={manage} canDelete={manage} toRow={(v) => ({ ...v, package_id: id })}
        columns={[{ key: "c", header: "City", render: (r) => label(r.city) }, { key: "h", header: "Hotel", render: (r) => r.hotel_name }, { key: "o", header: "Room occupancy", render: (r) => r.room_occupancy ?? "—" }, { key: "n", header: "Nights", className: "num", render: (r) => r.nights ?? "—" }, { key: "d", header: "Distance note", render: (r) => r.distance_note ?? "—" }]}
        fields={[{ name: "city", label: "City", type: "select", required: true, options: [{ value: "makkah", label: "Makkah" }, { value: "madinah", label: "Madinah" }, { value: "other", label: "Other" }] }, { name: "hotel_name", label: "Hotel name", type: "text", required: true },
          { name: "room_occupancy", label: "Room occupancy", type: "text", placeholder: "e.g. Quad sharing" }, { name: "nights", label: "Nights", type: "number", min: 1 }, { name: "distance_note", label: "Distance note", type: "text", wide: true, help: "Only state distances you have confirmed." }, { name: "sort_order", label: "Display order", type: "number", defaultValue: 0 }]} />
    </>
  );
}

// kept for the Departures page: quick helper used there
export const upcoming = (d: Rec) => d.depart_date >= iso(addDays(new Date(), 0));
export { rpc };
