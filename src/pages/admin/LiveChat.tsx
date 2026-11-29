import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { supabase } from "../../lib/supabase";
import { Link, useNavigate, useSearchParams } from "../../router";
import { AI, Btn, Modal, PageHeader, errMsg, fmtDateTime, rpc, useFeedback, type Rec } from "./kit";
import { staffOpts, useStaffDirectory } from "./Crud";
import { useAuth } from "../../lib/auth";

type Scope = "mine" | "unassigned" | "all";
type Status = "active" | "closed";
interface Row { id: string; full_name: string; email: string; topic: string | null; status: "open" | "pending" | "closed"; assigned_to: string | null; assigned_name: string | null; staff_unread: number; last_message_at: string; last_message_preview: string | null; guest_online: boolean; rating: number | null }
interface ListData { rows: Row[]; counts: { mine: number; unassigned: number; all: number } }
interface Msg { id: string; sender: "guest" | "staff" | "system"; body: string; internal: boolean; created_at: string; staff_name: string | null }
interface Conv { id: string; full_name: string; email: string; phone: string | null; topic: string | null; page_path: string | null; status: "open" | "pending" | "closed"; assigned_to: string | null; assigned_name: string | null; enquiry_id: string | null; rating: number | null; rating_note: string | null; created_at: string; closed_at: string | null; guest_typing: boolean; guest_online: boolean }
interface Quick { id: string; title: string; body: string }

