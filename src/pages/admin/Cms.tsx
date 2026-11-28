import { useEffect, useState } from "react";
import { useAuth } from "../../lib/auth";
import { supabase, mediaUrl } from "../../lib/supabase";
import { useLoad } from "../../hooks/useLoad";
import { Badge, Btn, Card, Check, Empty, Field, LoadView, Modal, Notice, PageHeader, errMsg, fmtDateTime, label, useFeedback, type Rec } from "./kit";
import { ImageUpload } from "./Crud";

export const DEFAULT_NAV = [["Home", "/"], ["Packages", "/packages"], ["About Us", "/about"], ["Pilgrim’s Guide", "/guide"], ["Travel Journal", "/journal"], ["Gallery", "/gallery"], ["Contact", "/contact"]].map(([l, to]) => ({ label: l, to, locked: true }));

type SType = "text" | "textarea" | "check" | "image" | "items" | "packages" | "lines";
interface SField { name: string; label: string; type: SType; help?: string; sub?: SField[] }
interface KeyDef { key: string; label: string; hint?: string; schema?: SField[]; defaults?: Rec }

const HOME: KeyDef[] = [
  { key: "home_hero", label: "Hero section", hint: "The first thing visitors see.", schema: [
    { name: "heading_strong", label: "Heading (bold part)", type: "text" }, { name: "heading_line", label: "Heading (second line)", type: "text" }, { name: "lead", label: "Supporting text", type: "textarea" },
    { name: "cta_label", label: "Main button text", type: "text" }, { name: "cta_to", label: "Main button link", type: "text", help: "e.g. /packages" }, { name: "secondary_label", label: "Secondary button text", type: "text" }, { name: "secondary_to", label: "Secondary button link", type: "text" },
    { name: "background_image", label: "Hero background image", type: "image" }] },
  { key: "home_featured", label: "Featured packages", hint: "Choose which published packages are highlighted.", schema: [{ name: "slugs", label: "Featured packages", type: "packages" }] },
  { key: "home_promo", label: "Promotional section", hint: "An optional banner under the hero.", schema: [{ name: "enabled", label: "Show this section", type: "check" }, { name: "title", label: "Title", type: "text" }, { name: "text", label: "Text", type: "textarea" }, { name: "cta_label", label: "Button text", type: "text" }, { name: "cta_to", label: "Button link", type: "text" }] },
  { key: "home_services", label: "Service highlights", schema: [{ name: "items", label: "Highlights", type: "items", sub: [{ name: "title", label: "Title", type: "text" }, { name: "text", label: "Description", type: "textarea" }] }] },
];
const NAVFOOT: KeyDef[] = [
  { key: "nav", label: "Main navigation", hint: "Locked items are essential routes and cannot be removed.", schema: [{ name: "items", label: "Menu items", type: "items", sub: [{ name: "label", label: "Label", type: "text" }, { name: "to", label: "Link", type: "text" }, { name: "locked", label: "Essential route (cannot be removed)", type: "check" }] }], defaults: { items: DEFAULT_NAV } },
  { key: "footer", label: "Footer", schema: [{ name: "about", label: "About text", type: "textarea" }, { name: "copyright", label: "Copyright line", type: "text" }, { name: "links", label: "Footer links", type: "items", sub: [{ name: "label", label: "Label", type: "text" }, { name: "to", label: "Link", type: "text" }] }] },
];
const isHome = (k: string) => k.startsWith("home_");
const isNavFoot = (k: string) => k === "nav" || k === "footer";

function infer(v: Rec): SField[] {
  return Object.entries(v).map(([k, val]) => {
    const l = label(k).replace(/^./, (c) => c.toUpperCase());
    if (typeof val === "boolean") return { name: k, label: l, type: "check" as const };
    if (Array.isArray(val) && val.every((x) => typeof x === "string")) return { name: k, label: l, type: "lines" as const, help: "One per line" };
    if (Array.isArray(val) && val.every((x) => x && typeof x === "object" && !Array.isArray(x))) {
      const keys = [...new Set(val.flatMap((x) => Object.keys(x)))];
      if (keys.length && keys.every((kk) => val.every((x: Rec) => x[kk] == null || typeof x[kk] === "string"))) return { name: k, label: l, type: "items" as const, sub: keys.map((kk) => ({ name: kk, label: label(kk).replace(/^./, (c) => c.toUpperCase()), type: (val.some((x: Rec) => String(x[kk] ?? "").length > 90) ? "textarea" : "text") as SType })) };
    }
    if (typeof val === "string") return { name: k, label: l, type: val.length > 90 || val.includes("\n") ? ("textarea" as const) : ("text" as const) };
    return { name: k, label: l, type: "textarea" as const, help: "Advanced: JSON" };
  });
}

