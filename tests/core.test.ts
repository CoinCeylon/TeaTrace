import { test } from "node:test";
import assert from "node:assert/strict";
import "./_setup";
import { GENESIS, canonicalJson, commitPrivate, hashEvent } from "../src/lib/hash";
import { db, nowIso } from "../src/lib/db";
import { hashPassword, verifyPassword } from "../src/lib/auth";
import { DomainError, addEvent, createBatch, verifyBatch } from "../src/lib/batches";
import { buildAnchorMetadata, chunk64 } from "../src/lib/cardano";

function actor(role: "farm" | "factory" | "exporter" | "buyer" | "auditor", org: string) {
  const id = crypto.randomUUID();
  db()
    .prepare("INSERT INTO actors (id, name, org, role, email, password_hash, location, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .run(id, org, org, role, `${id}@t.test`, hashPassword("x"), "Test", nowIso());
  return { id, name: org, org, role, email: `${id}@t.test`, location: "Test" };
}

test("canonical JSON ignores key order", () => {
  assert.equal(canonicalJson({ b: 1, a: { d: 2, c: 3 } }), canonicalJson({ a: { c: 3, d: 2 }, b: 1 }));
});

test("event hash changes when any field changes", () => {
  const base = { batchCode: "TT-1", seq: 1, type: "HARVESTED", actor: "A", toActor: null, location: null, notes: null, data: { kg: 10 }, privateCommit: null, occurredAt: "2026-01-01T00:00:00.000Z", prevHash: GENESIS };
  const h = hashEvent(base);
  assert.match(h, /^[0-9a-f]{64}$/);
  assert.notEqual(h, hashEvent({ ...base, data: { kg: 11 } }));
  assert.notEqual(h, hashEvent({ ...base, prevHash: "1".repeat(64) }));
});

test("private commitment depends on salt", () => {
  assert.notEqual(commitPrivate({ price: 5 }, "a"), commitPrivate({ price: 5 }, "b"));
});

test("passwords verify", () => {
  const h = hashPassword("secret");
  assert.ok(verifyPassword("secret", h));
  assert.ok(!verifyPassword("wrong", h));
});

test("metadata strings fit Cardano's 64-byte limit", () => {
  const meta = buildAnchorMetadata({ batch: "TT-2026-0001", seq: 1, type: "HARVESTED", hash: "a".repeat(64), prev: GENESIS, priv: "b".repeat(64) });
  for (const v of Object.values(meta)) if (typeof v === "string") assert.ok(Buffer.byteLength(v) <= 64);
  const chunks = chunk64("x".repeat(150));
  assert.ok(Array.isArray(chunks) && chunks.every((c) => c.length <= 64));
});

test("full journey verifies, and tampering is detected", async () => {
  const farm = actor("farm", "Farm");
  const factory = actor("factory", "Factory");
  const { batch } = await createBatch(farm, { product: "Ceylon Black Tea", region: "Uva", quantityKg: 100, harvest: {} });
  await addEvent(farm, batch.id, { type: "TRANSFERRED", raw: { price_usd_per_kg: 1 }, toActorId: factory.id });
  await addEvent(factory, batch.id, { type: "PROCESSED", raw: { process: "Orthodox", output_kg: 25 } });

  let v = await verifyBatch(batch.code, { checkChain: false });
  assert.ok(v);
  assert.equal(v.events.length, 3);
  assert.notEqual(v.verdict, "tampered");
  assert.ok(v.checks.find((c) => c.key === "mass")!.ok);
  // Prices are sealed: not in public data, but committed.
  assert.equal(v.events[1].data.price_usd_per_kg, undefined);
  assert.match(v.events[1].privateCommit!, /^[0-9a-f]{64}$/);

  db().prepare("UPDATE events SET data_json = ? WHERE batch_id = ? AND seq = 3").run(JSON.stringify({ process: "Orthodox", output_kg: 30 }), batch.id);
  v = await verifyBatch(batch.code, { checkChain: false });
  assert.equal(v!.verdict, "tampered");
  assert.equal(v!.score, 0);
});

test("custody rules are enforced", async () => {
  const farm = actor("farm", "Farm 2");
  const factory = actor("factory", "Factory 2");
  const { batch } = await createBatch(farm, { product: "Black Pepper", region: "Matale", quantityKg: 50, harvest: {} });
  await assert.rejects(addEvent(factory, batch.id, { type: "PROCESSED", raw: { process: "Drying / grinding", output_kg: 40 } }), DomainError);
});

test("mass gain is flagged", async () => {
  const farm = actor("farm", "Farm 3");
  const factory = actor("factory", "Factory 3");
  const { batch } = await createBatch(farm, { product: "Cloves", region: "Kandy", quantityKg: 100, harvest: {} });
  await addEvent(farm, batch.id, { type: "TRANSFERRED", raw: {}, toActorId: factory.id });
  await addEvent(factory, batch.id, { type: "RECEIVED", raw: { received_kg: 140 } });
  const v = await verifyBatch(batch.code, { checkChain: false });
  assert.equal(v!.checks.find((c) => c.key === "mass")!.ok, false);
});
