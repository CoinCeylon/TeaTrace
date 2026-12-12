import { db, nowIso } from "./db";
import type { Actor } from "./auth";
import { getActor } from "./auth";
import { EVENTS, MASS_GAIN_TOLERANCE, PRODUCTS, type EventType, type Role } from "./domain";
import { GENESIS, commitPrivate, hashEvent, newId, randomSalt, sha256Hex } from "./hash";
import { anchorOnChain, chainConfig, readOnChain, type AnchorResult } from "./cardano";
import { appUrl } from "./url";

export type BatchStatus = "active" | "shipped" | "delivered" | "flagged";

export type Batch = {
  id: string;
  code: string;
  product: string;
  category: "tea" | "spice";
  region: string;
  quantity_kg: number;
  created_by: string;
  current_holder_id: string;
  status: BatchStatus;
  policy_id: string | null;
  asset_name: string | null;
  created_at: string;
};

export type AnchorStatus = "pending" | "submitted" | "confirmed" | "simulated" | "failed";

export type EventRow = {
  id: string;
  batch_id: string;
  seq: number;
  type: EventType;
  actor_id: string;
  to_actor_id: string | null;
  location: string | null;
  notes: string | null;
  data_json: string;
  private_json: string | null;
  private_salt: string | null;
  private_commit: string | null;
  occurred_at: string;
  prev_hash: string;
  hash: string;
  anchor_status: AnchorStatus;
  tx_hash: string | null;
  anchor_error: string | null;
  anchored_at: string | null;
  confirmed_at: string | null;
  block_height: number | null;
  created_at: string;
};

export class DomainError extends Error {}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

export function getBatchByCode(code: string): Batch | null {
  return (db().prepare("SELECT * FROM batches WHERE upper(code) = upper(?)").get(code) as Batch | undefined) ?? null;
}

export function getBatch(id: string): Batch | null {
  return (db().prepare("SELECT * FROM batches WHERE id = ?").get(id) as Batch | undefined) ?? null;
}

export function listEvents(batchId: string): EventRow[] {
  return db().prepare("SELECT * FROM events WHERE batch_id = ? ORDER BY seq").all(batchId) as EventRow[];
}

export type BatchListItem = Batch & {
  holder_org: string;
  holder_role: Role;
  event_count: number;
  last_event_type: EventType | null;
  last_event_at: string | null;
  unanchored: number;
};

export function listBatches(opts: { holderId?: string; involvedId?: string; limit?: number } = {}): BatchListItem[] {
  const where: string[] = [];
  const args: unknown[] = [];
  if (opts.holderId) {
    where.push("b.current_holder_id = ?");
    args.push(opts.holderId);
  }
  if (opts.involvedId) {
    where.push("(b.current_holder_id = ? OR EXISTS (SELECT 1 FROM events e2 WHERE e2.batch_id = b.id AND (e2.actor_id = ? OR e2.to_actor_id = ?)))");
    args.push(opts.involvedId, opts.involvedId, opts.involvedId);
  }
  // In live mode, steps recorded earlier in demo mode also still need anchoring.
  const unanchored = chainConfig().mode === "live" ? "('pending','failed','simulated')" : "('pending','failed')";
  const sql = `
    SELECT b.*, a.org AS holder_org, a.role AS holder_role,
      (SELECT COUNT(*) FROM events e WHERE e.batch_id = b.id) AS event_count,
      (SELECT type FROM events e WHERE e.batch_id = b.id ORDER BY seq DESC LIMIT 1) AS last_event_type,
      (SELECT occurred_at FROM events e WHERE e.batch_id = b.id ORDER BY seq DESC LIMIT 1) AS last_event_at,
      (SELECT COUNT(*) FROM events e WHERE e.batch_id = b.id AND e.anchor_status IN ${unanchored}) AS unanchored
    FROM batches b JOIN actors a ON a.id = b.current_holder_id
    ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY b.created_at DESC
    LIMIT ${Math.max(1, Math.min(opts.limit ?? 200, 500))}`;
  return db().prepare(sql).all(...args) as BatchListItem[];
}

