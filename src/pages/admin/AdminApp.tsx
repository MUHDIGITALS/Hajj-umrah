import { useEffect, useRef, useState, type FormEvent } from "react";
import { AuthProvider, useAuth } from "../../lib/auth";
import { supabase } from "../../lib/supabase";
import { Link, useLocation, useNavigate } from "../../router";
import { useSeo } from "../../hooks/useSeo";
import { Logo } from "../../components/Icons";
import { AI, FeedbackProvider, Notice, rpc, useDebounced, type IconName } from "./kit";
import "../../styles/admin.css";
import Dashboard from "./Dashboard";
import Bookings from "./Bookings";
import Pilgrims from "./Pilgrims";
import PackagesAdmin from "./PackagesAdmin";
import Enquiries from "./Enquiries";
import LiveChat from "./LiveChat";
import Visas from "./Visas";
import Documents from "./Documents";
import Departures from "./Departures";
import { Payments, Refunds } from "./Finance";
import Reports from "./Reports";
import FollowUps from "./FollowUps";
import Notifications from "./Notifications";
import { Homepage, WebsitePages, NavFooter } from "./Cms";
import { Journal, Gallery, Testimonials, Faqs } from "./Content";
import Staff, { MyProfile } from "./Staff";
import ActivityLog from "./ActivityLog";
import Settings from "./Settings";

export default function AdminApp() {
  useSeo("Admin", "Staff area.", { noindex: true });
  return (
    <AuthProvider>
      <div className="ad-root"><FeedbackProvider><Gate /></FeedbackProvider></div>
    </AuthProvider>
  );
}

function Gate() {
  const { loading, session, staff } = useAuth();
  if (loading) return <div className="ad-loading" role="status"><span className="ad-spinner" /> Loading…</div>;
  if (!session) return <Login />;
  if (!staff) return <NoAccess />;
  return <Shell />;
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr("");
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) setErr("Email or password is incorrect.");
    setBusy(false);
  };
  return (
    <div className="ad-login">
      <form onSubmit={submit}>
        <div className="ad-login-logo"><Logo height={56} /></div>
        <h1>Staff sign in</h1>
        <label className="ad-field"><span>Email</span><input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label className="ad-field"><span>Password</span><input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {err && <Notice tone="bad">{err}</Notice>}
        <button className="ad-btn ad-btn--primary" disabled={busy}><span>{busy ? "Signing in…" : "Sign in"}</span></button>
      </form>
    </div>
  );
}

function NoAccess() {
  const { signOut } = useAuth();
  return (
    <div className="ad-login">
      <div style={{ background: "#fff", padding: 34, borderRadius: 20, maxWidth: 440, display: "grid", gap: 14 }}>
        <h1 style={{ fontFamily: "var(--serif)" }}>No staff access</h1>
        <p>This account is not set up as active staff. Ask a super administrator to add you.</p>
        <button className="ad-btn ad-btn--secondary" onClick={signOut}><span>Sign out</span></button>
      </div>
    </div>
  );
}

