import { useState, type FormEvent } from "react";
import { AuthProvider, useAuth } from "../../lib/auth";
import { friendlyError, supabase } from "../../lib/supabase";
import { Link, useLocation } from "../../router";
import { useSeo } from "../../hooks/useSeo";
import { Logo } from "../../components/Icons";
import Dashboard from "./Dashboard";
import Bookings from "./Bookings";
import Enquiries from "./Enquiries";
import PackagesAdmin from "./PackagesAdmin";
import Staff from "./Staff";

export default function AdminApp() {
  useSeo("Admin", "Staff area.", { noindex: true });
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}

function Gate() {
  const { loading, session, staff } = useAuth();
  if (loading) return <div className="route-loading" role="status">Loading…</div>;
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
    setBusy(true);
    setErr("");
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) setErr("Email or password is incorrect.");
    setBusy(false);
  };
  return (
    <section className="section">
      <div className="container">
        <form className="auth-card" onSubmit={submit}>
          <Logo height={48} />
          <h1>Staff sign in</h1>
          <label className="field-group"><span>Email</span><input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          <label className="field-group"><span>Password</span><input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
          {err && <p className="field-error" role="alert">{err}</p>}
          <button className="btn btn--primary btn--block" disabled={busy}><span>{busy ? "Signing in…" : "Sign in"}</span></button>
        </form>
      </div>
    </section>
  );
}

function NoAccess() {
  const { signOut } = useAuth();
  return (
    <section className="section">
      <div className="container empty-state">
        <h1>No staff access</h1>
        <p>This account is not set up as active staff. Ask a super admin to add you.</p>
        <button className="btn btn--secondary" onClick={signOut}><span>Sign out</span></button>
      </div>
    </section>
  );
}

const NAV = [
  { to: "/admin", label: "Dashboard", perm: "" },
  { to: "/admin/bookings", label: "Bookings", perm: "bookings.view" },
  { to: "/admin/enquiries", label: "Enquiries", perm: "enquiries.manage" },
  { to: "/admin/packages", label: "Packages", perm: "packages.view" },
  { to: "/admin/staff", label: "Staff", perm: "staff.manage" },
];

function Shell() {
  const { staff, can, signOut } = useAuth();
  const { path } = useLocation();
  const items = NAV.filter((n) => !n.perm || can(n.perm));
  const section = path.split("/")[2] ?? "";
  const allowed = items.some((n) => (n.to === "/admin" ? section === "" : n.to === `/admin/${section}`));

  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <p className="admin-user"><strong>{staff!.full_name}</strong><small>{staff!.role.replace("_", " ")}</small></p>
        <nav aria-label="Admin">
          {items.map((n) => (
            <Link key={n.to} to={n.to} className={`admin-link${(n.to === "/admin" ? path === "/admin" : path.startsWith(n.to)) ? " active" : ""}`}>{n.label}</Link>
          ))}
        </nav>
        <button className="btn btn--secondary btn--sm" onClick={signOut}><span>Sign out</span></button>
      </aside>
      <main className="admin-main">
        {!allowed ? <p>You do not have access to this section.</p> : section === "" ? <Dashboard /> : section === "bookings" ? <Bookings /> : section === "enquiries" ? <Enquiries /> : section === "packages" ? <PackagesAdmin /> : <Staff />}
      </main>
    </div>
  );
}

export { friendlyError };
