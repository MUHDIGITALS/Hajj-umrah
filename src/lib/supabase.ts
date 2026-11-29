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
  reason_required: "Please give a reason (at least a few words).",
  invalid_amount: "Enter an amount greater than zero.",
  reference_required: "Enter the payment or transfer reference.",
  not_found: "That record no longer exists.",
  invalid_status: "That status is not allowed.",
  invalid_transition: "That change is not allowed from the current status.",
  second_person_required: "A different authorised person must approve this.",
  refund_exceeds_paid: "The refund is more than the verified payments on this booking.",
  approval_required: "This page needs approval from an administrator before it can be published.",
  article_must_be_reviewed_first: "Move the article to In review before publishing or scheduling it.",
  schedule_date_required: "Choose a publication date and time.",
  invalid_passport: "Enter a valid passport number (letters and digits only).",
  cannot_change_self: "You cannot change your own role or deactivate yourself.",
  last_super_admin: "There must always be at least one active super administrator.",
  user_not_found: "No account with that email. Create the login in Supabase Auth first.",
  asset_approved_needs_consent: "Confirm consent before approving this media.",
  gallery_approved_needs_consent: "Confirm consent before approving this media.",
  testimonials_approved_needs_consent: "Confirm the customer's consent before approving.",
  testimonials_image_needs_consent: "A photo can only be attached where consent is confirmed.",
  duplicate_key: "That value is already in use.",
  chat_disabled: "Live chat is switched off right now. Please use the enquiry form or WhatsApp.",
  chat_closed: "This chat has ended. Start a new chat to continue.",
  message_required: "Type a message first.",
  invalid_rating: "Choose a rating from 1 to 5.",
  violates_foreign_key: "This record is linked to other records and cannot be removed.",
};
export function friendlyError(e: unknown): string {
  const msg = String((e as { message?: string })?.message ?? e ?? "");
  for (const k of Object.keys(MESSAGES)) if (msg.includes(k)) return MESSAGES[k];
  if (/duplicate key/i.test(msg)) return MESSAGES.duplicate_key;
  if (/foreign key/i.test(msg)) return MESSAGES.violates_foreign_key;
  if (/row-level security|permission denied/i.test(msg)) return MESSAGES.forbidden;
  return "Something went wrong. Please try again.";
}
