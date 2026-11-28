import { useState } from "react";
import { friendlyError, supabase } from "../../lib/supabase";
import { useLoad } from "../../hooks/useLoad";
import Async from "../../components/ui/Async";

const ROLES = ["super_admin", "administrator", "booking_manager", "customer_support", "finance", "content_manager"];
interface S { id: string; full_name: string; role: string; active: boolean }

export default function Staff() {
  const [state, retry] = useLoad(async () => {
    const { data, error } = await supabase.from("staff_profiles").select("id,full_name,role,active").order("full_name");
    if (error) throw error;
    return data as S[];
  }, []);
  const [n, setN] = useState({ email: "", name: "", role: "customer_support" });
  const [msg, setMsg] = useState("");

  const fail = (e: { message: string }) => setMsg(e.message.includes("user_not_found") ? "No account with that email. Create the user in Supabase Auth first." : friendlyError(e));

  return (
    <>
      <h1>Staff</h1>
      {msg && <p className="field-error" role="alert">{msg}</p>}
      <Async state={state} retry={retry}>
        {(rows) => (
          <div className="table-wrap"><table className="data-table">
            <thead><tr><th>Name</th><th>Role</th><th>Active</th></tr></thead>
            <tbody>{rows.map((s) => (
              <tr key={s.id}><td>{s.full_name}</td>
                <td><select value={s.role} onChange={async (e) => { const { error } = await supabase.rpc("update_staff", { p_id: s.id, p_role: e.target.value, p_active: s.active }); if (error) fail(error); else { setMsg(""); retry(); } }}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></td>
                <td><input type="checkbox" checked={s.active} aria-label={`${s.full_name} active`} onChange={async () => { const { error } = await supabase.rpc("update_staff", { p_id: s.id, p_role: s.role, p_active: !s.active }); if (error) fail(error); else { setMsg(""); retry(); } }} /></td></tr>))}</tbody>
          </table></div>
        )}
      </Async>
      <h2>Add staff</h2>
      <p className="small-note">Create the person's login in Supabase Auth first, then add them here with a role.</p>
      <div className="inline-form">
        <input type="email" placeholder="Email" value={n.email} onChange={(e) => setN({ ...n, email: e.target.value })} />
        <input placeholder="Full name" value={n.name} onChange={(e) => setN({ ...n, name: e.target.value })} />
        <select value={n.role} onChange={(e) => setN({ ...n, role: e.target.value })}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select>
        <button className="btn btn--primary btn--sm" disabled={!n.email || n.name.length < 2} onClick={async () => {
          const { error } = await supabase.rpc("add_staff", { p_email: n.email, p_name: n.name, p_role: n.role });
          if (error) fail(error); else { setMsg(""); setN({ email: "", name: "", role: "customer_support" }); retry(); }
        }}><span>Add</span></button>
      </div>
    </>
  );
}
