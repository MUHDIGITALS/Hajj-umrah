import { friendlyError, supabase } from "../lib/supabase";
import type { BookingResult, DbFaq, DbPackage } from "../types/db";

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(friendlyError(error));
  return data as T;
}

export const searchPackages = (p: { category?: string; season?: string; pilgrims?: number } = {}) =>
  rpc<DbPackage[]>("search_packages", {
    p_category: p.category ?? null,
    p_season: p.season ?? null,
    p_pilgrims: p.pilgrims ?? null,
  });

export const getPackage = (slug: string) => rpc<DbPackage | null>("get_package", { p_slug: slug });

export async function getFaqs(): Promise<DbFaq[]> {
  const { data, error } = await supabase
    .from("faqs")
    .select("id,section,question,answer,sort_order")
    .eq("published", true)
    .order("sort_order");
  if (error) throw new Error(friendlyError(error));
  return data ?? [];
}

export async function getSiteContent<T = Record<string, unknown>>(key: string): Promise<T | null> {
  const { data, error } = await supabase.from("site_content").select("value").eq("key", key).maybeSingle();
  if (error) throw new Error(friendlyError(error));
  return (data?.value as T) ?? null;
}

export interface EnquiryInput {
  kind: "contact" | "hajj_interest" | "umrah" | "visa_assistance" | "support";
  full_name: string;
  email: string;
  phone?: string;
  pilgrims?: number;
  preferred_contact?: "phone" | "whatsapp" | "email";
  subject?: string;
  message?: string;
  details?: Record<string, string>;
  consent_contact: boolean;
}

export const submitEnquiry = (p: EnquiryInput) => rpc<{ id: string; ok: boolean }>("submit_enquiry", { p });

export interface BookingInput {
  package_slug: string;
  departure_id: string;
  lead_name: string;
  email: string;
  phone: string;
  adults: number;
  children: number;
  infants: number;
  children_ages: number[];
  room_preference?: string;
  special_assistance?: string;
  message?: string;
  travellers: { full_name: string; type: "adult" | "child" | "infant"; age?: number }[];
  consent_terms: boolean;
  idempotency_key: string;
}

export const createBooking = (p: BookingInput) => rpc<BookingResult>("create_booking", { p });

export const formatNaira = (n: number | null | undefined) =>
  n == null ? null : new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(n);

export const formatDate = (iso: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** Small hook-free loader state used by pages. */
export type Load<T> = { status: "loading" } | { status: "error"; message: string } | { status: "ok"; data: T };
