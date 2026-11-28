import { friendlyError } from "../../lib/supabase";

export const STATUS_LABEL = (s: string) => s.replace(/_/g, " ");
export const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

export function Badge({ status }: { status: string }) {
  return <span className={`badge badge--${status}`}>{STATUS_LABEL(status)}</span>;
}

/** Runs an action and reports errors inline. */
export async function attempt(fn: () => Promise<{ error: { message: string } | null }>, onErr: (m: string) => void) {
  const { error } = await fn();
  if (error) {
    onErr(friendlyError(error));
    return false;
  }
  onErr("");
  return true;
}

export const adminError = (e: unknown) => friendlyError(e);