const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]?.toUpperCase()).join("") || "?";
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
function ago(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}
const dayLabel = (iso: string) => {
  const d = new Date(iso), t = new Date();
  const y = new Date(); y.setDate(t.getDate() - 1);
  return d.toDateString() === t.toDateString() ? "Today" : d.toDateString() === y.toDateString() ? "Yesterday" : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
};
function linkify(text: string) {
  return text.split(/(https?:\/\/[^\s<>"]+)/g).map((p, i) => (/^https?:\/\//.test(p) ? <a key={i} href={p} target="_blank" rel="noopener noreferrer nofollow">{p}</a> : p));
}

/** Runs `fn` now and then every `ms` while the tab is visible. */
function usePoll(fn: () => Promise<void>, ms: number, deps: unknown[]) {
  useEffect(() => {
    let stop = false;
    let t = 0;
    const run = async () => {
      if (stop) return;
      if (!document.hidden) { try { await fn(); } catch { /* try again next time */ } }
      if (!stop) t = window.setTimeout(run, ms);
    };
    void run();
    const vis = () => { if (!document.hidden) void fn().catch(() => undefined); };
    document.addEventListener("visibilitychange", vis);
    return () => { stop = true; window.clearTimeout(t); document.removeEventListener("visibilitychange", vis); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export default function LiveChat() {
  const params = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const selected = params.get("id");
  const [scope, setScope] = useState<Scope>("all");
  const [status, setStatus] = useState<Status>("active");
  const [q, setQ] = useState("");
  const [list, setList] = useState<ListData | null>(null);
  const [loadErr, setLoadErr] = useState("");
  const [settings, setSettings] = useState(false);

  const loadList = useCallback(async () => {
    try {
      const d = await rpc<ListData>("chat_staff_list", { p_scope: scope, p_status: status, p_q: q.trim() || null });
      setList(d); setLoadErr("");
    } catch (e) { setLoadErr(errMsg(e)); }
  }, [scope, status, q]);
  usePoll(loadList, 5000, [loadList]);
  usePoll(async () => { await rpc("chat_staff_heartbeat"); }, 45000, []);

  const open = (id: string | null) => navigate(id ? `/admin/chat?id=${id}` : "/admin/chat");

  return (
    <>
      <PageHeader
        title="Live Chat"
        subtitle="Talk with website visitors in real time. Visitors see you as online while this page is open."
        actions={<Btn icon="cog" onClick={() => setSettings(true)}>Chat settings</Btn>}
      />
      {loadErr && !list && <div className="ad-empty" role="alert"><AI name="alert" size={30} /><h3>We could not load chats</h3><p>{loadErr}</p><Btn onClick={loadList}>Try again</Btn></div>}
      {(list || !loadErr) && (
        <div className={`lc-wrap${selected ? " has-thread" : ""}`}>
          <aside className="lc-list" aria-label="Conversations">
            <div className="lc-tabs" role="tablist">
              {([["all", "All"], ["mine", "Mine"], ["unassigned", "Unassigned"]] as [Scope, string][]).map(([k, l]) => (
                <button key={k} role="tab" aria-selected={scope === k} className={scope === k ? "is-on" : ""} onClick={() => setScope(k)}>
                  {l}{list && status === "active" && list.counts[k] > 0 && <b>{list.counts[k]}</b>}
                </button>
              ))}
            </div>
            <div className="lc-filters">
              <label className="lc-search"><AI name="search" size={16} /><span className="sr-only">Search chats</span>
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email or topic" /></label>
              <select value={status} onChange={(e) => setStatus(e.target.value as Status)} aria-label="Show">
                <option value="active">Active</option><option value="closed">Closed</option>
              </select>
            </div>
            <div className="lc-rows">
              {!list && <p className="lc-empty"><span className="ad-spinner" /> Loading…</p>}
              {list && list.rows.length === 0 && (
                <p className="lc-empty">{status === "closed" ? "No closed chats yet." : q ? "No chats match your search." : "No active chats. New visitor chats will appear here."}</p>
              )}
              {list?.rows.map((r) => (
                <button key={r.id} className={`lc-item${selected === r.id ? " is-on" : ""}${r.staff_unread ? " is-unread" : ""}`} onClick={() => open(r.id)}>
                  <span className="lc-av">{initials(r.full_name)}{r.guest_online && r.status !== "closed" && <i title="Visitor is on the site" />}</span>
                  <span className="lc-item-main">
                    <span className="lc-item-top"><strong>{r.full_name}</strong><time>{ago(r.last_message_at)}</time></span>
                    <span className="lc-item-prev">{r.last_message_preview || "—"}</span>
                    <span className="lc-item-tags">
                      {r.topic && <em>{r.topic}</em>}
                      <em className={r.assigned_to ? "" : "is-warn"}>{r.assigned_name ? r.assigned_name.split(" ")[0] : "Unassigned"}</em>
                      {r.status === "closed" && <em>Closed</em>}
                    </span>
                  </span>
                  {r.staff_unread > 0 && <span className="lc-unread" aria-label={`${r.staff_unread} unread`}>{r.staff_unread}</span>}
                </button>
              ))}
            </div>
          </aside>

          <section className="lc-thread" aria-label="Conversation">
            {selected ? <Thread key={selected} id={selected} onBack={() => open(null)} onChanged={loadList} />
              : <div className="lc-placeholder"><AI name="message" size={42} /><h3>Select a conversation</h3><p>Pick a chat on the left to read it and reply.</p></div>}
          </section>
        </div>
      )}
      {settings && <SettingsModal onClose={() => setSettings(false)} onSaved={() => toast("Chat settings saved.")} />}
    </>
  );
}

function Thread({ id, onBack, onChanged }: { id: string; onBack: () => void; onChanged: () => void }) {
  const { staff } = useAuth();
  const { toast, confirm } = useFeedback();
  const directory = useStaffDirectory();
  const [conv, setConv] = useState<Conv | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [err, setErr] = useState("");
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState(false);
  const [busy, setBusy] = useState(false);
  const [quick, setQuick] = useState<Quick[]>([]);
  const [showQuick, setShowQuick] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const lastCount = useRef(0);
  const lastTyping = useRef(0);
  const closed = conv?.status === "closed";

  const load = useCallback(async () => {
    try {
      const d = await rpc<{ conversation: Conv; messages: Msg[] }>("chat_staff_get", { p_id: id });
      setConv(d.conversation);
      setMsgs((prev) => (prev.length === d.messages.length && prev[prev.length - 1]?.id === d.messages[d.messages.length - 1]?.id ? prev : d.messages));
      setErr("");
    } catch (e) { setErr(errMsg(e)); }
  }, [id]);
  usePoll(load, 3000, [load]);

  const loadQuick = useCallback(async () => {
    const { data } = await supabase.from("chat_quick_replies").select("id,title,body").order("sort_order").order("created_at");
    setQuick((data ?? []) as Quick[]);
  }, []);
  useEffect(() => { void loadQuick(); }, [loadQuick]);

  useEffect(() => {
    if (msgs.length !== lastCount.current) {
      lastCount.current = msgs.length;
      log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" });
    }
  }, [msgs]);

  const resize = () => { const el = box.current; if (el) { el.style.height = "auto"; el.style.height = `${Math.min(el.scrollHeight, 150)}px`; } };

  const send = async () => {
    const body = draft.trim();
    if (!body || busy) return;
    setBusy(true);
    try {
      await rpc("chat_staff_send", { p_id: id, p_body: body, p_internal: note });
      setDraft(""); requestAnimationFrame(resize);
      await load(); onChanged();
    } catch (e) { toast(errMsg(e), "bad"); } finally { setBusy(false); box.current?.focus(); }
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); }
  };
  const onType = (v: string) => {
    setDraft(v); resize();
    if (v && !note && Date.now() - lastTyping.current > 3000) { lastTyping.current = Date.now(); void rpc("chat_staff_typing", { p_id: id }).catch(() => undefined); }
  };

  const assign = async (staffId: string | null) => {
    try { await rpc("chat_staff_assign", { p_id: id, p_staff: staffId }); toast(staffId ? "Chat assigned." : "Chat unassigned."); await load(); onChanged(); }
    catch (e) { toast(errMsg(e), "bad"); }
  };
  const setStatus = async (s: "open" | "closed") => {
    if (s === "closed" && !(await confirm({ title: "Close this chat?", text: "The visitor will be told the chat has ended and can leave a rating. You can reopen it later.", confirmLabel: "Close chat" }))) return;
    try { await rpc("chat_staff_status", { p_id: id, p_status: s }); await load(); onChanged(); }
    catch (e) { toast(errMsg(e), "bad"); }
  };
  const saveQuick = async () => {
    const title = (saving ?? "").trim();
    if (!title || !draft.trim()) return;
    const { error } = await supabase.from("chat_quick_replies").insert({ title: title.slice(0, 60), body: draft.trim().slice(0, 1000), sort_order: quick.length + 1, created_by: staff!.id });
    if (error) { toast(errMsg(error), "bad"); return; }
    setSaving(null); toast("Saved as a quick reply."); void loadQuick();
  };
  const delQuick = async (q: Quick) => {
    if (!(await confirm({ title: `Delete “${q.title}”?`, text: "This removes the quick reply for every staff member.", confirmLabel: "Delete", danger: true }))) return;
    const { error } = await supabase.from("chat_quick_replies").delete().eq("id", q.id);
    if (error) toast(errMsg(error), "bad"); else void loadQuick();
  };

  const mine = conv?.assigned_to === staff?.id;
  const people = useMemo(() => staffOpts(directory), [directory]);

  if (err && !conv) return <div className="lc-placeholder" role="alert"><AI name="alert" size={36} /><h3>Could not open this chat</h3><p>{err}</p><Btn onClick={onBack}>Back to list</Btn></div>;
  if (!conv) return <div className="lc-placeholder"><span className="ad-spinner" /></div>;

  let lastDay = "";
  return (
    <>
      <header className="lc-head">
        <button className="lc-back" onClick={onBack} aria-label="Back to conversations"><AI name="left" size={20} /></button>
        <span className="lc-av lc-av--lg">{initials(conv.full_name)}{conv.guest_online && !closed && <i title="Visitor is on the site" />}</span>
        <div className="lc-head-main">
          <h2>{conv.full_name}</h2>
          <p>
            <a href={`mailto:${conv.email}`}>{conv.email}</a>
            {conv.phone && <> · <a href={`tel:${conv.phone.replace(/\s/g, "")}`}>{conv.phone}</a></>}
          </p>
          <p className="lc-head-sub">
            {conv.topic && <span className="ad-pill">{conv.topic}</span>}
            <span>Started {fmtDateTime(conv.created_at)}</span>
            {conv.page_path && <span>on {conv.page_path}</span>}
            {!closed && <span className={conv.guest_online ? "lc-live" : ""}>{conv.guest_online ? "● Visitor online" : "Visitor offline"}</span>}
            {conv.enquiry_id && <Link to={`/admin/enquiries?id=${conv.enquiry_id}`}>View enquiry record →</Link>}
          </p>
        </div>
        <div className="lc-head-actions">
          <label className="lc-assign">
            <span>Assigned to</span>
            <select value={conv.assigned_to ?? ""} onChange={(e) => void assign(e.target.value || null)}>
              <option value="">Unassigned</option>
              {people.map((p) => <option key={p.value} value={p.value}>{p.label}{p.value === staff?.id ? " (me)" : ""}</option>)}
            </select>
          </label>
          {!mine && <Btn size="sm" kind="gold" onClick={() => void assign(staff!.id)}>Take this chat</Btn>}
          {closed ? <Btn size="sm" onClick={() => void setStatus("open")}>Reopen</Btn> : <Btn size="sm" icon="check" onClick={() => void setStatus("closed")}>Close chat</Btn>}
        </div>
      </header>

      <div className="lc-log" ref={log} role="log" aria-live="polite">
        {msgs.map((m, i) => {
          const day = new Date(m.created_at).toDateString();
          const showDay = day !== lastDay; lastDay = day;
          const prev = msgs[i - 1];
          const grouped = !!prev && prev.sender === m.sender && prev.internal === m.internal && prev.staff_name === m.staff_name && !showDay && new Date(m.created_at).getTime() - new Date(prev.created_at).getTime() < 180000;
          return (
            <div key={m.id}>
              {showDay && <div className="lc-day"><span>{dayLabel(m.created_at)}</span></div>}
              {m.sender === "system"
                ? <div className="lc-system"><span>{m.body}</span></div>
                : (
                  <div className={`lc-msg lc-msg--${m.sender}${m.internal ? " is-note" : ""}${grouped ? " is-grouped" : ""}`}>
                    {!grouped && <span className="lc-from">{m.sender === "guest" ? conv.full_name : m.staff_name || "Staff"}{m.internal && " · internal note"}</span>}
                    <div className="lc-bubble">{linkify(m.body)}</div>
                    <time>{clock(m.created_at)}</time>
                  </div>
                )}
            </div>
          );
        })}
        {conv.guest_typing && !closed && <div className="lc-msg lc-msg--guest"><div className="lc-bubble lc-typing" aria-label={`${conv.full_name} is typing`}><i /><i /><i /></div></div>}
        {closed && (
          <div className="lc-closed">
            <strong>This chat is closed.</strong>
            {conv.rating ? <span>Visitor rating: {"★".repeat(conv.rating)}{"☆".repeat(5 - conv.rating)}{conv.rating_note ? ` · “${conv.rating_note}”` : ""}</span> : <span>No rating left.</span>}
          </div>
        )}
      </div>

      <div className={`lc-composer${note ? " is-note" : ""}`}>
        <div className="lc-mode" role="tablist">
          <button role="tab" aria-selected={!note} className={!note ? "is-on" : ""} onClick={() => setNote(false)} disabled={closed}>Reply to visitor</button>
          <button role="tab" aria-selected={note} className={note ? "is-on" : ""} onClick={() => setNote(true)}>Internal note</button>
          <div className="lc-quick-wrap">
            <button type="button" className="lc-quick-btn" onClick={() => setShowQuick((s) => !s)} aria-expanded={showQuick}><AI name="bolt" size={15} /> Quick replies</button>
            {showQuick && (
              <div className="lc-quick" role="menu">
                {quick.length === 0 && <p>No quick replies yet.</p>}
                {quick.map((q) => (
                  <div key={q.id} className="lc-quick-item">
                    <button type="button" role="menuitem" onClick={() => { setDraft((d) => (d ? d + "\n" : "") + q.body); setShowQuick(false); setNote(false); requestAnimationFrame(() => { resize(); box.current?.focus(); }); }}>
                      <b>{q.title}</b><span>{q.body}</span>
                    </button>
                    <button type="button" className="lc-del" aria-label={`Delete ${q.title}`} onClick={() => void delQuick(q)}><AI name="trash" size={15} /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        {note && <p className="lc-note-hint">Only staff can see internal notes. The visitor never does.</p>}
        <div className="lc-input">
          <textarea ref={box} rows={1} value={draft} maxLength={2000} disabled={closed && !note}
            placeholder={closed && !note ? "This chat is closed. Reopen it to reply." : note ? "Write a note for your team…" : "Type your reply… (Enter to send, Shift+Enter for a new line)"}
            onChange={(e) => onType(e.target.value)} onKeyDown={onKey} aria-label={note ? "Internal note" : "Reply"} />
          <Btn kind={note ? "gold" : "primary"} icon="right" onClick={() => void send()} disabled={busy || !draft.trim() || (closed && !note)}>{note ? "Add note" : "Send"}</Btn>
        </div>
        {draft.trim() && !note && (
          saving === null
            ? <button type="button" className="lc-link" onClick={() => setSaving("")}>Save this as a quick reply</button>
            : <div className="lc-save"><input autoFocus value={saving} onChange={(e) => setSaving(e.target.value)} maxLength={60} placeholder="Name for this quick reply" aria-label="Quick reply name"
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void saveQuick(); } if (e.key === "Escape") setSaving(null); }} />
                <Btn size="sm" kind="primary" onClick={() => void saveQuick()} disabled={!saving.trim()}>Save</Btn><Btn size="sm" onClick={() => setSaving(null)}>Cancel</Btn></div>
        )}
      </div>
    </>
  );
}

function SettingsModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const { toast } = useFeedback();
  const [enabled, setEnabled] = useState(true);
  const [greeting, setGreeting] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    rpc<Rec>("chat_staff_settings").then((s) => { setEnabled(!!s.enabled); setGreeting(String(s.greeting ?? "")); setReady(true); }).catch((e) => { toast(errMsg(e), "bad"); onClose(); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const save = async () => {
    setBusy(true);
    try { await rpc("chat_staff_set_settings", { p_enabled: enabled, p_greeting: greeting }); onSaved(); onClose(); }
    catch (e) { toast(errMsg(e), "bad"); } finally { setBusy(false); }
  };
  return (
    <Modal title="Chat settings" onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" onClick={() => void save()} disabled={!ready || busy}>{busy ? "Saving…" : "Save settings"}</Btn></>}>
      {!ready ? <p><span className="ad-spinner" /> Loading…</p> : (
        <div className="ad-stack">
          <label className="lc-check"><input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
            <span><b>Accept new live chats</b><small>When off, visitors see the WhatsApp, phone and enquiry form options instead. Chats already open keep working.</small></span></label>
          <label className="ad-field"><span>Welcome message <small>(optional)</small></span>
            <textarea rows={3} maxLength={300} value={greeting} onChange={(e) => setGreeting(e.target.value)} placeholder="Shown at the top of the chat window. Leave empty to use the default." /></label>
        </div>
      )}
    </Modal>
  );
}
