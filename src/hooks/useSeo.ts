import { useEffect } from "react";
import { site } from "../data/site";

const SUFFIX = site.name;

function setMeta(selector: string, attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

/** Sets the title, description, Open Graph tags and canonical URL for a page. */
export function useSeo(title: string, description: string, opts: { noindex?: boolean } = {}) {
  useEffect(() => {
    const full = title ? `${title} | ${SUFFIX}` : `${SUFFIX} | ${site.tagline}`;
    document.title = full;
    setMeta('meta[name="description"]', "name", "description", description);
    setMeta('meta[property="og:title"]', "property", "og:title", full);
    setMeta('meta[property="og:description"]', "property", "og:description", description);
    setMeta('meta[name="robots"]', "name", "robots", opts.noindex ? "noindex, nofollow" : "index, follow");

    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = site.url + (window.location.pathname === "/" ? "/" : window.location.pathname);
  }, [title, description, opts.noindex]);
}
