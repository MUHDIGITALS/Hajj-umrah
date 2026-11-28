import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { friendlyError, supabase } from "../../lib/supabase";
import { Link } from "../../router";
import type { Load } from "../../services/api";

/* ---------- formatting ---------- */
export type Rec = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export const label = (s?: string | null) => (s ? s.replace(/_/g, " ") : "—");
export const money = (n?: number | string | null) =>
  n == null || n === "" ? "—" : new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(Number(n));
export const num = (n?: number | string | null) => (n == null ? "—" : new Intl.NumberFormat("en-GB").format(Number(n)));
export const fmtDate = (d?: string | null) =>
  d ? new Date(d.length <= 10 ? `${d}T00:00:00` : d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";
export const fmtDateTime = (d?: string | null) => (d ? new Date(d).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "—");
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const todayISO = () => iso(new Date());
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const errMsg = (e: unknown) => friendlyError(e);

export async function rpc<T>(fn: string, args?: Rec): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(friendlyError(error));
  return data as T;
}

export function useDebounced<T>(value: T, ms = 350): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = window.setTimeout(() => setV(value), ms);
    return () => window.clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** CSV export (RFC 4180 quoting, BOM so Excel opens UTF-8 correctly). */
export function downloadCsv(filename: string, rows: Rec[]) {
  if (rows.length === 0) return;
  const cols = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    let s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
    if (/^[=+\-@]/.test(s)) s = `'${s}`; // neutralise spreadsheet formula injection
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\r\n");
  const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/* ---------- icons (24px line icons) ---------- */
const P: Record<string, string> = {
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.4c2.2.7 3.5 2.6 3.5 5.6"/>',
  package: '<path d="M12 3 3.5 7.5v9L12 21l8.5-4.5v-9z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
  kaaba: '<path d="M4 8.5 12 5l8 3.5v9L12 21l-8-3.5z"/><path d="M4 11.5 12 15l8-3.5M12 15v6"/>',
  visa: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>',
  folder: '<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H10l2 2.5h7.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/>',
  plane: '<path d="M10.5 13.5 3 11l1.5-1.5 9 .5 4-4a1.8 1.8 0 0 1 2.5 2.5l-4 4 .5 9L14.5 19l-2.5-7.5z"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6 15h4"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/>',
  home: '<path d="m3 11 9-7.5 9 7.5"/><path d="M5.5 9.5V20h13V9.5M10 20v-6h4v6"/>',
  file: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/>',
  pen: '<path d="m4 20 1-4L17 4l3 3L8 19z"/><path d="m14 7 3 3"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-8 8"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.2 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  shield: '<path d="M12 3 4.5 6v6c0 4.5 3 7.7 7.5 9 4.5-1.3 7.5-4.5 7.5-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  history: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5"/><path d="M3.5 4v4.5H8M12 8v4.5l3 2"/>',
  cog: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3.9a7 7 0 0 0-2-1.2L14.3 3h-4l-.3 2.6a7 7 0 0 0-2 1.2l-2.3-.9-2 3.4 2 1.5a7 7 0 0 0 0 2.4l-2 1.5 2 3.4 2.3-.9a7 7 0 0 0 2 1.2l.3 2.6h4l.3-2.6a7 7 0 0 0 2-1.2l2.3.9 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  download: '<path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/>',
  upload: '<path d="M12 16V5m0 0-4 4m4-4 4 4M5 20h14"/>',
  print: '<path d="M7 9V3h10v6M7 17H4.5A1.5 1.5 0 0 1 3 15.5v-5A1.5 1.5 0 0 1 4.5 9h15a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5H17"/><rect x="7" y="14" width="10" height="7"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  edit: '<path d="m4 20 1-4L16 5l3 3L8 19z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  alert: '<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.5h.01"/>',
  logout: '<path d="M10 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H10M15 8l4 4-4 4M19 12H9"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  phone: '<path d="M5 4h3.5l1.5 4-2 1.5a11 11 0 0 0 6.5 6.5L16 14l4 1.5V19a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  message: '<path d="M4 5h16v11H9l-5 4z"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4-2v-4z"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
};
export type IconName = keyof typeof P;
export function AI({ name, size = 20 }: { name: IconName | string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"
      className="ad-ico" dangerouslySetInnerHTML={{ __html: P[name] ?? P.file }} />
  );
}

/* ---------- badges ---------- */
const TONE: Record<string, string> = {
  confirmed: "ok", completed: "ok", resolved: "ok", published: "ok", successful: "ok", payment_received: "ok", approved: "ok", verified: "ok", paid: "ok", done: "ok", processed: "ok", converted: "ok", received: "ok",
  cancelled: "bad", failed: "bad", rejected: "bad", archived: "mute", closed: "mute", unpublished: "mute", expired: "bad", issue: "bad", overdue: "bad", unpaid: "bad",
  new: "gold", pending_review: "gold", awaiting_payment: "gold", pending: "gold", requested: "gold", draft: "mute", in_review: "gold", open: "gold", part_paid: "gold", documents_required: "gold", follow_up_required: "gold",
  processing: "info", under_review: "info", submitted: "info", scheduled: "info", in_progress: "info", contacted: "info", interested: "info", documents_received: "info", awaiting_customer: "info", awaiting_season_details: "info",
  urgent: "bad", high: "gold",
};
export function Badge({ status, text }: { status: string; text?: string }) {
  return <span className={`ad-badge ad-badge--${TONE[status] ?? "mute"}`}>{text ?? label(status)}</span>;
}

/* ---------- layout primitives ---------- */
export function PageHeader({ title, subtitle, actions, back }: { title: string; subtitle?: string; actions?: ReactNode; back?: { to: string; label: string } }) {
  return (
    <header className="ad-page-head">
      <div>
        {back && <Link to={back.to} className="ad-back"><AI name="left" size={16} /> {back.label}</Link>}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="ad-page-actions">{actions}</div>}
    </header>
  );
}
export function Card({ title, actions, children, className = "", pad = true }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={`ad-card ${className}`}>
      {(title || actions) && <div className="ad-card-head"><h2>{title}</h2>{actions && <div className="ad-card-actions">{actions}</div>}</div>}
      <div className={pad ? "ad-card-body" : ""}>{children}</div>
    </section>
  );
}
export function Btn({ kind = "secondary", size, icon, children, ...rest }: { kind?: "primary" | "gold" | "secondary" | "danger" | "ghost"; size?: "sm"; icon?: IconName; children?: ReactNode } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className">) {
  return (
    <button type="button" className={`ad-btn ad-btn--${kind}${size ? ` ad-btn--${size}` : ""}`} {...rest}>
      {icon && <AI name={icon} size={size === "sm" ? 15 : 17} />}
      {children && <span>{children}</span>}
    </button>
  );
}
export function BtnLink({ to, kind = "secondary", icon, children, size }: { to: string; kind?: "primary" | "gold" | "secondary"; icon?: IconName; children: ReactNode; size?: "sm" }) {
  return <Link to={to} className={`ad-btn ad-btn--${kind}${size ? ` ad-btn--${size}` : ""}`}>{icon && <AI name={icon} size={17} />}<span>{children}</span></Link>;
}
export function Empty({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return <div className="ad-empty"><AI name="folder" size={30} /><h3>{title}</h3>{text && <p>{text}</p>}{action}</div>;
}
export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "bad" | "ok"; children: ReactNode }) {
  return <div className={`ad-notice ad-notice--${tone}`} role={tone === "bad" ? "alert" : "status"}><AI name={tone === "ok" ? "check" : "alert"} size={18} /><div>{children}</div></div>;
}

