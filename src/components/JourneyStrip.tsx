import { Building2, Factory, MapPin, Ship, Sprout, Store } from "lucide-react";
import type { BatchStatus, VerifiedEvent } from "@/lib/batches";
import type { Role } from "@/lib/domain";
import { roleLabel } from "@/lib/format";

const ROLE_ICON: Record<Role, typeof Sprout> = {
  farm: Sprout,
  factory: Factory,
  exporter: Building2,
  buyer: Store,
  auditor: Building2,
};

type Stop = { org: string; role: Role; location: string | null };

/** Horizontal "estate -> factory -> exporter -> buyer" summary of custody. */
export function JourneyStrip({ events, holder, status }: { events: VerifiedEvent[]; holder: { org: string } | null; status: BatchStatus }) {
  const stops: Stop[] = [];
  const first = events[0];
  if (first) stops.push({ org: first.actor.org, role: first.actor.role, location: first.location ?? first.actor.location });
  let inTransit = false;
  for (const ev of events) {
    if ((ev.type === "TRANSFERRED" || ev.type === "SHIPPED") && ev.toActor) {
      stops.push({ org: ev.toActor.org, role: ev.toActor.role, location: ev.toActor.location });
    }
  }
  if (status === "shipped") inTransit = true;

  return (
    <div className="card overflow-x-auto p-4 sm:p-5">
      <ol className="flex min-w-max items-start gap-2">
        {stops.map((s, i) => {
          const Icon = ROLE_ICON[s.role];
          const isHolder = holder?.org === s.org && i === stops.length - 1;
          const last = i === stops.length - 1;
          return (
            <li key={`${s.org}-${i}`} className="flex items-start gap-2">
              <div className="flex w-32 flex-col items-center text-center">
                <div
                  className={`grid h-11 w-11 place-items-center rounded-full ${
                    isHolder && !inTransit ? "animate-pulse-ring bg-tea-700 text-white" : isHolder ? "bg-gold-100 text-gold-600" : "bg-tea-100 text-tea-800"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <p className="mt-2 text-xs leading-tight font-semibold text-tea-950">{s.org}</p>
                <p className="text-[11px] text-tea-900/50">{roleLabel(s.role)}</p>
                {s.location && (
                  <p className="mt-0.5 inline-flex items-center gap-0.5 text-[11px] text-tea-900/60">
                    <MapPin className="h-3 w-3" /> {s.location}
                  </p>
                )}
              </div>
              {!last && (
                <div className="mt-5 flex w-10 items-center sm:w-14">
                  {inTransit && i === stops.length - 2 ? (
                    <div className="flex w-full items-center gap-1 text-gold-500">
                      <span className="h-px flex-1 border-t-2 border-dashed border-gold-400" />
                      <Ship className="h-4 w-4" />
                      <span className="h-px flex-1 border-t-2 border-dashed border-gold-400" />
                    </div>
                  ) : (
                    <span className="h-0.5 w-full rounded bg-tea-300" />
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {inTransit && <p className="mt-3 text-center text-xs font-semibold text-gold-600">At sea, on the way to {holder?.org}</p>}
    </div>
  );
}