export function networkStats() {
  const q = (sql: string) => (db().prepare(sql).get() as { n: number }).n;
  return {
    batches: q("SELECT COUNT(*) AS n FROM batches"),
    events: q("SELECT COUNT(*) AS n FROM events"),
    anchored: q("SELECT COUNT(*) AS n FROM events WHERE anchor_status IN ('submitted','confirmed')"),
    simulated: q("SELECT COUNT(*) AS n FROM events WHERE anchor_status = 'simulated'"),
    actors: q("SELECT COUNT(*) AS n FROM actors"),
    scans: q("SELECT COUNT(*) AS n FROM scans"),
    kg: (db().prepare("SELECT COALESCE(SUM(quantity_kg),0) AS n FROM batches").get() as { n: number }).n,
  };
}

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------

function nextBatchCode(): string {
  const year = new Date().getFullYear();
  const prefix = `TT-${year}-`;
  const row = db().prepare("SELECT code FROM batches WHERE code LIKE ? ORDER BY code DESC LIMIT 1").get(`${prefix}%`) as { code: string } | undefined;
  const n = row ? parseInt(row.code.slice(prefix.length), 10) + 1 : 1;
  return `${prefix}${String(n).padStart(4, "0")}`;
}

type EventInput = {
  type: EventType;
  data: Record<string, unknown>;
  privateData?: Record<string, unknown>;
  toActorId?: string | null;
  location?: string | null;
  notes?: string | null;
  occurredAt?: string;
};

function splitFields(type: EventType, raw: Record<string, unknown>) {
  const pub: Record<string, unknown> = {};
  const priv: Record<string, unknown> = {};
  for (const f of EVENTS[type].fields) {
    const v = raw[f.key];
    if (v === undefined || v === null || v === "") {
      if (f.required) throw new DomainError(`${f.label} is required`);
      continue;
    }
    const value = f.type === "number" ? Number(v) : String(v).trim().slice(0, 200);
    if (f.type === "number" && (!Number.isFinite(value as number) || (value as number) < 0)) {
      throw new DomainError(`${f.label} must be a positive number`);
    }
    if (f.private) priv[f.key] = value;
    else pub[f.key] = value;
  }
  return { pub, priv };
}

function insertEvent(batch: Batch, actor: Actor, input: EventInput): EventRow {
  const conn = db();
  const last = conn.prepare("SELECT seq, hash FROM events WHERE batch_id = ? ORDER BY seq DESC LIMIT 1").get(batch.id) as { seq: number; hash: string } | undefined;
  const seq = (last?.seq ?? 0) + 1;
  const prevHash = last?.hash ?? GENESIS;
  const toActor = input.toActorId ? getActor(input.toActorId) : null;

  let privateSalt: string | null = null;
  let privateCommit: string | null = null;
  const privateData = input.privateData && Object.keys(input.privateData).length ? input.privateData : null;
  if (privateData) {
    privateSalt = randomSalt();
    privateCommit = commitPrivate(privateData, privateSalt);
  }

  const occurredAt = input.occurredAt ?? nowIso();
  const hash = hashEvent({
    batchCode: batch.code,
    seq,
    type: input.type,
    actor: actor.org,
    toActor: toActor?.org ?? null,
    location: input.location ?? null,
    notes: input.notes ?? null,
    data: input.data,
    privateCommit,
    occurredAt,
    prevHash,
  });

  const row: EventRow = {
    id: newId(),
    batch_id: batch.id,
    seq,
    type: input.type,
    actor_id: actor.id,
    to_actor_id: toActor?.id ?? null,
    location: input.location ?? null,
    notes: input.notes ?? null,
    data_json: JSON.stringify(input.data),
    private_json: privateData ? JSON.stringify(privateData) : null,
    private_salt: privateSalt,
    private_commit: privateCommit,
    occurred_at: occurredAt,
    prev_hash: prevHash,
    hash,
    anchor_status: "pending",
    tx_hash: null,
    anchor_error: null,
    anchored_at: null,
    confirmed_at: null,
    block_height: null,
    created_at: nowIso(),
  };
  conn
    .prepare(
      `INSERT INTO events (id, batch_id, seq, type, actor_id, to_actor_id, location, notes, data_json, private_json, private_salt, private_commit,
        occurred_at, prev_hash, hash, anchor_status, created_at)
       VALUES (@id, @batch_id, @seq, @type, @actor_id, @to_actor_id, @location, @notes, @data_json, @private_json, @private_salt, @private_commit,
        @occurred_at, @prev_hash, @hash, @anchor_status, @created_at)`,
    )
    .run(row);
  return row;
}

