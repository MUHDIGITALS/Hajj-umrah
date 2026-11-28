import { createClient } from "@supabase/supabase-js";

// Publishable key: safe in the browser. Access is enforced by RLS and
// SECURITY DEFINER functions in the database, never by hiding this key.
const url = import.meta.env.VITE_SUPABASE_URL || "https://hhxuomzbzisrfjlrxfqw.supabase.co";
const key = import.meta.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_3FfY2ZrlhzPLxmhErbIN7A_mxma0KQm";

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true },
});

export const mediaUrl = (path?: string | null) =>
  !path ? null : /^(https?:)?\//.test(path) ? path : supabase.storage.from("site-media").getPublicUrl(path).data.publicUrl;

/** Maps database error messages (raised exceptions) to friendly text. */
const MESSAGES: Record<string, string> = {
  invalid_name: "Enter your full name.",
  invalid_email: "Enter a valid email address.",
  invalid_phone: "Enter a valid phone number.",
  consent_required: "Please tick the consent box to continue.",
  invalid_pilgrims: "Check the number of travellers.",
  children_ages_required: "Enter the age of each child.",
  package_unavailable: "This package is no longer available.",
  not_bookable_online: "This service is by enquiry only.",
  departure_required: "Please choose an available departure date.",
  not_enough_seats: "Not enough seats are left on that departure.",
  invalid_kind: "Something went wrong. Please try again.",
  invalid_contact_method: "Choose how we should contact you.",
  rate_limited: "Too many attempts. Please try again later.",
  forbidden: "You do not have permission to do that.",
  terminal_status: "This booking is already closed.",
  reason_required: "Please give a reason for cancelling.",
};
export function friendlyError(e: unknown): string {
  const msg = String((e as { message?: string })?.message ?? e ?? "");
  for (const k of Object.keys(MESSAGES)) if (msg.includes(k)) return MESSAGES[k];
  return "Something went wrong. Please try again.";
}
