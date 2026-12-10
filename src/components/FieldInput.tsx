import { Lock } from "lucide-react";
import type { FieldDef } from "@/lib/domain";

export function FieldInput({ field, defaultValue }: { field: FieldDef; defaultValue?: string | number }) {
  const id = `f-${field.key}`;
  return (
    <div>
      <label htmlFor={id} className="label flex items-center gap-1">
        {field.label}
        {field.unit ? <span className="normal-case text-tea-900/40">({field.unit})</span> : null}
        {field.required ? <span className="text-gold-600">*</span> : null}
        {field.private ? (
          <span className="ml-auto inline-flex items-center gap-1 normal-case tracking-normal text-gold-600" title="Only a fingerprint goes on-chain">
            <Lock className="h-3 w-3" /> sealed
          </span>
        ) : null}
      </label>
      {field.type === "select" ? (
        <select id={id} name={field.key} required={field.required} defaultValue={defaultValue ?? ""} className="input">
          <option value="" disabled={field.required}>
            {field.required ? "Choose…" : "Not specified"}
          </option>
          {field.options?.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : (
        <input
          id={id}
          name={field.key}
          type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
          step={field.type === "number" ? "any" : undefined}
          min={field.type === "number" ? 0 : undefined}
          required={field.required}
          placeholder={field.placeholder}
          defaultValue={defaultValue}
          className="input"
        />
      )}
    </div>
  );
}
