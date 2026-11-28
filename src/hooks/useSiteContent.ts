import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

/** Reads a PUBLISHED site_content block (edited in Admin → Homepage / Navigation). Returns null until loaded or when nothing is published, so callers keep their built-in defaults. */
export function useSiteContent<T = Record<string, unknown>>(key: string): T | null {
  const [value, setValue] = useState<T | null>(null);
  useEffect(() => {
    let live = true;
    supabase.from("site_content").select("value").eq("key", key).eq("status", "published").maybeSingle()
      .then(({ data }) => { if (live && data?.value && Object.keys(data.value).length > 0) setValue(data.value as T); });
    return () => { live = false; };
  }, [key]);
  return value;
}

/** Only same-site paths or https links are accepted from CMS content. */
export const safeLink = (to: unknown, fallback: string) => (typeof to === "string" && /^(\/|https:\/\/)/.test(to) ? to : fallback);
