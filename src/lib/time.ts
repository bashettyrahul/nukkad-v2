/** Time helpers. Nukkad sellers are in India, so "today" means today in IST. */
export const IST = "Asia/Kolkata";

/** Midnight IST at the start of the day containing `now`. */
export function startOfDayIST(now: Date): Date {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: IST, dateStyle: "short" }).format(now); // 2026-11-24
  return new Date(`${ymd}T00:00:00+05:30`);
}

/** "Good morning" / "Good afternoon" / "Good evening", by IST clock. */
export function greetingIST(now: Date): string {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: IST, hour: "numeric", hour12: false }).format(now));
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/** Short relative time: "just now", "8 mins ago", "3 hrs ago", "2 days ago", then a date. */
export function timeAgo(then: Date | string, now: Date): string {
  const t = typeof then === "string" ? new Date(then) : then;
  const mins = Math.max(0, Math.round((now.getTime() - t.getTime()) / 60_000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min${mins === 1 ? "" : "s"} ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hr${hrs === 1 ? "" : "s"} ago`;
  const days = Math.round(hrs / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return new Intl.DateTimeFormat("en-IN", { timeZone: IST, day: "numeric", month: "short" }).format(t);
}
