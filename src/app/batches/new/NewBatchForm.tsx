"use client";

import { useActionState } from "react";
import { Sprout } from "lucide-react";
import { createBatchAction, type FormState } from "@/app/actions";
import { FieldInput } from "@/components/FieldInput";
import { EVENTS, PRODUCTS, REGIONS } from "@/lib/domain";

export function NewBatchForm({ defaultLocation, defaultRegion }: { defaultLocation: string; defaultRegion?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createBatchAction, undefined);
  const harvestFields = EVENTS.HARVESTED.fields;
  return (
    <form action={action} className="card space-y-6 p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="product">
            Product <span className="text-gold-600">*</span>
          </label>
          <select id="product" name="product" required className="input" defaultValue="">
            <option value="" disabled>
              Choose…
            </option>
            <optgroup label="Tea">
              {PRODUCTS.filter((p) => p.category === "tea").map((p) => (
                <option key={p.name}>{p.name}</option>
              ))}
            </optgroup>
            <optgroup label="Spices">
              {PRODUCTS.filter((p) => p.category === "spice").map((p) => (
                <option key={p.name}>{p.name}</option>
              ))}
            </optgroup>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="region">
            Origin region <span className="text-gold-600">*</span>
          </label>
          <select id="region" name="region" required className="input" defaultValue={defaultRegion ?? ""}>
            <option value="" disabled>
              Choose…
            </option>
            {REGIONS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </div>
        {harvestFields.map((f) => (
          <FieldInput key={f.key} field={f} />
        ))}
        <div>
          <label className="label" htmlFor="location">
            Location
          </label>
          <input id="location" name="location" className="input" defaultValue={defaultLocation} />
        </div>
        <div>
          <label className="label" htmlFor="occurred_at">
            Harvest date
          </label>
          <input id="occurred_at" name="occurred_at" type="datetime-local" className="input" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="notes">
          Notes
        </label>
        <textarea id="notes" name="notes" rows={2} maxLength={300} className="input" placeholder="Weather, pluckers, anything a buyer would love to know" />
      </div>
      {state?.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-tea-900/10 pt-5">
        <p className="max-w-sm text-xs text-tea-900/60">Registering mints a one-of-one batch passport NFT and anchors the harvest record on Cardano.</p>
        <button className="btn-primary" disabled={pending}>
          <Sprout className="h-4 w-4" /> {pending ? "Registering on Cardano…" : "Register batch"}
        </button>
      </div>
    </form>
  );
}