interface NavItem { to: string; label: string; icon: IconName; perms: string[] }
const NAV: { title: string; items: NavItem[] }[] = [
  { title: "Overview", items: [{ to: "/admin", label: "Dashboard", icon: "dashboard", perms: [] }] },
  { title: "Travel operations", items: [
    { to: "/admin/bookings", label: "Bookings", icon: "calendar", perms: ["bookings.view"] },
    { to: "/admin/pilgrims", label: "Pilgrims", icon: "users", perms: ["pilgrims.view", "bookings.view"] },
    { to: "/admin/packages", label: "Hajj & Umrah Packages", icon: "package", perms: ["packages.view"] },
    { to: "/admin/hajj", label: "Hajj Enquiries", icon: "kaaba", perms: ["enquiries.manage"] },
    { to: "/admin/visas", label: "Visa Applications", icon: "visa", perms: ["visas.view"] },
    { to: "/admin/documents", label: "Travel Documents", icon: "folder", perms: ["documents.view"] },
    { to: "/admin/departures", label: "Accommodation & Departures", icon: "plane", perms: ["packages.view"] },
  ] },
  { title: "Finance", items: [
    { to: "/admin/payments", label: "Payments", icon: "card", perms: ["payments.view"] },
    { to: "/admin/refunds", label: "Refunds", icon: "undo", perms: ["refunds.view"] },
    { to: "/admin/finance-reports", label: "Financial Reports", icon: "receipt", perms: ["payments.view"] },
  ] },
  { title: "Customer relations", items: [
    { to: "/admin/chat", label: "Live Chat", icon: "message", perms: ["chat.manage"] },
    { to: "/admin/enquiries", label: "Customer Enquiries", icon: "mail", perms: ["enquiries.manage"] },
    { to: "/admin/followups", label: "Follow-ups", icon: "clock", perms: ["followups.manage"] },
    { to: "/admin/notifications", label: "Notifications", icon: "bell", perms: ["notifications.view"] },
  ] },
  { title: "Website management", items: [
    { to: "/admin/homepage", label: "Homepage Editor", icon: "home", perms: ["content.manage"] },
    { to: "/admin/pages", label: "Website Pages", icon: "file", perms: ["content.manage"] },
    { to: "/admin/journal", label: "Travel Journal", icon: "pen", perms: ["content.manage"] },
    { to: "/admin/gallery", label: "Gallery & Media", icon: "image", perms: ["content.manage"] },
    { to: "/admin/testimonials", label: "Testimonials", icon: "star", perms: ["content.manage"] },
    { to: "/admin/faqs", label: "FAQs", icon: "help", perms: ["content.manage"] },
    { to: "/admin/navigation", label: "Navigation & Footer", icon: "link", perms: ["content.manage"] },
  ] },
  { title: "Business management", items: [
    { to: "/admin/reports", label: "Reports & Analytics", icon: "chart", perms: ["reports.view"] },
    { to: "/admin/staff", label: "Staff & Roles", icon: "shield", perms: ["staff.manage"] },
    { to: "/admin/activity", label: "Activity Log", icon: "history", perms: ["audit.view"] },
    { to: "/admin/settings", label: "Settings", icon: "cog", perms: ["settings.view"] },
  ] },
];
const FLAT = NAV.flatMap((g) => g.items);
const ROUTES: Record<string, { perms: string[]; el: () => JSX.Element }> = {
  "": { perms: [], el: () => <Dashboard /> },
  bookings: { perms: ["bookings.view"], el: () => <Bookings /> },
  pilgrims: { perms: ["pilgrims.view", "bookings.view"], el: () => <Pilgrims /> },
  packages: { perms: ["packages.view"], el: () => <PackagesAdmin /> },
  hajj: { perms: ["enquiries.manage"], el: () => <Enquiries hajj /> },
  visas: { perms: ["visas.view"], el: () => <Visas /> },
  documents: { perms: ["documents.view"], el: () => <Documents /> },
  departures: { perms: ["packages.view"], el: () => <Departures /> },
  payments: { perms: ["payments.view"], el: () => <Payments /> },
  refunds: { perms: ["refunds.view"], el: () => <Refunds /> },
  "finance-reports": { perms: ["payments.view"], el: () => <Reports finance /> },
  chat: { perms: ["chat.manage"], el: () => <LiveChat /> },
  enquiries: { perms: ["enquiries.manage"], el: () => <Enquiries /> },
  followups: { perms: ["followups.manage"], el: () => <FollowUps /> },
  notifications: { perms: ["notifications.view"], el: () => <Notifications /> },
  homepage: { perms: ["content.manage"], el: () => <Homepage /> },
  pages: { perms: ["content.manage"], el: () => <WebsitePages /> },
  journal: { perms: ["content.manage"], el: () => <Journal /> },
  gallery: { perms: ["content.manage"], el: () => <Gallery /> },
  testimonials: { perms: ["content.manage"], el: () => <Testimonials /> },
  faqs: { perms: ["content.manage"], el: () => <Faqs /> },
  navigation: { perms: ["content.manage"], el: () => <NavFooter /> },
  reports: { perms: ["reports.view"], el: () => <Reports /> },
  staff: { perms: ["staff.manage"], el: () => <Staff /> },
  activity: { perms: ["audit.view"], el: () => <ActivityLog /> },
  settings: { perms: ["settings.view"], el: () => <Settings /> },
  profile: { perms: [], el: () => <MyProfile /> },
};
const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]?.toUpperCase()).join("");

