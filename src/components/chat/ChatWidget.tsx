import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { site } from "../../data/site";
import { Link } from "../../router";
import { isEmail, isPhone } from "../../services/validation";
import {
  chatConfig, chatEnd, chatGet, chatSend, chatStart, chatTyping, hasChatHistory, loadProfile, markChatStarted, saveProfile,
  type ChatConfig, type ChatMsg, type ChatState,
} from "../../services/chat";

const TOPICS = ["Umrah packages", "Hajj registration", "Visa assistance", "Something else"];
const MAX_LEN = 2000;
const SEEN_KEY = "wt_chat_seen_count";

/* ---------- small inline icons ---------- */
const Svg = ({ children, size = 24 }: { children: ReactNode; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>
);
const IconChat = ({ size }: { size?: number }) => <Svg size={size}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4h0A2.5 2.5 0 0 1 4 13.5z" /><path d="M8.5 8.5h7M8.5 11.5h4.5" /></Svg>;
const IconWhatsApp = ({ size }: { size?: number }) => <Svg size={size}><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z" /><path d="M9 8.2c.3-.5.7-.5 1-.4l.7 1.6c.1.3 0 .5-.2.7l-.5.6c.6 1.2 1.6 2.1 2.8 2.7l.6-.6c.2-.2.5-.3.7-.2l1.6.8c.2.1.3.5 0 1-.4.8-1.3 1.2-2.2 1-2.7-.7-4.9-2.9-5.6-5.5-.1-.7.2-1.4.8-1.7z" /></Svg>;
const IconSend = ({ size }: { size?: number }) => <Svg size={size}><path d="M21 3 10 14" /><path d="m21 3-7 18-4-7-7-4z" /></Svg>;
const IconClose = ({ size }: { size?: number }) => <Svg size={size}><path d="M6 6l12 12M18 6 6 18" /></Svg>;
const IconDown = ({ size }: { size?: number }) => <Svg size={size}><path d="m6 9 6 6 6-6" /></Svg>;
const IconBack = ({ size }: { size?: number }) => <Svg size={size}><path d="m15 6-6 6 6 6" /></Svg>;
const IconMore = ({ size }: { size?: number }) => <Svg size={size}><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></Svg>;
const IconPhone = ({ size }: { size?: number }) => <Svg size={size}><path d="M5 4h3.5l1.5 4-2 1.5a11 11 0 0 0 6.5 6.5L16 14l4 1.5V19a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z" /></Svg>;
const IconMail = ({ size }: { size?: number }) => <Svg size={size}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 7 8.5 6 8.5-6" /></Svg>;
const IconStar = ({ filled }: { filled: boolean }) => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.2 6.5 20.2l1-6.2L3 9.6l6.2-.9z" /></svg>
);

