"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { clearSession, findActorByEmail, requireActor, setSession, verifyPassword } from "@/lib/auth";
import { DomainError, addEvent, anchorPending, createBatch, getBatch } from "@/lib/batches";
import { EVENTS, type EventType } from "@/lib/domain";

export type FormState = { error?: string; ok?: string } | undefined;

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  const actor = findActorByEmail(email);
  if (!actor || !verifyPassword(password, actor.password_hash)) return { error: "Wrong email or password" };
  await setSession(actor.id);
  redirect("/dashboard");
}

export async function logoutAction() {
  await clearSession();
  redirect("/");
}

function rawFields(form: FormData, type: EventType): Record<string, unknown> {
  const raw: Record<string, unknown> = {};
  for (const f of EVENTS[type].fields) raw[f.key] = form.get(f.key) ?? undefined;
  return raw;
}

function occurredAt(form: FormData): string | undefined {
  const v = String(form.get("occurred_at") ?? "");
  if (!v) return undefined;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return undefined;
  if (d.getTime() > Date.now() + 5 * 60_000) throw new DomainError("Date cannot be in the future");
  return d.toISOString();
}

export async function createBatchAction(_: FormState, form: FormData): Promise<FormState> {
  const actor = await requireActor();
  let code: string;
  try {
    const { batch } = await createBatch(actor, {
      product: String(form.get("product") ?? ""),
      region: String(form.get("region") ?? ""),
      quantityKg: Number(form.get("harvest_kg")),
      harvest: rawFields(form, "HARVESTED"),
      location: String(form.get("location") ?? "") || undefined,
      notes: String(form.get("notes") ?? "") || undefined,
      occurredAt: occurredAt(form),
    });
    code = batch.code;
  } catch (err) {
    if (err instanceof DomainError) return { error: err.message };
    throw err;
  }
  revalidatePath("/dashboard");
  redirect(`/batches/${code}?created=1`);
}

export async function addEventAction(_: FormState, form: FormData): Promise<FormState> {
  const actor = await requireActor();
  const batchId = String(form.get("batch_id") ?? "");
  const type = String(form.get("type") ?? "") as EventType;
  if (!EVENTS[type]) return { error: "Choose what happened" };
  try {
    const ev = await addEvent(actor, batchId, {
      type,
      raw: rawFields(form, type),
      toActorId: String(form.get("to_actor_id") ?? "") || null,
      location: String(form.get("location") ?? "") || actor.location,
      notes: String(form.get("notes") ?? "") || null,
      occurredAt: occurredAt(form),
    });
    const batch = getBatch(batchId);
    revalidatePath(`/batches/${batch?.code}`);
    revalidatePath("/dashboard");
    return {
      ok:
        ev.anchor_status === "failed"
          ? `${EVENTS[type].label} saved. Cardano anchoring failed and will be retried: ${ev.anchor_error}`
          : `${EVENTS[type].label} recorded and ${ev.anchor_status === "simulated" ? "fingerprinted (demo mode)" : "sent to Cardano"}.`,
    };
  } catch (err) {
    if (err instanceof DomainError) return { error: err.message };
    throw err;
  }
}

export async function retryAnchorsAction(): Promise<void> {
  await requireActor();
  await anchorPending(10);
  revalidatePath("/dashboard");
}