function Editor({ def, row, onDone }: { def: KeyDef; row: Rec; onDone: () => void }) {
  const { can } = useAuth();
  const { toast, confirm } = useFeedback();
  const base: Rec = (row.draft_value ?? (Object.keys(row.value ?? {}).length ? row.value : def.defaults ?? {})) ?? {};
  const [v, setV] = useState<Rec>(base);
  const [prev, setPrev] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { setV(base); setErr(""); }, [row.key, row.updated_at]); // eslint-disable-line react-hooks/exhaustive-deps
  const schema = def.schema ?? infer(Object.keys(base).length ? base : row.value ?? {});
  const legal = row.key.startsWith("legal_");
  const set = (k: string, val: unknown) => setV((x) => ({ ...x, [k]: val }));
  const normalised = (): Rec | null => {
    const out: Rec = { ...v };
    for (const f of schema) if (f.type === "textarea" && typeof base[f.name] === "object" && base[f.name] !== null && typeof v[f.name] === "string") {
      try { out[f.name] = JSON.parse(v[f.name]); } catch { setErr(`"${f.label}" is not valid JSON.`); return null; }
    }
    return out;
  };
  const saveDraft = async () => {
    setErr(""); const n = normalised(); if (!n) return false;
    if (row.key === "nav") {
      const items = (n.items ?? []) as Rec[];
      for (const d of DEFAULT_NAV) if (!items.some((i) => i.to === d.to)) { setErr(`The essential "${d.label}" menu item (${d.to}) cannot be removed.`); return false; }
      if (items.some((i) => !String(i.label ?? "").trim() || !/^\/|^https?:\/\//.test(String(i.to ?? "")))) { setErr("Every menu item needs a label and a link starting with / or https://"); return false; }
    }
    const { error } = await supabase.from("site_content").update({ draft_value: n }).eq("key", row.key);
    if (error) { setErr(errMsg(error)); return false; }
    toast("Draft saved. The public website is unchanged until you publish."); onDone(); return true;
  };
  const publish = async () => {
    if (!(await saveDraft())) return;
    if (!(await confirm({ title: `Publish "${def.label}"?`, text: "The public website will show this content immediately.", confirmLabel: "Publish" }))) return;
    const { error } = await supabase.rpc("publish_site_content", { p_key: row.key });
    if (error) setErr(errMsg(error)); else { toast("Published."); onDone(); }
  };
  return (
    <Card title={def.label} actions={<><Badge status={row.status} text={row.draft_value ? `${label(row.status)} · unpublished edits` : label(row.status)} /></>}>
      {def.hint && <p style={{ marginTop: 0, color: "var(--muted)" }}>{def.hint}</p>}
      {legal && !can("legal.approve") && <Notice tone="warn">Legal and policy pages need approval from an administrator before they can be published. You can edit the draft.</Notice>}
      {legal && <Notice tone="info">Do not publish a refund or cancellation policy until management has approved the wording.</Notice>}
      {row.published_at && <p style={{ color: "var(--muted)", fontSize: 13 }}>Last published {fmtDateTime(row.published_at)}</p>}
      {err && <Notice tone="bad">{err}</Notice>}
      {schema.length === 0 ? <Empty title="Nothing to edit yet" text="This section has no content fields yet." /> : <div className="ad-form">{schema.map((f) => <FieldEditor key={f.name} f={f} value={v[f.name]} orig={base[f.name]} onChange={(x) => set(f.name, x)} />)}</div>}
      <div className="ad-page-actions" style={{ marginTop: 18 }}>
        <Btn onClick={saveDraft}>Save draft</Btn><Btn icon="eye" onClick={() => setPrev(true)}>Preview</Btn>
        <Btn kind="primary" disabled={legal && !can("legal.approve")} onClick={publish}>Publish</Btn>
        {row.draft_value && <Btn kind="ghost" onClick={async () => { if (await confirm({ title: "Discard unpublished edits?", confirmLabel: "Discard", danger: true })) { await supabase.from("site_content").update({ draft_value: null }).eq("key", row.key); toast("Draft discarded."); onDone(); } }}>Discard draft</Btn>}
        {row.status === "published" && !legal && <Btn kind="danger" onClick={async () => { if (await confirm({ title: "Unpublish?", text: "The website falls back to its built-in text for this section.", confirmLabel: "Unpublish", danger: true })) { await supabase.from("site_content").update({ status: "draft" }).eq("key", row.key); toast("Unpublished."); onDone(); } }}>Unpublish</Btn>}
      </div>
      {prev && <Modal wide title={`Preview: ${def.label}`} onClose={() => setPrev(false)} footer={<Btn onClick={() => setPrev(false)}>Close</Btn>}><Preview schema={schema} v={v} /></Modal>}
    </Card>
  );
}

function FieldEditor({ f, value, orig, onChange }: { f: SField; value: unknown; orig: unknown; onChange: (v: unknown) => void }) {
  const [pk] = useLoad(async () => (f.type === "packages" ? ((await supabase.from("packages").select("slug,name,status").neq("status", "archived").order("name")).data ?? []) : []), [f.type]);
  if (f.type === "check") return <div className="ad-field--wide"><Check checked={!!value} onChange={onChange}>{f.label}</Check></div>;
  if (f.type === "image") return <div className="ad-field--wide"><ImageUpload value={(value as string) ?? null} onChange={onChange} folder="site" label={f.label} /></div>;
  if (f.type === "packages") return (
    <div className="ad-field ad-field--wide"><span>{f.label}</span><LoadView state={pk} retry={() => undefined}>{(rows) => <div className="ad-pill-list">{(rows as Rec[]).map((p) => <Check key={p.slug} checked={((value as string[]) ?? []).includes(p.slug)} onChange={(c) => onChange(c ? [...((value as string[]) ?? []), p.slug] : ((value as string[]) ?? []).filter((s) => s !== p.slug))}>{p.name}{p.status !== "published" ? " (not published)" : ""}</Check>)}</div>}</LoadView></div>);
  if (f.type === "items") {
    const items = (Array.isArray(value) ? value : []) as Rec[];
    const upd = (i: number, k: string, val: unknown) => onChange(items.map((x, n) => (n === i ? { ...x, [k]: val } : x)));
    return (
      <div className="ad-field ad-field--wide"><span>{f.label}</span>
        <div className="ad-stack">{items.map((it, i) => (
          <div key={i} className="ad-card" style={{ padding: 14 }}>
            <div className="ad-form">{f.sub!.map((s) => s.type === "check" ? <div key={s.name} className="ad-field--wide"><Check checked={!!it[s.name]} onChange={(c) => upd(i, s.name, c)}>{s.label}</Check></div> :
              <Field key={s.name} label={s.label} wide={s.type === "textarea"}>{s.type === "textarea" ? <textarea rows={3} value={it[s.name] ?? ""} onChange={(e) => upd(i, s.name, e.target.value)} /> : <input value={it[s.name] ?? ""} onChange={(e) => upd(i, s.name, e.target.value)} />}</Field>)}</div>
            <div className="ad-inline" style={{ marginTop: 8 }}>
              <Btn size="sm" icon="left" disabled={i === 0} onClick={() => { const a = [...items]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; onChange(a); }}>Up</Btn>
              <Btn size="sm" icon="right" disabled={i === items.length - 1} onClick={() => { const a = [...items]; [a[i + 1], a[i]] = [a[i], a[i + 1]]; onChange(a); }}>Down</Btn>
              <Btn size="sm" kind="danger" icon="trash" disabled={!!it.locked} title={it.locked ? "Essential route: cannot be removed" : undefined} onClick={() => onChange(items.filter((_, n) => n !== i))}>Remove</Btn></div>
          </div>))}
          <Btn icon="plus" onClick={() => onChange([...items, Object.fromEntries(f.sub!.map((s) => [s.name, s.type === "check" ? false : ""]))])}>Add item</Btn></div></div>);
  }
  const isObj = typeof orig === "object" && orig !== null && !Array.isArray(orig) || (Array.isArray(orig) && f.type === "textarea");
  const text = f.type === "lines" ? ((value as string[]) ?? []).join("\n") : isObj && typeof value !== "string" ? JSON.stringify(value, null, 2) : ((value as string) ?? "");
  return <Field label={f.label} help={f.help} wide={f.type !== "text"}>{f.type === "text" ? <input value={text} onChange={(e) => onChange(e.target.value)} /> : <textarea rows={f.type === "lines" ? 6 : 6} value={text} onChange={(e) => onChange(f.type === "lines" ? e.target.value.split("\n") : e.target.value)} />}</Field>;
}

function Preview({ schema, v }: { schema: SField[]; v: Rec }) {
  return (
    <div className="ad-stack">
      <Notice tone="info">Structured preview of the draft. The live site only changes when you publish.</Notice>
      {schema.map((f) => {
        const val = v[f.name];
        return <div key={f.name}><h4 style={{ margin: "0 0 4px", color: "var(--muted)", fontSize: 12, textTransform: "uppercase", letterSpacing: ".06em" }}>{f.label}</h4>
          {f.type === "image" ? (val ? <img className="ad-imgprev" style={{ width: 240, height: 140 }} src={mediaUrl(val as string) ?? ""} alt="" /> : <em>None</em>)
            : f.type === "items" ? <ul>{((val ?? []) as Rec[]).map((it, i) => <li key={i}>{Object.values(it).filter((x) => typeof x === "string" && x).join(" — ")}</li>)}</ul>
            : f.type === "lines" || f.type === "packages" ? <ul>{((val ?? []) as string[]).filter(Boolean).map((x) => <li key={x}>{x}</li>)}</ul>
            : f.type === "check" ? <p>{val ? "Yes" : "No"}</p> : <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{typeof val === "string" ? val || "—" : JSON.stringify(val ?? "", null, 2)}</p>}</div>;
      })}
    </div>
  );
}

function Manager({ title, subtitle, pick }: { title: string; subtitle: string; pick: (rows: Rec[]) => KeyDef[] }) {
  const [state, reload] = useLoad(async () => {
    const { data, error } = await supabase.from("site_content").select("key,value,draft_value,status,published_at,updated_at").order("key");
    if (error) throw error;
    return (data ?? []) as Rec[];
  }, []);
  const [sel, setSel] = useState("");
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />
      <LoadView state={state} retry={reload}>
        {(rows) => {
          const defs = pick(rows);
          const cur = defs.find((d) => d.key === sel) ?? defs[0];
          if (!cur) return <Empty title="Nothing to edit" text="Run migration 002 to add the content sections." />;
          const row = rows.find((r) => r.key === cur.key) ?? { key: cur.key, value: {}, status: "draft" };
          return (
            <div style={{ display: "grid", gridTemplateColumns: "minmax(200px,260px) minmax(0,1fr)", gap: 20 }} className="ad-cms">
              <Card pad={false}><ul className="ad-list" style={{ padding: 8 }}>{defs.map((d) => { const r = rows.find((x) => x.key === d.key); return (
                <li key={d.key} style={{ border: 0 }}><button className={`ad-btn ad-btn--${d.key === cur.key ? "primary" : "ghost"}`} style={{ width: "100%", justifyContent: "space-between" }} onClick={() => setSel(d.key)}><span>{d.label}</span>{r && <Badge status={r.draft_value ? "in_review" : r.status} text={r.draft_value ? "edited" : label(r.status)} />}</button></li>); })}</ul></Card>
              <Editor key={cur.key} def={cur} row={row} onDone={reload} />
            </div>
          );
        }}
      </LoadView>
      <style>{`@media (max-width:860px){.ad-cms{grid-template-columns:1fr!important}}`}</style>
    </>
  );
}

export const Homepage = () => <Manager title="Homepage Editor" subtitle="Edit the homepage without touching code. Save a draft, preview it, then publish." pick={() => HOME} />;
export const NavFooter = () => <Manager title="Navigation & Footer" subtitle="Essential routes are locked so the site can never lose its main pages by accident." pick={() => NAVFOOT} />;
export const WebsitePages = () => (
  <Manager title="Website Pages" subtitle="About, mission, vision, Hajj and Umrah information, visa assistance, contact details, pilgrim's guide and legal pages."
    pick={(rows) => rows.filter((r) => !isHome(r.key) && !isNavFoot(r.key)).map((r) => ({ key: r.key, label: r.key.replace(/^legal_/, "Legal: ").replace(/_page$/, "").replace(/_/g, " ").replace(/^./, (c: string) => c.toUpperCase()) }))} />
);
