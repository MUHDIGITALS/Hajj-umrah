import { useEffect, useState, type ReactNode } from "react";
import { supabase, mediaUrl } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";
import { useLoad } from "../../hooks/useLoad";
import { AI, Btn, Card, Check, DataTable, Empty, errMsg, Field, FilterSelect, LoadView, Modal, Notice, PageHeader, Pagination, SearchBox, rpc, slugify, useDebounced, useFeedback, type Col, type Rec } from "./kit";

export interface Opt { value: string; label: string }

/* ---------- reusable pickers ---------- */
export function useStaffDirectory() {
  const [state] = useLoad(() => rpc<{ id: string; full_name: string; role: string }[]>("staff_directory"), []);
  return state.status === "ok" ? state.data : [];
}
export const staffOpts = (d: { id: string; full_name: string }[]): Opt[] => d.map((s) => ({ value: s.id, label: s.full_name }));

export function BookingPicker({ value, onChange, label }: { value: string | null; onChange: (id: string | null) => void; label?: string }) {
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const [hits, setHits] = useState<{ id: string; reference: string; lead_name: string }[]>([]);
  const [current, setCurrent] = useState("");
  useEffect(() => {
    if (!value) { setCurrent(""); return; }
    supabase.from("bookings").select("reference,lead_name").eq("id", value).maybeSingle().then(({ data }) => setCurrent(data ? `${data.reference} · ${data.lead_name}` : ""));
  }, [value]);
  useEffect(() => {
    if (dq.trim().length < 2) { setHits([]); return; }
    rpc<{ rows: { id: string; reference: string; lead_name: string }[] }>("admin_bookings", { p_search: dq.trim(), p_limit: 8 }).then((r) => setHits(r.rows)).catch(() => setHits([]));
  }, [dq]);
  return (
    <div className="ad-field ad-picker">
      <span>{label ?? "Booking"}</span>
      {value ? (
        <div className="ad-inline"><span className="ad-pill">{current || value}</span><Btn size="sm" onClick={() => onChange(null)}>Change</Btn></div>
      ) : (
        <>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type reference or lead name…" aria-label="Search bookings" />
          {hits.length > 0 && <ul>{hits.map((h) => <li key={h.id}><button type="button" onClick={() => { onChange(h.id); setQ(""); setHits([]); }}>{h.reference} · {h.lead_name}</button></li>)}</ul>}
        </>
      )}
    </div>
  );
}