/* ---------- helpers ---------- */
const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]?.toUpperCase()).join("") || "W";
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const dayKey = (iso: string) => new Date(iso).toDateString();
function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yest = new Date(); yest.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yest.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}
/** Turns http(s) links in a message into safe links. Everything else stays plain text. */
function linkify(text: string): ReactNode[] {
  return text.split(/(https?:\/\/[^\s<>"]+)/g).map((part, i) =>
    /^https?:\/\//.test(part)
      ? <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow">{part}</a>
      : part
  );
}
const sameState = (a: ChatState, b: ChatState) => {
  const ca = a.conversation, cb = b.conversation;
  if (!ca || !cb) return ca === cb;
  return a.messages.length === b.messages.length && a.messages[a.messages.length - 1]?.id === b.messages[b.messages.length - 1]?.id && ca.id === cb.id && ca.status === cb.status &&
    ca.staff_typing === cb.staff_typing && ca.assigned_name === cb.assigned_name && ca.rating === cb.rating;
};
const readSeen = (id: string | undefined): number | null => {
  try { const [k, n] = (localStorage.getItem(SEEN_KEY) ?? "").split(":"); return id && k === id ? Number(n) : null; } catch { return null; }
};
const writeSeen = (id: string, n: number) => { try { localStorage.setItem(SEEN_KEY, `${id}:${n}`); } catch { /* storage unavailable */ } };

interface Pending { id: string; body: string; failed?: boolean }

export default function ChatWidget() {
  const { whatsapp, phone, email } = site.contact;
  const [open, setOpen] = useState(false);
  const [cfg, setCfg] = useState<ChatConfig | null>(null);
  const [state, setState] = useState<ChatState>({ conversation: null, messages: [] });
  const [loaded, setLoaded] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [dismissed, setDismissed] = useState<string | null>(null);
  const [seen, setSeen] = useState<number | null>(null);
  const [peek, setPeek] = useState<{ name: string; body: string } | null>(null);
  const [hint, setHint] = useState(false);
  const [topic, setTopic] = useState("");

  const conv = state.conversation;
  const live = !!conv && conv.status !== "closed";
  const showThread = !!conv && !formOpen && !(conv.status === "closed" && dismissed === conv.id);

  /* ----- data ----- */
  const refresh = useCallback(async () => {
    try {
      const s = await chatGet();
      setState((prev) => (sameState(prev, s) ? prev : s));
      setLoaded(true);
    } catch { /* offline or paused: try again on the next tick */ }
  }, []);

  // A returning visitor: quietly check once whether a chat is in progress.
  useEffect(() => {
    if (!hasChatHistory()) { setLoaded(true); return; }
    const t = window.setTimeout(refresh, 1500);
    return () => window.clearTimeout(t);
  }, [refresh]);

  // Load settings and the latest messages each time the panel opens.
  useEffect(() => {
    if (!open) return;
    chatConfig().then(setCfg).catch(() => setCfg({ enabled: true, online: false, greeting: null }));
    if (hasChatHistory()) void refresh();
  }, [open, refresh]);

  // Poll while a chat is live (fast when open, slow when minimised). Pauses in background tabs.
  useEffect(() => {
    if (!live && !(open && conv)) return;
    let stop = false;
    let t = 0;
    const tick = async () => {
      if (stop) return;
      if (!document.hidden) await refresh();
      if (!stop) t = window.setTimeout(tick, open ? 3500 : 15000);
    };
    t = window.setTimeout(tick, open ? 3500 : 15000);
    const vis = () => { if (!document.hidden) void refresh(); };
    document.addEventListener("visibilitychange", vis);
    return () => { stop = true; window.clearTimeout(t); document.removeEventListener("visibilitychange", vis); };
  }, [live, open, conv, refresh]);

  /* ----- unread badge + preview ----- */
  useEffect(() => {
    if (!conv) return;
    if (open) { writeSeen(conv.id, state.messages.length); setSeen(state.messages.length); return; }
    setSeen((cur) => cur ?? readSeen(conv.id) ?? state.messages.length);
  }, [open, conv, state.messages.length]);

  const unread = useMemo(() => {
    if (open || seen == null) return 0;
    return state.messages.slice(seen).filter((m) => m.sender !== "guest").length;
  }, [open, seen, state.messages]);

  useEffect(() => {
    if (open || unread === 0) { if (open) setPeek(null); return; }
    const last = [...state.messages].reverse().find((m) => m.sender === "staff");
    if (!last) return;
    setPeek({ name: last.staff_name || "Our team", body: last.body });
    const t = window.setTimeout(() => setPeek(null), 9000);
    return () => window.clearTimeout(t);
  }, [unread, open, state.messages]);

  // A gentle "Chat with us" nudge on desktop, once per visit.
  useEffect(() => {
    if (sessionStorage.getItem("wt_chat_hint") || !window.matchMedia("(min-width: 700px)").matches) return;
    const t = window.setTimeout(() => setHint(true), 5000);
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!hint) return;
    const t = window.setTimeout(() => { setHint(false); sessionStorage.setItem("wt_chat_hint", "1"); }, 9000);
    return () => window.clearTimeout(t);
  }, [hint]);

  useEffect(() => {
    if (!open) return;
    const esc = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open]);

  const openPanel = (t = "") => {
    setHint(false); setPeek(null);
    sessionStorage.setItem("wt_chat_hint", "1");
    if (t) { setTopic(t); setFormOpen(true); }
    setOpen(true);
  };

  const waHref = whatsapp ? `https://wa.me/${whatsapp}?text=${encodeURIComponent("Assalamu alaikum, I would like to make an enquiry about Wetravels Nusuk Services (Umrah, Hajj or visa).")}` : "";
  const online = !cfg ? null : cfg.online;

  return (
    <div className="cw" data-open={open}>
      {open && (
        <section className="cw-panel" role="dialog" aria-modal="false" aria-label="Chat with Wetravels Nusuk Services">
          {showThread && conv ? (
            <Thread
              state={state} refresh={refresh} online={online}
              onClose={() => setOpen(false)}
              onNew={() => { setDismissed(conv.id); setFormOpen(true); setTopic(""); }}
            />
          ) : formOpen ? (
            <StartForm
              topic={topic} setTopic={setTopic} online={online}
              onBack={() => setFormOpen(false)} onClose={() => setOpen(false)}
              onStarted={async () => { markChatStarted(); setFormOpen(false); setDismissed(null); await refresh(); }}
            />
          ) : (
            <Welcome
              cfg={cfg} waHref={waHref} phone={phone} email={email}
              onClose={() => setOpen(false)}
              onStart={(t) => { setTopic(t); setFormOpen(true); }}
              hasChat={!!conv && !showThread}
            />
          )}
        </section>
      )}

      {!open && (
        <div className="cw-fabs">
          {peek && (
            <button type="button" className="cw-peek" onClick={() => openPanel()}>
              <b>{peek.name}</b>
              <span>{peek.body.length > 90 ? peek.body.slice(0, 90) + "…" : peek.body}</span>
            </button>
          )}
          {!peek && hint && (
            <button type="button" className="cw-hint" onClick={() => openPanel()}>
              Questions? Chat with our team
              <span className="cw-hint-x" role="button" aria-label="Dismiss" onClick={(e) => { e.stopPropagation(); setHint(false); }}>×</span>
            </button>
          )}
          {waHref && (
            <a className="cw-fab cw-fab--wa" href={waHref} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp">
              <IconWhatsApp size={28} />
            </a>
          )}
          <button type="button" className="cw-fab cw-fab--chat" onClick={() => openPanel()} aria-label={unread ? `Open enquiry chat, ${unread} new message${unread > 1 ? "s" : ""}` : "Open enquiry chat"}>
            <IconChat size={28} />
            {unread > 0 && <span className="cw-badge" aria-hidden="true">{unread > 9 ? "9+" : unread}</span>}
            {unread === 0 && online && loaded && <span className="cw-online" aria-hidden="true" />}
          </button>
        </div>
      )}
    </div>
  );
}

/* ====================================================================== */
function PanelHead({ title, sub, online, avatar, onClose, onBack, extra }: {
  title: string; sub?: string; online?: boolean | null; avatar?: ReactNode; onClose: () => void; onBack?: () => void; extra?: ReactNode;
}) {
  return (
    <header className="cw-head">
      {onBack && <button type="button" className="cw-icon" onClick={onBack} aria-label="Back"><IconBack size={22} /></button>}
      <span className="cw-avatar" aria-hidden="true">{avatar ?? <IconChat size={22} />}{online && <i className="cw-avatar-dot" />}</span>
      <div className="cw-head-text">
        <strong>{title}</strong>
        {sub && <small>{sub}</small>}
      </div>
      {extra}
      <button type="button" className="cw-icon" onClick={onClose} aria-label="Minimise chat"><IconDown size={22} /></button>
    </header>
  );
}

function Welcome({ cfg, waHref, phone, email, onClose, onStart, hasChat }: {
  cfg: ChatConfig | null; waHref: string; phone?: string; email?: string; onClose: () => void; onStart: (t: string) => void; hasChat: boolean;
}) {
  const enabled = cfg ? cfg.enabled : true;
  return (
    <>
      <PanelHead title="Wetravels Nusuk Services" sub="Making Sacred Journeys Easier" online={cfg?.online} onClose={onClose} />
      <div className="cw-body cw-welcome">
        <div className="cw-hello">
          <h2>Assalamu alaikum</h2>
          <p>{cfg?.greeting || "How can we help with your Umrah or Hajj journey? Ask us anything and our team will reply right here."}</p>
          <p className={`cw-status${cfg?.online ? " is-on" : ""}`}>
            <i aria-hidden="true" />
            {!cfg ? "Checking availability…" : cfg.online ? "Our team is online now" : "We are away right now. Leave a message and we will reply by email or phone."}
          </p>
        </div>
        {enabled ? (
          <>
            <p className="cw-label">What would you like to talk about?</p>
            <div className="cw-topics">
              {TOPICS.map((t) => <button key={t} type="button" onClick={() => onStart(t)}>{t}</button>)}
            </div>
            <button type="button" className="cw-primary" onClick={() => onStart("")}>
              <IconChat size={20} /><span>{hasChat ? "Start a new chat" : "Start a chat"}</span>
            </button>
          </>
        ) : (
          <p className="cw-note">Live chat is switched off at the moment. Please reach us another way below.</p>
        )}
        <div className="cw-alt">
          <p className="cw-label">Prefer another way?</p>
          {waHref && <a href={waHref} target="_blank" rel="noopener noreferrer" className="cw-alt-row cw-alt-row--wa"><IconWhatsApp size={20} /><span>Chat on WhatsApp</span></a>}
          {phone && <a href={`tel:${phone.replace(/\s/g, "")}`} className="cw-alt-row"><IconPhone size={20} /><span>{phone}</span></a>}
          {email && <a href={`mailto:${email}`} className="cw-alt-row"><IconMail size={20} /><span>{email}</span></a>}
          <Link to="/contact" className="cw-alt-link" onClick={onClose}>Open the full enquiry form →</Link>
        </div>
      </div>
    </>
  );
}

function StartForm({ topic, setTopic, online, onBack, onClose, onStarted }: {
  topic: string; setTopic: (t: string) => void; online: boolean | null; onBack: () => void; onClose: () => void; onStarted: () => Promise<void>;
}) {
  const init = useMemo(loadProfile, []);
  const [name, setName] = useState(init.full_name);
  const [mail, setMail] = useState(init.email);
  const [tel, setTel] = useState(init.phone);
  const [msg, setMsg] = useState("");
  const [consent, setConsent] = useState(false);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const n: Record<string, string> = {};
    if (name.trim().length < 2) n.name = "Enter your name.";
    if (!isEmail(mail)) n.mail = "Enter a valid email address.";
    if (tel.trim() && !isPhone(tel)) n.tel = "Enter a valid phone number.";
    if (!msg.trim()) n.msg = "Tell us how we can help.";
    if (!consent) n.consent = "Please tick the box so we can contact you.";
    setErrs(n); setFail("");
    if (Object.keys(n).length) return;
    setBusy(true);
    try {
      const profile = { full_name: name.trim(), email: mail.trim(), phone: tel.trim() };
      await chatStart({ ...profile, topic: topic || undefined, message: msg.trim(), consent });
      saveProfile(profile);
      await onStarted();
    } catch (err) {
      setFail(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PanelHead title="Start a chat" sub={online ? "Our team is online" : "We will reply as soon as we can"} online={online} onBack={onBack} onClose={onClose} />
      <form className="cw-body cw-form" onSubmit={submit} noValidate>
        <p className="cw-label">Topic</p>
        <div className="cw-topics cw-topics--sm" role="group" aria-label="Topic">
          {TOPICS.map((t) => (
            <button key={t} type="button" className={topic === t ? "is-on" : ""} aria-pressed={topic === t} onClick={() => setTopic(topic === t ? "" : t)}>{t}</button>
          ))}
        </div>
        <label className={`cw-field${errs.name ? " has-error" : ""}`}>
          <span>Your name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} placeholder="Full name" />
          {errs.name && <em role="alert">{errs.name}</em>}
        </label>
        <div className="cw-row">
          <label className={`cw-field${errs.mail ? " has-error" : ""}`}>
            <span>Email</span>
            <input type="email" inputMode="email" value={mail} onChange={(e) => setMail(e.target.value)} autoComplete="email" maxLength={200} placeholder="name@example.com" />
            {errs.mail && <em role="alert">{errs.mail}</em>}
          </label>
          <label className={`cw-field${errs.tel ? " has-error" : ""}`}>
            <span>Phone <small>(optional)</small></span>
            <input type="tel" inputMode="tel" value={tel} onChange={(e) => setTel(e.target.value)} autoComplete="tel" maxLength={24} placeholder="+234 …" />
            {errs.tel && <em role="alert">{errs.tel}</em>}
          </label>
        </div>
        <label className={`cw-field${errs.msg ? " has-error" : ""}`}>
          <span>Your message</span>
          <textarea rows={3} value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={MAX_LEN} placeholder="Tell us what you are planning…" />
          {errs.msg && <em role="alert">{errs.msg}</em>}
        </label>
        <label className="cw-check">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>I agree that Wetravels Nusuk Services may contact me about this enquiry. See the <a href="/privacy" target="_blank" rel="noopener">Privacy Policy</a>.</span>
        </label>
        {errs.consent && <em className="cw-err" role="alert">{errs.consent}</em>}
        {fail && <em className="cw-err" role="alert">{fail}</em>}
        <button type="submit" className="cw-primary" disabled={busy}>
          {busy ? <span>Starting…</span> : <><IconSend size={19} /><span>Start chat</span></>}
        </button>
      </form>
    </>
  );
}

function Thread({ state, refresh, online, onClose, onNew }: {
  state: ChatState; refresh: () => Promise<void>; online: boolean | null; onClose: () => void; onNew: () => void;
}) {
  const conv = state.conversation!;
  const closed = conv.status === "closed";
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<Pending[]>([]);
  const [menu, setMenu] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [error, setError] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const lastTyping = useRef(0);
  const count = state.messages.length + pending.length;

  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [count, conv.staff_typing]);
  useEffect(() => { if (!closed) box.current?.focus({ preventScroll: true }); }, [closed]);

  const resize = () => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  };

  const deliver = async (p: Pending) => {
    try {
      await chatSend(p.body);
      setPending((list) => list.filter((x) => x.id !== p.id));
      await refresh();
    } catch (e) {
      setPending((list) => list.map((x) => (x.id === p.id ? { ...x, failed: true } : x)));
      setError(e instanceof Error ? e.message : "Message not sent.");
    }
  };
  const send = () => {
    const body = draft.trim();
    if (!body || closed) return;
    setError("");
    const p = { id: `tmp-${Date.now()}`, body };
    setPending((l) => [...l, p]);
    setDraft("");
    requestAnimationFrame(resize);
    void deliver(p);
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); }
  };
  const onType = (v: string) => {
    setDraft(v);
    resize();
    if (v && Date.now() - lastTyping.current > 3000) { lastTyping.current = Date.now(); void chatTyping().catch(() => undefined); }
  };

  const end = async () => {
    setConfirmEnd(false); setMenu(false);
    try { await chatEnd(); await refresh(); } catch (e) { setError(e instanceof Error ? e.message : "Could not end the chat."); }
  };

  const who = conv.assigned_name || "";
  const title = who ? who : "Wetravels team";
  const sub = closed ? "This chat has ended" : who ? (conv.assigned_title || "Wetravels Nusuk Services") : online ? "A team member will join shortly" : "We will reply as soon as we can";

  let lastDay = "";
  return (
    <>
      <PanelHead
        title={title} sub={sub} online={!closed && online} avatar={who ? initials(who) : undefined} onClose={onClose}
        extra={!closed && (
          <div className="cw-menu-wrap">
            <button type="button" className="cw-icon" aria-label="Chat options" aria-expanded={menu} onClick={() => setMenu((m) => !m)}><IconMore size={22} /></button>
            {menu && (
              <div className="cw-menu" role="menu">
                <button type="button" role="menuitem" onClick={() => { setMenu(false); setConfirmEnd(true); }}>End this chat</button>
              </div>
            )}
          </div>
        )}
      />
      <div className="cw-log" ref={log} role="log" aria-live="polite" aria-label="Chat messages">
        {state.messages.map((m, i) => {
          const showDay = dayKey(m.created_at) !== lastDay;
          lastDay = dayKey(m.created_at);
          const prev = state.messages[i - 1];
          const grouped = !!prev && prev.sender === m.sender && prev.staff_name === m.staff_name && !showDay &&
            new Date(m.created_at).getTime() - new Date(prev.created_at).getTime() < 180000;
          return (
            <div key={m.id}>
              {showDay && <div className="cw-day"><span>{dayLabel(m.created_at)}</span></div>}
              <Bubble m={m} grouped={grouped} />
            </div>
          );
        })}
        {pending.map((p) => (
          <div key={p.id} className="cw-msg cw-msg--guest">
            <div className={`cw-bubble${p.failed ? " is-failed" : " is-sending"}`}>{linkify(p.body)}</div>
            <div className="cw-meta">
              {p.failed
                ? <><span>Not sent</span> · <button type="button" onClick={() => { setPending((l) => l.map((x) => (x.id === p.id ? { ...x, failed: false } : x))); void deliver(p); }}>Retry</button> · <button type="button" onClick={() => setPending((l) => l.filter((x) => x.id !== p.id))}>Delete</button></>
                : <span>Sending…</span>}
            </div>
          </div>
        ))}
        {conv.staff_typing && !closed && (
          <div className="cw-msg cw-msg--staff"><div className="cw-bubble cw-typing" aria-label={`${who || "Our team"} is typing`}><i /><i /><i /></div></div>
        )}
        {!closed && !conv.assigned_name && state.messages.some((m) => m.sender === "guest") && !state.messages.some((m) => m.sender === "staff") && (
          <p className="cw-wait">{online ? "A team member will reply here shortly." : "Our team is away right now. We will reply here, and by email or phone if you leave this page."}</p>
        )}
      </div>

      {closed ? (
        <Rating key={conv.id} rated={conv.rating != null} onNew={onNew} onDone={refresh} />
      ) : (
        <div className="cw-composer">
          {error && <p className="cw-err" role="alert">{error}</p>}
          {confirmEnd && (
            <div className="cw-confirm" role="alertdialog" aria-label="End chat?">
              <span>End this chat?</span>
              <button type="button" onClick={() => setConfirmEnd(false)}>Keep chatting</button>
              <button type="button" className="is-danger" onClick={end}>End chat</button>
            </div>
          )}
          <div className="cw-input">
            <textarea
              ref={box} rows={1} value={draft} maxLength={MAX_LEN} placeholder="Type your message…" aria-label="Your message"
              onChange={(e) => onType(e.target.value)} onKeyDown={onKey}
            />
            <button type="button" className="cw-send" onClick={send} disabled={!draft.trim()} aria-label="Send message"><IconSend size={20} /></button>
          </div>
          {draft.length > MAX_LEN - 200 && <small className="cw-count">{draft.length}/{MAX_LEN}</small>}
        </div>
      )}
    </>
  );
}

