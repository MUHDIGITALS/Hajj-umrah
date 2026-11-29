/**
 * Tiny stale-while-revalidate store: memory first, localStorage second.
 * Pages render instantly from the last good copy while a fresh copy loads in the background.
 */
const mem = new Map<string, unknown>();
const PREFIX = "wt1:";
const MAX_AGE = 7 * 24 * 60 * 60 * 1000;

export function peek<T>(key: string): T | undefined {
  if (mem.has(key)) return mem.get(key) as T;
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return undefined;
    const { v, t } = JSON.parse(raw) as { v: T; t: number };
    if (Date.now() - t > MAX_AGE) return undefined;
    mem.set(key, v);
    return v;
  } catch {
    return undefined;
  }
}

export function put(key: string, value: unknown) {
  if (value === null || value === undefined) return;
  mem.set(key, value);
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify({ v: value, t: Date.now() }));
  } catch {
    /* storage full or unavailable: memory copy still works */
  }
}