export async function createBatch(
  actor: Actor,
  input: { product: string; region: string; quantityKg: number; harvest: Record<string, unknown>; location?: string; notes?: string; occurredAt?: string },
): Promise<{ batch: Batch; event: EventRow }> {
  if (actor.role !== "farm") throw new DomainError("Only growers can register a new batch");
  const product = PRODUCTS.find((p) => p.name === input.product);
  if (!product) throw new DomainError("Unknown product");
  if (!input.region) throw new DomainError("Region is required");
  if (!Number.isFinite(input.quantityKg) || input.quantityKg <= 0) throw new DomainError("Quantity must be greater than zero");

  const conn = db();
  const created = conn.transaction(() => {
    const batch: Batch = {
      id: newId(),
      code: nextBatchCode(),
      product: product.name,
      category: product.category,
      region: input.region,
      quantity_kg: input.quantityKg,
      created_by: actor.id,
      current_holder_id: actor.id,
      status: "active",
      policy_id: null,
      asset_name: null,
      created_at: nowIso(),
    };
    conn
      .prepare(
        `INSERT INTO batches (id, code, product, category, region, quantity_kg, created_by, current_holder_id, status, created_at)
         VALUES (@id, @code, @product, @category, @region, @quantity_kg, @created_by, @current_holder_id, @status, @created_at)`,
      )
      .run(batch);
    const { pub } = splitFields("HARVESTED", { ...input.harvest, harvest_kg: input.quantityKg });
    const event = insertEvent(batch, actor, {
      type: "HARVESTED",
      data: { product: product.name, region: input.region, ...pub },
      location: input.location ?? actor.location,
      notes: input.notes || null,
      occurredAt: input.occurredAt,
    });
    return { batch, event };
  })();

  await anchorEvent(created.event.id);
  return { batch: getBatch(created.batch.id)!, event: getEvent(created.event.id)! };
}

export function canRecord(actor: Actor, batch: Batch, type: EventType): string | null {
  const def = EVENTS[type];
  if (!def) return "Unknown event type";
  if (type === "HARVESTED") return "Harvest is recorded when the batch is created";
  if (!def.roles.includes(actor.role)) return `${def.label} cannot be recorded by your role`;
  if (batch.status === "delivered" && type !== "FLAGGED" && type !== "QUALITY_TESTED") return "This batch is already delivered";
  const isHolder = batch.current_holder_id === actor.id;
  const auditorAction = actor.role === "auditor" || type === "FLAGGED";
  if (!isHolder && !auditorAction) return "Only the current custodian can record this step";
  return null;
}

export async function addEvent(actor: Actor, batchId: string, input: Omit<EventInput, "privateData" | "data"> & { raw: Record<string, unknown> }): Promise<EventRow> {
  const batch = getBatch(batchId);
  if (!batch) throw new DomainError("Batch not found");
  const denied = canRecord(actor, batch, input.type);
  if (denied) throw new DomainError(denied);

  const { pub, priv } = splitFields(input.type, input.raw);

  if (input.type === "TRANSFERRED" || input.type === "SHIPPED") {
    if (!input.toActorId) throw new DomainError(input.type === "SHIPPED" ? "Choose the consignee (buyer)" : "Choose who receives the batch");
    const to = getActor(input.toActorId);
    if (!to) throw new DomainError("Recipient not found");
    if (to.id === actor.id) throw new DomainError("You already hold this batch");
    if (input.type === "SHIPPED" && to.role !== "buyer") throw new DomainError("The consignee must be an importer / buyer");
  } else {
    input.toActorId = null;
  }

  const conn = db();
  const event = conn.transaction(() => {
    const ev = insertEvent(batch, actor, { ...input, data: pub, privateData: priv });
    const status: Partial<Record<EventType, BatchStatus>> = { SHIPPED: "shipped", DELIVERED: "delivered", FLAGGED: "flagged" };
    if (input.type === "TRANSFERRED") conn.prepare("UPDATE batches SET current_holder_id = ? WHERE id = ?").run(input.toActorId, batch.id);
    if (status[input.type]) conn.prepare("UPDATE batches SET status = ? WHERE id = ?").run(status[input.type], batch.id);
    if (input.type === "SHIPPED" && input.toActorId) conn.prepare("UPDATE batches SET current_holder_id = ? WHERE id = ?").run(input.toActorId, batch.id);
    return ev;
  })();

  await anchorEvent(event.id);
  return getEvent(event.id)!;
}

export function getEvent(id: string): EventRow | null {
  return (db().prepare("SELECT * FROM events WHERE id = ?").get(id) as EventRow | undefined) ?? null;
}

