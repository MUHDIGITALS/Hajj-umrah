import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { peek, put } from "../lib/cache";

type Blocks = Record<string, unknown>;
const KEY = "sc:all-published";
let loading: Promise<Blocks> | null = null;

/** One request fetches every PUBLISHED block (nav, hero, footer…) instead of one request per block. */
export function prefetchSiteContent(): Promise<Blocks> {
  if (!loading) {
    loading = Promise.resolve(supabase.from("site_content").select("key,value").eq("status", "published"))
      .then(({ data }) => {
        const blocks: Blocks = {};
        (data ?? []).forEach((r: { key: string; value: unknown }) => {
          blocks[r.key] = r.value;
        });
        put(KEY, blocks);
        return blocks;
      })
      .catch(() => ({} as Blocks))
      .finally(() => {
        // allow a refresh on the next visit to the app
        setTimeout(() => (loading = null), 30_000);
      });
  }
  return loading;
}

const pick = <T,>(blocks: Blocks | undefined, key: string): T | null => {
  const v = blocks?.[key];
  return v && typeof v === "object" && Object.keys(v as object).length > 0 ? (v as T) : null;
};

/** Reads a PUBLISHED site_content block (edited in Admin → Homepage / Navigation). Returns null until loaded or when nothing is published, so callers keep their built-in defaults. */
export function useSiteContent<T = Record<string, unknown>>(key: string): T | null {
  const [value, setValue] = useState<T | null>(() => pick<T>(peek<Blocks>(KEY), key));
  useEffect(() => {
    let live = true;
    prefetchSiteContent().then((blocks) => {
      if (live) setValue(pick<T>(blocks, key));
    });
    return () => {
      live = false;
    };
  }, [key]);
  return value;
}

/** Only same-site paths or https links are accepted from CMS content. */
export const safeLink = (to: unknown, fallback: string) => (typeof to === "string" && /^(\/|https:\/\/)/.test(to) ? to : fallback);