/** Loading / error / success wrapper for useLoad states. */
export function LoadView<T>({ state, retry, children }: { state: Load<T>; retry?: () => void; children: (d: T) => ReactNode }) {
  if (state.status === "loading") return <div className="ad-loading" role="status" aria-live="polite"><span className="ad-spinner" /> Loading…</div>;
  if (state.status === "error")
    return (
      <div className="ad-empty" role="alert">
        <AI name="alert" size={30} /><h3>We could not load this</h3><p>{state.message}</p>
        {retry && <Btn onClick={retry}>Try again</Btn>}
      </div>
    );
  return <>{children(state.data)}</>;
}

/* ---------- tables ---------- */
export interface Col<T> { key: string; header: string; render: (r: T) => ReactNode; className?: string }
export function DataTable<T>({ cols, rows, rowKey, onRowClick, empty }: { cols: Col<T>[]; rows: T[]; rowKey: (r: T) => string; onRowClick?: (r: T) => void; empty?: ReactNode }) {
  if (rows.length === 0) return <>{empty ?? <Empty title="Nothing to show" text="No records match the current filters." />}</>;
  return (
    <div className="ad-table-wrap">
      <table className="ad-table">
        <thead><tr>{cols.map((c) => <th key={c.key} scope="col" className={c.className}>{c.header}</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={rowKey(r)} className={onRowClick ? "is-link" : undefined} onClick={onRowClick ? () => onRowClick(r) : undefined}
              tabIndex={onRowClick ? 0 : undefined} onKeyDown={onRowClick ? (e) => { if (e.key === "Enter") onRowClick(r); } : undefined}>
              {cols.map((c) => <td key={c.key} data-label={c.header} className={c.className}>{c.render(r)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function Pagination({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return <p className="ad-count">{total} record{total === 1 ? "" : "s"}</p>;
  return (
    <nav className="ad-pager" aria-label="Pagination">
      <span className="ad-count">{page * pageSize + 1}–{Math.min(total, (page + 1) * pageSize)} of {total}</span>
      <Btn size="sm" icon="left" disabled={page === 0} onClick={() => onPage(page - 1)} aria-label="Previous page" />
      <span aria-current="page">Page {page + 1} / {pages}</span>
      <Btn size="sm" icon="right" disabled={page + 1 >= pages} onClick={() => onPage(page + 1)} aria-label="Next page" />
    </nav>
  );
}
export function SearchBox({ value, onChange, placeholder = "Search" }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="ad-search">
      <AI name="search" size={17} /><span className="sr-only">{placeholder}</span>
      <input type="search" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
export function FilterSelect({ label: l, value, onChange, options, all = "All" }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; all?: string }) {
  return (
    <label className="ad-filter"><span>{l}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{all}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}
export const opts = (vals: string[]) => vals.map((v) => ({ value: v, label: label(v).replace(/^./, (c) => c.toUpperCase()) }));

/* ---------- forms ---------- */
export function Field({ label: l, help, error, required, children, wide }: { label: string; help?: string; error?: string; required?: boolean; children: ReactNode; wide?: boolean }) {
  return (
    <label className={`ad-field${wide ? " ad-field--wide" : ""}`}>
      <span>{l}{required && <em aria-hidden="true"> *</em>}</span>
      {children}
      {help && <small>{help}</small>}
      {error && <small className="ad-err" role="alert">{error}</small>}
    </label>
  );
}
export function Check({ checked, onChange, children, disabled }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; disabled?: boolean }) {
  return <label className="ad-check"><input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} /><span>{children}</span></label>;
}
export function Tabs({ tabs, active, onChange }: { tabs: { id: string; label: string; count?: number }[]; active: string; onChange: (id: string) => void }) {
  return (
    <div className="ad-tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={active === t.id} className={active === t.id ? "is-active" : ""} onClick={() => onChange(t.id)}>
          {t.label}{t.count != null && <em>{t.count}</em>}
        </button>
      ))}
    </div>
  );
}
export function Facts({ items }: { items: [string, ReactNode][] }) {
  return <dl className="ad-facts">{items.filter(([, v]) => v != null && v !== "").map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

/* ---------- modal, confirm, toast ---------- */
export function Modal({ title, onClose, children, footer, wide }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const first = ref.current?.querySelector<HTMLElement>("input,select,textarea,button:not([data-close])");
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && ref.current) {
        const f = Array.from(ref.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])"));
        if (f.length === 0) return;
        const a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; prev?.focus(); };
  }, [onClose]);
  return (
    <div className="ad-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} className={`ad-modal${wide ? " ad-modal--wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="ad-modal-head"><h2>{title}</h2><button type="button" data-close aria-label="Close" onClick={onClose}><AI name="x" /></button></div>
        <div className="ad-modal-body">{children}</div>
        {footer && <div className="ad-modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

interface ConfirmOpts { title: string; text?: string; confirmLabel?: string; danger?: boolean }
interface Toast { id: number; tone: "ok" | "bad"; text: string }
interface Ctx { toast: (text: string, tone?: "ok" | "bad") => void; confirm: (o: ConfirmOpts) => Promise<boolean> }
const FeedbackCtx = createContext<Ctx | null>(null);
export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [ask, setAsk] = useState<(ConfirmOpts & { done: (v: boolean) => void }) | null>(null);
  const toast = useCallback((text: string, tone: "ok" | "bad" = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, tone, text }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);
  const confirm = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setAsk({ ...o, done: resolve })), []);
  const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);
  const close = (v: boolean) => { ask?.done(v); setAsk(null); };
  return (
    <FeedbackCtx.Provider value={value}>
      {children}
      <div className="ad-toasts" aria-live="polite">{toasts.map((t) => <div key={t.id} className={`ad-toast ad-toast--${t.tone}`}><AI name={t.tone === "ok" ? "check" : "alert"} size={18} />{t.text}</div>)}</div>
      {ask && (
        <Modal title={ask.title} onClose={() => close(false)} footer={<><Btn onClick={() => close(false)}>Cancel</Btn><Btn kind={ask.danger ? "danger" : "primary"} onClick={() => close(true)}>{ask.confirmLabel ?? "Confirm"}</Btn></>}>
          <p>{ask.text}</p>
        </Modal>
      )}
    </FeedbackCtx.Provider>
  );
}
export function useFeedback() {
  const v = useContext(FeedbackCtx);
  if (!v) throw new Error("FeedbackProvider missing");
  return v;
}