function Bubble({ m, grouped }: { m: ChatMsg; grouped: boolean }) {
  if (m.sender === "system") return <div className="cw-system"><span>{m.body}</span></div>;
  const mine = m.sender === "guest";
  return (
    <div className={`cw-msg cw-msg--${mine ? "guest" : "staff"}${grouped ? " is-grouped" : ""}`}>
      {!mine && !grouped && <span className="cw-from">{m.staff_name || "Wetravels team"}</span>}
      <div className="cw-bubble">{linkify(m.body)}</div>
      <div className="cw-meta"><span>{clock(m.created_at)}</span></div>
    </div>
  );
}

function Rating({ rated, onNew, onDone }: { rated: boolean; onNew: () => void; onDone: () => Promise<void> }) {
  const [stars, setStars] = useState(0);
  const [hover, setHover] = useState(0);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [thanks, setThanks] = useState(false);
  const done = rated || thanks;
  const submit = async () => {
    if (!stars) return;
    setBusy(true);
    try { await chatEnd(stars, note); setThanks(true); await onDone(); } catch { /* keep the form so they can retry */ } finally { setBusy(false); }
  };
  return (
    <div className="cw-rating">
      {done ? (
        <p className="cw-thanks"><strong>Thank you for your feedback.</strong><br />We hope to welcome you on a sacred journey soon.</p>
      ) : (
        <>
          <p><strong>How was your chat?</strong></p>
          <div className="cw-stars" role="radiogroup" aria-label="Rating" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n} star${n > 1 ? "s" : ""}`}
                className={(hover || stars) >= n ? "is-on" : ""} onMouseEnter={() => setHover(n)} onClick={() => setStars(n)}>
                <IconStar filled={(hover || stars) >= n} />
              </button>
            ))}
          </div>
          {stars > 0 && (
            <>
              <textarea rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Anything you would like to add? (optional)" aria-label="Feedback" />
              <button type="button" className="cw-secondary" onClick={submit} disabled={busy}>{busy ? "Sending…" : "Send feedback"}</button>
            </>
          )}
        </>
      )}
      <button type="button" className="cw-primary" onClick={onNew}><IconChat size={19} /><span>Start a new chat</span></button>
    </div>
  );
}