function Shell() {
  const { staff, canAny, signOut, session } = useAuth();
  const { path } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [menu, setMenu] = useState<"" | "me" | "quick">("");
  const [unread, setUnread] = useState(0);
  const [chatUnread, setChatUnread] = useState(0);
  const section = path.split("/")[2] ?? "";
  const route = ROUTES[section];
  const allowed = !!route && canAny(...route.perms);
  const current = FLAT.find((n) => (n.to === "/admin" ? path === "/admin" : path === n.to || path.startsWith(n.to + "/")));
  const crumb = section === "profile" ? "My profile" : current?.label ?? "Not found";

  useEffect(() => { setOpen(false); setMenu(""); }, [path]);
  useEffect(() => {
    if (!canAny("notifications.view")) return;
    let live = true;
    const load = async () => {
      const { count } = await supabase.from("notifications").select("id", { count: "exact", head: true }).not("read_by", "cs", `{${session!.user.id}}`);
      if (live) setUnread(count ?? 0);
    };
    load();
    const t = window.setInterval(load, 60000);
    return () => { live = false; window.clearInterval(t); };
  }, [path, canAny, session]);
  useEffect(() => {
    if (!canAny("chat.manage")) return;
    let live = true;
    const load = async () => {
      if (document.hidden) return;
      const { data } = await supabase.rpc("chat_staff_unread");
      if (live) setChatUnread(Number(data ?? 0));
    };
    void load();
    const t = window.setInterval(load, 10000);
    return () => { live = false; window.clearInterval(t); };
  }, [canAny]);
  // release scheduled journal posts that have come due
  useEffect(() => { if (canAny("content.manage")) void supabase.rpc("publish_due_articles"); }, [canAny]);

  const quick: { to: string; label: string; perms: string[] }[] = [
    { to: "/admin/bookings?id=new", label: "Create booking", perms: ["bookings.manage"] },
    { to: "/admin/pilgrims?new=1", label: "Register pilgrim", perms: ["pilgrims.manage", "bookings.manage"] },
    { to: "/admin/packages?id=new", label: "Add package", perms: ["packages.manage"] },
    { to: "/admin/payments?record=1", label: "Record payment", perms: ["payments.record"] },
    { to: "/admin/visas?new=1", label: "Add visa application", perms: ["visas.manage"] },
    { to: "/admin/journal?new=1", label: "Write article", perms: ["content.manage"] },
    { to: "/admin/gallery?new=1", label: "Upload media", perms: ["content.manage"] },
  ];

  return (
    <div className="ad-shell">
      <aside className={`ad-side${open ? " is-open" : ""}`} aria-label="Administration">
        <div className="ad-side-logo"><Link to="/admin"><Logo height={64} variant="dark" /></Link></div>
        <nav className="ad-nav">
          {NAV.map((g) => {
            const items = g.items.filter((n) => canAny(...n.perms));
            if (items.length === 0) return null;
            const single = g.items.length === 1;
            const shut = !!collapsed[g.title];
            return (
              <div className="ad-nav-group" key={g.title}>
                {!single && (
                  <button className="ad-nav-title" aria-expanded={!shut} onClick={() => setCollapsed({ ...collapsed, [g.title]: !shut })}>{g.title}<AI name="down" size={14} /></button>
                )}
                {!shut && items.map((n) => {
                  const active = n.to === "/admin" ? path === "/admin" : path === n.to || path.startsWith(n.to + "/");
                  return (
                    <Link key={n.to} to={n.to} className={`ad-nav-link${active ? " is-active" : ""}`} aria-current={active ? "page" : undefined}>
                      <AI name={n.icon} />{n.label}
                      {n.to === "/admin/chat" && chatUnread > 0 && <span className="ad-dot">{chatUnread > 99 ? "99+" : chatUnread}</span>}
                      {n.to === "/admin/notifications" && unread > 0 && <span className="ad-dot">{unread > 99 ? "99+" : unread}</span>}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>
        <div className="ad-side-foot">
          <svg className="sky" viewBox="0 0 150 60" aria-hidden="true"><path fill="#c99a36" d="M0 60V44h12V30l3-6 3 6v14h8V36h6V22l4-8 4 8v14h6v8h10V30c0-8 6-12 12-12s12 4 12 12v14h8V34l3-8 3 8v26z" /></svg>
          <strong>Wetravels Nusuk Services</strong><small>Admin Panel</small>
        </div>
      </aside>
      {open && <div className="ad-scrim" onClick={() => setOpen(false)} />}

      <div className="ad-col">
        <header className="ad-top">
          <button className="ad-burger" aria-label="Open navigation" onClick={() => setOpen(true)}><AI name="menu" size={24} /></button>
          <nav className="ad-crumbs" aria-label="Breadcrumb"><Link to="/admin">Administration</Link><span aria-hidden="true">/</span><b>{crumb}</b></nav>
          <GlobalSearch />
          <div className="ad-top-right">
            {quick.some((q) => canAny(...q.perms)) && (
              <div className="ad-me">
                <button className="ad-iconbtn" aria-label="Quick actions" aria-expanded={menu === "quick"} onClick={() => setMenu(menu === "quick" ? "" : "quick")}><AI name="bolt" /></button>
                {menu === "quick" && <div className="ad-menu" role="menu">{quick.filter((q) => canAny(...q.perms)).map((q) => <Link key={q.to} to={q.to}><AI name="plus" size={16} />{q.label}</Link>)}</div>}
              </div>
            )}
            {canAny("notifications.view") && (
              <Link to="/admin/notifications" className="ad-iconbtn" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}><AI name="bell" />{unread > 0 && <span className="ad-dot">{unread > 99 ? "99+" : unread}</span>}</Link>
            )}
            <div className="ad-me">
              <button className="ad-me-btn" aria-expanded={menu === "me"} onClick={() => setMenu(menu === "me" ? "" : "me")}>
                <span className="ad-avatar">{initials(staff!.full_name)}</span>
                <span className="ad-me-name"><b>{staff!.full_name}</b><small>{staff!.role.replace(/_/g, " ")}</small></span><AI name="down" size={16} />
              </button>
              {menu === "me" && (
                <div className="ad-menu" role="menu">
                  <Link to="/admin/profile"><AI name="users" size={16} />My profile</Link>
                  <a href="/" target="_blank" rel="noopener noreferrer"><AI name="external" size={16} />View public website</a>
                  <hr />
                  <button onClick={signOut}><AI name="logout" size={16} />Sign out</button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="ad-main" id="admin-main">
          {!route ? <NotFound go={() => navigate("/admin")} /> : !allowed ? <Notice tone="warn">You do not have access to this section. Ask a super administrator if you need it.</Notice> : route.el()}
        </main>
      </div>
    </div>
  );
}

function NotFound({ go }: { go: () => void }) {
  return <div className="ad-empty"><h3>Page not found</h3><p>That administration page does not exist.</p><button className="ad-btn ad-btn--primary" onClick={go}><span>Back to dashboard</span></button></div>;
}

interface Hit { id: string; title: string; sub: string }
function GlobalSearch() {
  const [q, setQ] = useState("");
  const dq = useDebounced(q, 300);
  const [res, setRes] = useState<{ bookings?: Hit[]; pilgrims?: Hit[]; enquiries?: Hit[] }>({});
  const [show, setShow] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (dq.trim().length < 2) { setRes({}); return; }
    rpc<typeof res>("admin_search", { p_q: dq.trim() }).then(setRes).catch(() => setRes({}));
  }, [dq]);
  useEffect(() => {
    const away = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setShow(false); };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, []);
  const groups: [string, Hit[] | undefined, (h: Hit) => string][] = [
    ["Bookings", res.bookings, (h) => `/admin/bookings?id=${h.id}`],
    ["Pilgrims", res.pilgrims, (h) => `/admin/pilgrims?search=${encodeURIComponent(h.title)}`],
    ["Enquiries", res.enquiries, (h) => `/admin/enquiries?id=${h.id}`],
  ];
  const any = groups.some(([, l]) => l && l.length);
  return (
    <div className="ad-gsearch" ref={box} role="search">
      <label><AI name="search" size={18} /><span className="sr-only">Search bookings, pilgrims or enquiries</span>
        <input value={q} onChange={(e) => { setQ(e.target.value); setShow(true); }} onFocus={() => setShow(true)} placeholder="Search bookings, pilgrims, or enquiries…" /></label>
      {show && q.trim().length >= 2 && (
        <div className="ad-gresults">
          {!any && <p style={{ margin: 10, color: "var(--muted)" }}>No matches.</p>}
          {groups.map(([t, list, to]) => list && list.length > 0 && (
            <div key={t}><h4>{t}</h4>{list.map((h) => <Link key={h.id} to={to(h)} onClick={() => { setShow(false); setQ(""); }}><span>{h.title}</span><small>{t === "Pilgrims" ? "" : h.sub.replace(/_/g, " ")}</small></Link>)}</div>
          ))}
        </div>
      )}
    </div>
  );
}
