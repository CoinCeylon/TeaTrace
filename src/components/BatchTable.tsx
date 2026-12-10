import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { BatchListItem } from "@/lib/batches";
import { EVENTS } from "@/lib/domain";
import { fmtKg, relativeDays } from "@/lib/format";
import { StageIcon } from "./StageIcon";

const STATUS: Record<string, string> = {
  active: "bg-tea-100 text-tea-800",
  shipped: "bg-gold-100 text-gold-600",
  delivered: "bg-slate-100 text-slate-700",
  flagged: "bg-red-100 text-red-700",
};

export function BatchTable({ batches, empty }: { batches: BatchListItem[]; empty: string }) {
  if (batches.length === 0) {
    return <div className="card p-8 text-center text-sm text-tea-900/60">{empty}</div>;
  }
  return (
    <div className="card divide-y divide-tea-900/5 overflow-hidden">
      {batches.map((b) => (
        <Link key={b.id} href={`/batches/${b.code}`} className="group flex items-center gap-4 px-4 py-3.5 transition hover:bg-tea-50/70 sm:px-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-tea-800 text-gold-200">
            {b.last_event_type ? <StageIcon type={b.last_event_type} /> : null}
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2">
              <span className="font-mono text-xs text-gold-600">{b.code}</span>
              <span className={`chip ${STATUS[b.status]}`}>{b.status}</span>
              {b.unanchored > 0 && <span className="chip bg-orange-100 text-orange-700">{b.unanchored} not anchored</span>}
            </p>
            <p className="truncate font-semibold text-tea-950">
              {b.product} <span className="font-normal text-tea-900/60">· {b.region}</span>
            </p>
            <p className="truncate text-xs text-tea-900/60">
              {b.last_event_type ? EVENTS[b.last_event_type].publicTitle : ""} {b.last_event_at ? `· ${relativeDays(b.last_event_at)}` : ""} · held by {b.holder_org}
            </p>
          </div>
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold text-tea-950">{fmtKg(b.quantity_kg)}</p>
            <p className="text-xs text-tea-900/50">{b.event_count} steps</p>
          </div>
          <ChevronRight className="h-4 w-4 text-tea-900/30 transition group-hover:translate-x-0.5" />
        </Link>
      ))}
    </div>
  );
}
