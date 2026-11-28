export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const isPhone = (v: string) => /^\+?[0-9()\s-]{7,20}$/.test(v.trim());

/** Today as YYYY-MM-DD in local time (for date input min). */
export function todayISO() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

export const isFutureOrToday = (iso: string) => !!iso && iso >= todayISO();

export const MAX_PILGRIMS = 20;
