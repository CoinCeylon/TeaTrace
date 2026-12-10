"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { CircleCheck, Send } from "lucide-react";
import { addEventAction, type FormState } from "@/app/actions";
import { FieldInput } from "@/components/FieldInput";
import { StageIcon } from "@/components/StageIcon";
import { EVENTS, ROLES, type EventType, type Role } from "@/lib/domain";

type Recipient = { id: string; org: string; role: Role; location: string | null };

export function EventForm({ batchId, types, recipients }: { batchId: string; types: EventType[]; recipients: Recipient[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addEventAction, undefined);
  const [type, setType] = useState<EventType>(types[0]);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  const def = EVENTS[type];
  const needsRecipient = type === "TRANSFERRED" || type === "SHIPPED";
  const options = recipients.filter((r) => (type === "SHIPPED" ? r.role === "buyer" : r.role !== "auditor"));

  return (
    <form ref={formRef} action={action} className="card p-5">
      <input type="hidden" name="batch_id" value={batchId} />
      <input type="hidden" name="type" value={type} />
      <h2 className="font-display text-xl font-semibold text-tea-950">Record the next step</h2>
      <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label="What happened">
        {types.map((t) => (
          <button
            type="button"
            key={t}
            role="radio"
            aria-checked={t === type}
            onClick={() => setType(t)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
              t === type ? "border-tea-800 bg-tea-800 text-white" : "border-tea-900/15 bg-white text-tea-900 hover:bg-tea-50"
            } ${t === "FLAGGED" && t !== type ? "!text-red-700" : ""}`}
          >
            <StageIcon type={t} className="h-4 w-4" /> {EVENTS[t].label}
          </button>
        ))}
      </div>

      <div key={type} className="mt-5 grid gap-4 sm:grid-cols-2">
        {needsRecipient && (
          <div className="sm:col-span-2">
            <label className="label" htmlFor="to_actor_id">
              {type === "SHIPPED" ? "Consignee (buyer)" : "Hand over to"} <span className="text-gold-600">*</span>
            </label>
            <select id="to_actor_id" name="to_actor_id" required className="input" defaultValue="">
              <option value="" disabled>
                Choose…
              </option>
              {options.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.org} · {ROLES[r.role].label}
                  {r.location ? ` · ${r.location}` : ""}
                </option>
              ))}
            </select>
          </div>
        )}
        {def.fields.map((f) => (
          <FieldInput key={f.key} field={f} />
        ))}
        <div>
          <label className="label" htmlFor="occurred_at">
            When
          </label>
          <input id="occurred_at" name="occurred_at" type="datetime-local" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="location">
            Location
          </label>
          <input id="location" name="location" className="input" placeholder="Defaults to your site" />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="notes">
            Notes
          </label>
          <input id="notes" name="notes" maxLength={300} className="input" />
        </div>
      </div>

      {state?.error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      {state?.ok && (
        <p className="mt-4 flex items-center gap-2 rounded-lg bg-tea-50 px-3 py-2 text-sm text-tea-800">
          <CircleCheck className="h-4 w-4" /> {state.ok}
        </p>
      )}
      <div className="mt-5 flex justify-end">
        <button className={type === "FLAGGED" ? "btn bg-red-600 text-white hover:bg-red-700" : "btn-primary"} disabled={pending}>
          <Send className="h-4 w-4" /> {pending ? "Signing and anchoring…" : `Record ${def.label.toLowerCase()}`}
        </button>
      </div>
    </form>
  );
}