/** Image upload to the public site-media bucket with type and size validation. */
export function ImageUpload({ value, onChange, folder, label = "Image" }: { value: string | null; onChange: (path: string | null) => void; folder: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const pick = async (file: File) => {
    setErr("");
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) return setErr("Use a JPG, PNG, WebP or GIF image.");
    if (file.size > 8 * 1024 * 1024) return setErr("The image must be 8 MB or smaller.");
    setBusy(true);
    const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${folder}/${Date.now()}-${slugify(file.name.replace(/\.[^.]+$/, "")).slice(0, 40)}.${ext}`;
    const { error } = await supabase.storage.from("site-media").upload(path, file, { contentType: file.type });
    setBusy(false);
    if (error) return setErr(errMsg(error));
    onChange(path);
  };
  return (
    <div className="ad-field">
      <span>{label}</span>
      <div className="ad-inline">
        {value && <img className="ad-imgprev" src={mediaUrl(value) ?? ""} alt="Selected" />}
        <div style={{ display: "grid", gap: 6 }}>
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={busy} onChange={(e) => e.target.files?.[0] && pick(e.target.files[0])} aria-label={label} />
          {value && <Btn size="sm" onClick={() => onChange(null)}>Remove</Btn>}
        </div>
      </div>
      {busy && <small>Uploading…</small>}
      {err && <small className="ad-err" role="alert">{err}</small>}
    </div>
  );
}

export interface CheckItem { name: string; received: boolean; verified: boolean }
export function Checklist({ value, onChange }: { value: CheckItem[]; onChange: (v: CheckItem[]) => void }) {
  const [n, setN] = useState("");
  const set = (i: number, patch: Partial<CheckItem>) => onChange(value.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  return (
    <div className="ad-field ad-field--wide">
      <span>Required documents</span>
      <div className="ad-checklist">
        {value.map((d, i) => (
          <div key={i}>
            <span>{d.name}</span>
            <Check checked={d.received} onChange={(v) => set(i, { received: v, verified: v ? d.verified : false })}>Received</Check>
            <Check checked={d.verified} disabled={!d.received} onChange={(v) => set(i, { verified: v })}>Verified</Check>
            <Btn size="sm" kind="ghost" icon="x" aria-label={`Remove ${d.name}`} onClick={() => onChange(value.filter((_, k) => k !== i))} />
          </div>
        ))}
      </div>
      <div className="ad-inline">
        <input className="ad-input" value={n} onChange={(e) => setN(e.target.value)} placeholder="Add a required document, e.g. Passport copy" aria-label="New required document"
          onKeyDown={(e) => { if (e.key === "Enter" && n.trim()) { e.preventDefault(); onChange([...value, { name: n.trim(), received: false, verified: false }]); setN(""); } }} />
        <Btn size="sm" icon="plus" disabled={!n.trim()} onClick={() => { onChange([...value, { name: n.trim(), received: false, verified: false }]); setN(""); }}>Add</Btn>
      </div>
    </div>
  );
}

/* ---------- generic CRUD ---------- */
export type FieldType = "text" | "textarea" | "number" | "date" | "datetime" | "email" | "select" | "check" | "image" | "booking" | "staff" | "lines" | "checklist";
export interface FieldDef {
  name: string; label: string; type: FieldType; options?: Opt[]; required?: boolean; help?: string; wide?: boolean; rows?: number; folder?: string;
  min?: number; max?: number; showWhen?: (v: Rec) => boolean; placeholder?: string; lockWhenEditing?: boolean; defaultValue?: unknown;
}
export interface CrudProps<T extends Rec> {
  table: string; select?: string; title: string; subtitle?: string; noun: string;
  orderBy?: { col: string; asc?: boolean }; pageSize?: number; searchCols?: string[]; searchPlaceholder?: string;
  filters?: { name: string; label: string; options: Opt[]; col?: string; bool?: boolean }[];
  columns: Col<T>[]; fields: FieldDef[];
  canCreate?: boolean; canEdit?: boolean; canDelete?: boolean;
  rowActions?: (row: T, reload: () => void) => ReactNode;
  toRow?: (v: Rec, editing: T | null) => Rec;
  fromRow?: (row: T) => Rec;
  validate?: (v: Rec, editing: T | null) => string | null;
  headerActions?: ReactNode; emptyText?: string; createDefaults?: Rec; notice?: ReactNode;
  extraForm?: (v: Rec, set: (k: string, val: unknown) => void, editing: T | null) => ReactNode;
  afterSave?: (saved: Rec, wasNew: boolean) => void;
  where?: Record<string, string>; embedded?: boolean; openNew?: boolean;
}

const isoLocal = (d?: string | null) => (d ? new Date(new Date(d).getTime() - new Date(d).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");

export default function Crud<T extends Rec>(p: CrudProps<T>) {
  const { session } = useAuth();
  const { toast, confirm } = useFeedback();
  const size = p.pageSize ?? 15;
  const [page, setPage] = useState(0);
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const [fv, setFv] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<T | "new" | null>(p.openNew ? "new" : null);
  const [state, reload] = useLoad(async () => {
    let query = supabase.from(p.table).select(p.select ?? "*", { count: "exact" });
    for (const [k, val] of Object.entries(p.where ?? {})) query = query.eq(k, val);
    const term = dq.trim().replace(/[,()%*]/g, " ");
    if (term && p.searchCols?.length) query = query.or(p.searchCols.map((c) => `${c}.ilike.%${term}%`).join(","));
    for (const f of p.filters ?? []) {
      const v = fv[f.name];
      if (v) query = f.bool ? query.eq(f.col ?? f.name, v === "yes") : query.eq(f.col ?? f.name, v);
    }
    const o = p.orderBy ?? { col: "created_at", asc: false };
    const { data, error, count } = await query.order(o.col, { ascending: !!o.asc }).range(page * size, page * size + size - 1);
    if (error) throw error;
    return { rows: (data ?? []) as unknown as T[], total: count ?? 0 };
  }, [dq, page, JSON.stringify(fv), p.table, JSON.stringify(p.where)]);
  useEffect(() => setPage(0), [dq, JSON.stringify(fv)]);

  const cols: Col<T>[] = [...p.columns];
  if (p.rowActions || p.canDelete)
    cols.push({ key: "_a", header: "Actions", className: "num", render: (r) => (
      <div className="ad-actions-cell" onClick={(e) => e.stopPropagation()}>
        {p.rowActions?.(r, reload)}
        {p.canDelete && <Btn size="sm" kind="danger" icon="trash" aria-label={`Delete ${p.noun}`} onClick={async () => {
          if (!(await confirm({ title: `Delete this ${p.noun}?`, text: "This cannot be undone.", confirmLabel: "Delete", danger: true }))) return;
          const { error } = await supabase.from(p.table).delete().eq("id", r.id);
          if (error) toast(errMsg(error), "bad"); else { toast("Deleted."); reload(); }
        }} />}
      </div>) });

  return (
    <>
      {p.embedded ? (
        <div className="ad-page-head" style={{ marginTop: 26, marginBottom: 12 }}><div><h2 style={{ fontFamily: "var(--serif)", fontSize: 22, color: "var(--navy)" }}>{p.title}</h2>{p.subtitle && <p>{p.subtitle}</p>}</div>
          <div className="ad-page-actions">{p.headerActions}{p.canCreate && <Btn kind="gold" icon="plus" onClick={() => setEditing("new")}>New {p.noun}</Btn>}</div></div>
      ) : (
        <PageHeader title={p.title} subtitle={p.subtitle} actions={<>{p.headerActions}{p.canCreate && <Btn kind="gold" icon="plus" onClick={() => setEditing("new")}>New {p.noun}</Btn>}</>} />
      )}
      {p.notice}
      <Card pad={false}>
        <div className="ad-card-body">
          <div className="ad-toolbar">
            {p.searchCols && <SearchBox value={q} onChange={setQ} placeholder={p.searchPlaceholder ?? `Search ${p.noun}s`} />}
            {(p.filters ?? []).map((f) => <FilterSelect key={f.name} label={f.label} value={fv[f.name] ?? ""} onChange={(v) => setFv({ ...fv, [f.name]: v })} options={f.options} />)}
          </div>
          <LoadView state={state} retry={reload}>
            {({ rows, total }) => (
              <>
                <DataTable cols={cols} rows={rows} rowKey={(r) => String(r.id ?? r.key)} onRowClick={p.canEdit ? (r) => setEditing(r) : undefined}
                  empty={<Empty title={`No ${p.noun}s found`} text={p.emptyText ?? "Adjust the search or filters, or add one."} action={p.canCreate ? <Btn kind="primary" icon="plus" onClick={() => setEditing("new")}>New {p.noun}</Btn> : undefined} />} />
                <Pagination page={page} pageSize={size} total={total} onPage={setPage} />
              </>
            )}
          </LoadView>
        </div>
      </Card>
      {editing && (
        <CrudForm<T> p={p} editing={editing === "new" ? null : editing} userId={session!.user.id} onClose={() => setEditing(null)}
          onSaved={(saved, wasNew) => { toast(wasNew ? `${p.noun} created.` : `${p.noun} saved.`); setEditing(null); reload(); p.afterSave?.(saved, wasNew); }} />
      )}
    </>
  );
}

function CrudForm<T extends Rec>({ p, editing, onClose, onSaved }: { p: CrudProps<T>; editing: T | null; userId: string; onClose: () => void; onSaved: (saved: Rec, wasNew: boolean) => void }) {
  const staff = useStaffDirectory();
  const [v, setV] = useState<Rec>(() => {
    const base: Rec = editing ? (p.fromRow ? p.fromRow(editing) : { ...editing }) : { ...(p.createDefaults ?? {}) };
    for (const f of p.fields) {
      if (base[f.name] === undefined) base[f.name] = editing ? null : f.defaultValue ?? (f.type === "check" ? false : f.type === "checklist" || f.type === "lines" ? [] : "");
      if (f.type === "datetime" && base[f.name]) base[f.name] = isoLocal(base[f.name]);
    }
    return base;
  });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: string, val: unknown) => setV((x) => ({ ...x, [k]: val }));
  const save = async () => {
    setErr("");
    for (const f of p.fields) if (f.required && (!f.showWhen || f.showWhen(v)) && (v[f.name] == null || v[f.name] === "" || (Array.isArray(v[f.name]) && v[f.name].length === 0))) return setErr(`${f.label} is required.`);
    const bad = p.validate?.(v, editing);
    if (bad) return setErr(bad);
    const row: Rec = {};
    for (const f of p.fields) {
      if (editing && f.lockWhenEditing) continue;
      let val = v[f.name];
      if (f.type === "number") val = val === "" || val == null ? null : Number(val);
      else if (f.type === "datetime") val = val ? new Date(val as string).toISOString() : null;
      else if (typeof val === "string" && f.type !== "check") val = val.trim() === "" ? null : val.trim();
      row[f.name] = val;
    }
    const final = p.toRow ? p.toRow(row, editing) : row;
    setBusy(true);
    const q = editing ? supabase.from(p.table).update(final).eq(editing.id !== undefined ? "id" : "key", editing.id ?? editing.key).select().single() : supabase.from(p.table).insert(final).select().single();
    const { data, error } = await q;
    setBusy(false);
    if (error) return setErr(errMsg(error));
    onSaved(data as Rec, !editing);
  };
  return (
    <Modal title={editing ? `Edit ${p.noun}` : `New ${p.noun}`} onClose={onClose} wide
      footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save"}</Btn></>}>
      {err && <Notice tone="bad">{err}</Notice>}
      <div className="ad-form">
        {p.fields.filter((f) => !f.showWhen || f.showWhen(v)).map((f) => {
          const dis = !!editing && !!f.lockWhenEditing;
          const wide = f.wide || f.type === "textarea" || f.type === "lines" || f.type === "check" || f.type === "checklist" || f.type === "image";
          if (f.type === "image") return <div key={f.name} className="ad-field--wide"><ImageUpload value={v[f.name]} onChange={(x) => set(f.name, x)} folder={f.folder ?? "misc"} label={f.label} /></div>;
          if (f.type === "booking") return <div key={f.name} className="ad-field--wide"><BookingPicker value={v[f.name]} onChange={(x) => set(f.name, x)} label={f.label} /></div>;
          if (f.type === "checklist") return <Checklist key={f.name} value={(v[f.name] ?? []) as CheckItem[]} onChange={(x) => set(f.name, x)} />;
          if (f.type === "check") return <div key={f.name} className="ad-field--wide"><Check checked={!!v[f.name]} onChange={(x) => set(f.name, x)}>{f.label}{f.help && <small style={{ display: "block", color: "var(--muted)" }}>{f.help}</small>}</Check></div>;
          return (
            <Field key={f.name} label={f.label} required={f.required} help={f.help} wide={wide}>
              {f.type === "textarea" ? <textarea rows={f.rows ?? 4} value={v[f.name] ?? ""} maxLength={f.max} onChange={(e) => set(f.name, e.target.value)} disabled={dis} placeholder={f.placeholder} />
                : f.type === "lines" ? <textarea rows={f.rows ?? 5} value={((v[f.name] ?? []) as string[]).join("\n")} onChange={(e) => set(f.name, e.target.value.split("\n"))} placeholder={f.placeholder ?? "One per line"} />
                : f.type === "select" ? <select value={v[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)} disabled={dis}><option value="">{f.required ? "Choose…" : "None"}</option>{f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                : f.type === "staff" ? <select value={v[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)}><option value="">Unassigned</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select>
                : <input type={f.type === "datetime" ? "datetime-local" : f.type} value={v[f.name] ?? ""} min={f.min} max={f.type === "number" ? f.max : undefined} maxLength={f.type === "number" ? undefined : f.max} disabled={dis}
                    onChange={(e) => set(f.name, e.target.value)} placeholder={f.placeholder} />}
            </Field>
          );
        })}
        {p.extraForm?.(v, set, editing)}
      </div>
    </Modal>
  );
}
