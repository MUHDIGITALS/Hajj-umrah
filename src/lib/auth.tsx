import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

export interface Staff { id: string; full_name: string; role: string; active: boolean }
interface AuthValue {
  loading: boolean;
  session: Session | null;
  staff: Staff | null;
  can: (perm: string) => boolean;
  canAny: (...perms: string[]) => boolean;
  signOut: () => Promise<void>;
}
const Ctx = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [staff, setStaff] = useState<Staff | null>(null);
  const [perms, setPerms] = useState<string[]>([]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let live = true;
    if (!session) {
      setStaff(null);
      setPerms([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    (async () => {
      const { data: s } = await supabase.from("staff_profiles").select("id,full_name,role,active").eq("id", session.user.id).maybeSingle();
      let p: string[] = [];
      if (s?.active) {
        const { data } = await supabase.from("role_permissions").select("permission").eq("role", s.role);
        p = (data ?? []).map((r) => r.permission as string);
      }
      if (s?.active && !sessionStorage.getItem("wt_signin_logged")) {
        sessionStorage.setItem("wt_signin_logged", "1");
        void supabase.rpc("log_staff_event", { p_action: "sign_in" });
      }
      if (live) {
        setStaff(s?.active ? (s as Staff) : null);
        setPerms(p);
        setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, [session]);

  const value: AuthValue = {
    loading,
    session,
    staff,
    can: (perm) => perms.includes(perm),
    canAny: (...ps) => ps.length === 0 || ps.some((x) => perms.includes(x)),
    signOut: async () => {
      sessionStorage.removeItem("wt_signin_logged");
      await supabase.auth.signOut();
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("AuthProvider missing");
  return v;
};
