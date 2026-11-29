import { useEffect, useState } from "react";
import type { Load } from "../services/api";

/**
 * Loads data. When `peek` returns a remembered copy, it is shown straight away and
 * refreshed quietly in the background, so repeat visits feel instant.
 */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[], peek?: () => T | undefined): [Load<T>, () => void] {
  const initial = (): Load<T> => {
    const v = peek?.();
    return v !== undefined ? { status: "ok", data: v } : { status: "loading" };
  };
  const [state, setState] = useState<Load<T>>(initial);
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    setState(initial());
    fn().then(
      (data) => live && setState({ status: "ok", data }),
      (e) =>
        live &&
        setState((prev) => (prev.status === "ok" ? prev : { status: "error", message: e instanceof Error ? e.message : "Something went wrong." }))
    );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n]);
  return [state, () => setN((x) => x + 1)];
}