/** Send one event to Cardano (or simulate it). Never throws: failures are stored on the event. */
export async function anchorEvent(eventId: string): Promise<EventRow | null> {
  const ev = getEvent(eventId);
  if (!ev) return null;
  if (ev.anchor_status === "submitted" || ev.anchor_status === "confirmed") return ev;
  const batch = getBatch(ev.batch_id)!;
  const live = chainConfig().mode === "live";
  if (ev.anchor_status === "simulated" && !live) return ev;

  const mint =
    ev.seq === 1 && !batch.policy_id
      ? {
          assetName: batch.code,
          name: `TeaTrace ${batch.code}`,
          product: batch.product,
          region: batch.region,
          quantityKg: batch.quantity_kg,
          verifyUrl: appUrl(`/verify/${batch.code}`),
          imageUrl: appUrl(`/api/batches/${batch.code}/passport.svg`),
        }
      : undefined;

  let result: AnchorResult;
  try {
    result = await anchorOnChain(
      { batch: batch.code, seq: ev.seq, type: ev.type, hash: ev.hash, prev: ev.prev_hash, priv: ev.private_commit },
      mint,
    );
  } catch (err) {
    db().prepare("UPDATE events SET anchor_status = 'failed', anchor_error = ? WHERE id = ?").run(String((err as Error).message).slice(0, 500), ev.id);
    return getEvent(ev.id);
  }

  const status: AnchorStatus = result.mode === "live" ? "submitted" : "simulated";
  db()
    .prepare("UPDATE events SET anchor_status = ?, tx_hash = ?, anchor_error = NULL, anchored_at = ? WHERE id = ?")
    .run(status, result.txHash, nowIso(), ev.id);
  if (result.policyId && result.assetNameHex) {
    db().prepare("UPDATE batches SET policy_id = ?, asset_name = ? WHERE id = ?").run(result.policyId, result.assetNameHex, batch.id);
  }
  return getEvent(ev.id);
}

/** Retry every event that is not on-chain yet, oldest first. Used by the dashboard and `npm run anchor`. */
export async function anchorPending(limit = 20): Promise<{ tried: number; ok: number; failed: number }> {
  const live = chainConfig().mode === "live";
  const statuses = live ? "('pending','failed','simulated')" : "('pending','failed')";
  const rows = db()
    .prepare(`SELECT e.id FROM events e JOIN batches b ON b.id = e.batch_id WHERE e.anchor_status IN ${statuses} ORDER BY b.created_at, e.seq LIMIT ?`)
    .all(limit) as { id: string }[];
  let ok = 0;
  let failed = 0;
  for (const r of rows) {
    const ev = await anchorEvent(r.id);
    if (ev && ev.anchor_status !== "failed") ok++;
    else failed++;
  }
  return { tried: rows.length, ok, failed };
}

// ---------------------------------------------------------------------------
// Verification (the heart of the public page)
// ---------------------------------------------------------------------------

export type EventProof = "verified" | "submitted" | "simulated" | "pending" | "failed" | "tampered" | "chain-mismatch";

export type VerifiedEvent = {
  seq: number;
  type: EventType;
  title: string;
  actor: { org: string; name: string; role: Role; location: string | null };
  toActor: { org: string; role: Role; location: string | null } | null;
  location: string | null;
  notes: string | null;
  data: Record<string, unknown>;
  hasPrivate: boolean;
  privateCommit: string | null;
  occurredAt: string;
  hash: string;
  recomputedHash: string;
  prevHash: string;
  txHash: string | null;
  blockHeight: number | null;
  confirmedAt: string | null;
  proof: EventProof;
  proofDetail: string;
};

export type Check = { key: string; label: string; ok: boolean; warn?: boolean; detail: string };

export type Verification = {
  batch: Batch;
  holder: { org: string; role: Role } | null;
  origin: { org: string; location: string | null } | null;
  events: VerifiedEvent[];
  checks: Check[];
  score: number;
  verdict: "authentic" | "caution" | "warning" | "tampered";
  network: "preprod" | "preview";
  mode: "live" | "simulated";
};

