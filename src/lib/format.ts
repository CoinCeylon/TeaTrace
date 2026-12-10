import { EVENTS, ROLES, type EventType, type Role } from "./domain";

export function fmtDate(iso: string, withTime = false): string {
  const d = new Date(iso);
  return d.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Colombo" } : { timeZone: "Asia/Colombo" }),
  });
}

export function fmtKg(kg: number): string {
  return `${kg.toLocaleString("en-US", { maximumFractionDigits: 1 })} kg`;
}

export function shortHash(h: string | null | undefined, n = 8): string {
  if (!h) return "";
  return `${h.slice(0, n)}…${h.slice(-n)}`;
}

export function roleLabel(role: Role): string {
  return ROLES[role]?.label ?? role;
}

/** Human readable public fields of an event, in config order, with units. */
export function describeFields(type: EventType, data: Record<string, unknown>): { label: string; value: string }[] {
  const def = EVENTS[type];
  const out: { label: string; value: string }[] = [];
  const known = new Set<string>();
  for (const f of def?.fields ?? []) {
    known.add(f.key);
    const v = data[f.key];
    if (v === undefined || v === null || v === "" || f.private) continue;
    const value = typeof v === "number" ? v.toLocaleString("en-US") : String(v);
    out.push({ label: f.label, value: f.unit ? `${value} ${f.unit}` : value });
  }
  for (const [k, v] of Object.entries(data)) {
    if (known.has(k) || k.startsWith("_") || v === undefined || v === null || v === "") continue;
    out.push({ label: k.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()), value: String(v) });
  }
  return out;
}

export function relativeDays(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}
