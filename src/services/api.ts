import { friendlyError, supabase } from "../lib/supabase";
import type { BookingResult, DbFaq, DbPackage } from "../types/db";
import { peek, put } from "../lib/cache";

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(friendlyError(error));
  return data as T;
}

/** One request per key at a time; every successful result is remembered for instant repeat views. */
const inflight = new Map<string, Promise<unknown>>();
function swr<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const running = inflight.get(key) as Promise<T> | undefined;
  if (running) return running;
  const p = fetcher()
    .then((v) => {
      put(key, v);
      return v;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

type PackageQuery = { category?: string; season?: string; pilgrims?: number };
const pkKey = (p: PackageQuery) => `pk:${p.category ?? ""}:${p.season ?? ""}:${p.pilgrims ?? ""}`;

export const peekPackages = (p: PackageQuery = {}) => peek<DbPackage[]>(pkKey(p));
export const searchPackages = (p: PackageQuery = {}) =>
  swr(pkKey(p), () =>
    rpc<DbPackage[]>("search_packages", {
      p_category: p.category ?? null,
      p_season: p.season ?? null,
      p_pilgrims: p.pilgrims ?? null,
    })
  );

export const peekPackage = (slug: string) => peek<DbPackage | null>(`pkg:${slug}`);
export const getPackage = (slug: string) => swr(`pkg:${slug}`, () => rpc<DbPackage | null>("get_package", { p_slug: slug }));

export const peekFaqs = () => peek<DbFaq[]>("faqs");
export const getFaqs = (): Promise<DbFaq[]> =>
  swr("faqs", async () => {
    const { data, error } = await supabase
      .from("faqs")
      .select("id,section,question,answer,sort_order")
      .eq("published", true)
      .order("sort_order");
    if (error) throw new Error(friendlyError(error));
    return data ?? [];
  });

export const peekSiteContent = <T = Record<string, unknown>>(key: string) => peek<T>(`sc:${key}`);
export const getSiteContent = <T = Record<string, unknown>>(key: string): Promise<T | null> =>
  swr(`sc:${key}`, async () => {
    const { data, error } = await supabase.from("site_content").select("value").eq("key", key).maybeSingle();
    if (error) throw new Error(friendlyError(error));
    return (data?.value as T) ?? null;
  });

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