export async function verifyBatch(code: string, opts: { checkChain?: boolean } = {}): Promise<Verification | null> {
  const batch = getBatchByCode(code);
  if (!batch) return null;
  const cfg = chainConfig();
  const rows = listEvents(batch.id);
  const actors = new Map<string, Actor>();
  const actorOf = (id: string) => {
    if (!actors.has(id)) actors.set(id, getActor(id)!);
    return actors.get(id)!;
  };

  // 1. Recompute every hash from the stored fields and walk the chain.
  let expectedPrev = GENESIS;
  const events: VerifiedEvent[] = rows.map((r) => {
    const actor = actorOf(r.actor_id);
    const to = r.to_actor_id ? actorOf(r.to_actor_id) : null;
    const data = JSON.parse(r.data_json) as Record<string, unknown>;
    const recomputed = hashEvent({
      batchCode: batch.code,
      seq: r.seq,
      type: r.type,
      actor: actor.org,
      toActor: to?.org ?? null,
      location: r.location,
      notes: r.notes,
      data,
      privateCommit: r.private_commit,
      occurredAt: r.occurred_at,
      prevHash: r.prev_hash,
    });
    const linkOk = r.prev_hash === expectedPrev;
    expectedPrev = r.hash;
    const tampered = recomputed !== r.hash || !linkOk;
    const proofMap: Record<AnchorStatus, EventProof> = {
      confirmed: "verified",
      submitted: "submitted",
      simulated: "simulated",
      pending: "pending",
      failed: "failed",
    };
    return {
      seq: r.seq,
      type: r.type,
      title: EVENTS[r.type]?.publicTitle ?? r.type,
      actor: { org: actor.org, name: actor.name, role: actor.role, location: actor.location },
      toActor: to ? { org: to.org, role: to.role, location: to.location } : null,
      location: r.location,
      notes: r.notes,
      data,
      hasPrivate: !!r.private_commit,
      privateCommit: r.private_commit,
      occurredAt: r.occurred_at,
      hash: r.hash,
      recomputedHash: recomputed,
      prevHash: r.prev_hash,
      txHash: r.tx_hash,
      blockHeight: r.block_height,
      confirmedAt: r.confirmed_at,
      proof: tampered ? "tampered" : proofMap[r.anchor_status],
      proofDetail: tampered
        ? "The stored record no longer matches its fingerprint. It was changed after it was recorded."
        : r.anchor_status === "simulated"
          ? "Demo mode: fingerprint computed, not yet written to Cardano."
          : r.anchor_status === "failed"
            ? `Not yet on Cardano (${r.anchor_error ?? "error"}).`
            : r.anchor_status === "pending"
              ? "Waiting to be written to Cardano."
              : "Fingerprint written to Cardano.",
    };
  });

  // 2. Compare against Cardano metadata (live mode only).
  if (opts.checkChain !== false && cfg.blockfrostId) {
    await Promise.all(
      events.map(async (ev, i) => {
        const row = rows[i];
        if (!row.tx_hash || (row.anchor_status !== "submitted" && row.anchor_status !== "confirmed")) return;
        const onChain = await readOnChain(row.tx_hash);
        if (!onChain.found) {
          if (ev.proof !== "tampered") ev.proofDetail = "Submitted, waiting for the next Cardano block.";
          return;
        }
        if (row.anchor_status !== "confirmed") {
          db().prepare("UPDATE events SET anchor_status = 'confirmed', confirmed_at = ?, block_height = ? WHERE id = ?").run(onChain.blockTime, onChain.blockHeight ?? null, row.id);
        }
        ev.blockHeight = onChain.blockHeight ?? null;
        ev.confirmedAt = onChain.blockTime ?? null;
        const chainHash = onChain.metadata?.hash;
        if (chainHash !== ev.recomputedHash) {
          ev.proof = "chain-mismatch";
          ev.proofDetail = "The record differs from the fingerprint on Cardano. It was edited after anchoring.";
        } else if (ev.proof !== "tampered") {
          ev.proof = "verified";
          ev.proofDetail = `Matches the fingerprint in Cardano block ${onChain.blockHeight?.toLocaleString("en-US")}.`;
        }
      }),
    );
  }

  // 3. Business checks.
  const checks: Check[] = [];
  const tamperedCount = events.filter((e) => e.proof === "tampered" || e.proof === "chain-mismatch").length;
  checks.push({
    key: "integrity",
    label: "Record integrity",
    ok: tamperedCount === 0,
    detail: tamperedCount === 0 ? `${events.length} of ${events.length} steps match their fingerprints and link in an unbroken chain.` : `${tamperedCount} step(s) were altered after they were recorded.`,
  });

  const onChain = events.filter((e) => e.proof === "verified").length;
  const submitted = events.filter((e) => e.proof === "submitted").length;
  const simulated = events.filter((e) => e.proof === "simulated").length;
  checks.push({
    key: "anchored",
    label: "Anchored on Cardano",
    ok: onChain + submitted === events.length && events.length > 0,
    warn: simulated > 0 || submitted > 0,
    detail:
      simulated > 0
        ? `Demo mode: ${simulated} of ${events.length} steps fingerprinted locally.`
        : submitted > 0
          ? `${onChain} confirmed, ${submitted} waiting for the next block.`
          : `${onChain} of ${events.length} steps confirmed on Cardano ${cfg.network}.`,
  });

  // Mass balance: weight should only go down between stages (within tolerance).
  let lastKg: number | null = null;
  let massIssue: string | null = null;
  for (const ev of events) {
    const field = EVENTS[ev.type]?.outputKgField;
    if (!field) continue;
    const kg = Number(ev.data[field]);
    if (!Number.isFinite(kg)) continue;
    if (lastKg !== null && kg > lastKg * (1 + MASS_GAIN_TOLERANCE)) {
      massIssue = `Weight rose from ${lastKg.toLocaleString("en-US")} kg to ${kg.toLocaleString("en-US")} kg at "${EVENTS[ev.type].label}". Possible blending with non-origin product.`;
    }
    lastKg = kg;
  }
  checks.push({
    key: "mass",
    label: "Mass balance",
    ok: !massIssue,
    detail: massIssue ?? "Weights only decrease from harvest to delivery, as expected. No product was added along the way.",
  });

  const certs = events.filter((e) => e.type === "CERTIFIED");
  checks.push({
    key: "certified",
    label: "Certified",
    ok: certs.length > 0,
    warn: certs.length === 0,
    detail: certs.length ? certs.map((c) => String(c.data.certificate)).join(", ") : "No certificate recorded yet.",
  });

  const labs = events.filter((e) => e.type === "QUALITY_TESTED");
  const labFail = labs.some((l) => l.data.residue === "Fail");
  checks.push({
    key: "lab",
    label: "Lab tested",
    ok: labs.length > 0 && !labFail,
    warn: labs.length === 0,
    detail: labFail ? "A lab test failed the EU residue limits." : labs.length ? `Passed at ${labs.map((l) => String(l.data.lab)).join(", ")}.` : "No lab test recorded yet.",
  });

  const flags = events.filter((e) => e.type === "FLAGGED");
  checks.push({
    key: "flags",
    label: "No open issues",
    ok: flags.length === 0,
    detail: flags.length ? flags.map((f) => `${f.data.reason} (reported by ${f.actor.org})`).join("; ") : "Nobody in the chain has reported a problem.",
  });

  let score = 100;
  if (tamperedCount) score = 0;
  else {
    if (massIssue) score -= 35;
    if (flags.length) score -= 30;
    if (labFail) score -= 30;
    if (!certs.length) score -= 10;
    if (!labs.length) score -= 10;
    const unanchored = events.filter((e) => e.proof === "pending" || e.proof === "failed").length;
    score -= Math.min(20, unanchored * 5);
    score = Math.max(0, score);
  }
  const verdict: Verification["verdict"] = tamperedCount ? "tampered" : score >= 80 ? "authentic" : score >= 50 ? "caution" : "warning";

  const holder = actorOf(batch.current_holder_id);
  const origin = actorOf(batch.created_by);
  return {
    batch,
    holder: holder ? { org: holder.org, role: holder.role } : null,
    origin: origin ? { org: origin.org, location: origin.location } : null,
    events,
    checks,
    score,
    verdict,
    network: cfg.network,
    mode: cfg.mode,
  };
}

// ---------------------------------------------------------------------------
// Scans (how many times the QR was checked)
// ---------------------------------------------------------------------------

export function recordScan(batchId: string, fingerprint: string, userAgent: string | null) {
  const day = new Date().toISOString().slice(0, 10);
  db()
    .prepare("INSERT INTO scans (batch_id, visitor, user_agent, scanned_at) VALUES (?, ?, ?, ?)")
    .run(batchId, sha256Hex(`${day}:${fingerprint}`), userAgent?.slice(0, 200) ?? null, nowIso());
}

export function scanStats(batchId: string) {
  const row = db()
    .prepare("SELECT COUNT(*) AS total, COUNT(DISTINCT visitor) AS unique_visitors, MIN(scanned_at) AS first FROM scans WHERE batch_id = ?")
    .get(batchId) as { total: number; unique_visitors: number; first: string | null };
  return row;
}
