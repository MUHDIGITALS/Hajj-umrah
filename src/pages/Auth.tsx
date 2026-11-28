import { useState, type FormEvent } from "react";
import { useSeo } from "../hooks/useSeo";
import { Link } from "../router";
import { TextField } from "../components/ui/Fields";
import Notice from "../components/ui/Notice";
import { isEmail } from "../services/validation";

type Errors = Partial<Record<"fullName" | "email" | "password" | "confirm", string>>;

/**
 * Front-end foundation only. There is no authentication backend, so these
 * forms validate input and then explain that accounts are not live yet.
 * Nothing is stored, and no password is ever kept in client code.
 */
export default function Auth({ mode }: { mode: "login" | "register" }) {
  const isLogin = mode === "login";
  useSeo(isLogin ? "Log in" : "Create account", "Access My Sacred Journey, the Wetravels pilgrim portal.", { noindex: true });
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "");
    const next: Errors = {};
    if (!isLogin && v("fullName").trim().length < 2) next.fullName = "Enter your full name.";
    if (!isEmail(v("email"))) next.email = "Enter a valid email address.";
    if (v("password").length < (isLogin ? 1 : 10)) {
      next.password = isLogin ? "Enter your password." : "Use at least 10 characters.";
    }
    if (!isLogin && v("confirm") !== v("password")) next.confirm = "Passwords do not match.";
    setErrors(next);
    setDone(Object.keys(next).length === 0);
  };

  return (
    <section className="section auth">
      <div className="container auth-card">
        <h1>{isLogin ? "Log in to My Sacred Journey" : "Create your account"}</h1>
        {done ? (
          <Notice tone="demo">
            Accounts are not available yet. Secure sign-in needs a backend that has not been connected, so nothing was
            sent or saved. Please <Link to="/contact" className="text-link">contact our team</Link> to register your interest.
          </Notice>
        ) : (
          <form onSubmit={onSubmit} noValidate>
            {!isLogin && <TextField label="Full name" name="fullName" autoComplete="name" error={errors.fullName} />}
            <TextField label="Email" name="email" type="email" autoComplete="email" error={errors.email} />
            <TextField
              label="Password"
              name="password"
              type="password"
              autoComplete={isLogin ? "current-password" : "new-password"}
              error={errors.password}
            />
            {!isLogin && <TextField label="Confirm password" name="confirm" type="password" autoComplete="new-password" error={errors.confirm} />}
            <button type="submit" className="btn btn--primary btn--block"><span>{isLogin ? "Log in" : "Create account"}</span></button>
          </form>
        )}
        <p className="small-note">
          {isLogin ? (
            <>New here? <Link to="/register" className="text-link">Create an account</Link></>
          ) : (
            <>Already registered? <Link to="/login" className="text-link">Log in</Link></>
          )}
        </p>
      </div>
    </section>
  );
}
