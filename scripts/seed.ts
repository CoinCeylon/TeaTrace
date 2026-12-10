/**
 * Resets the local database and loads a realistic demo supply chain.
 *
 *   npm run seed              -> uses the Cardano config in .env.local (live if set)
 *   npm run seed -- --simulate -> never touches the chain (fast, works offline)
 */
import "./_env";
import fs from "node:fs";
import path from "node:path";
import { db, nowIso } from "../src/lib/db";
import { hashPassword, type Actor } from "../src/lib/auth";
import { addEvent, createBatch } from "../src/lib/batches";
import { chainConfig } from "../src/lib/cardano";
import { newId } from "../src/lib/hash";
import type { EventType, Role } from "../src/lib/domain";

const DEMO_PASSWORD = "demo1234";

const dbFile = process.env.TEATRACE_DB ?? path.join(process.cwd(), "data", "teatrace.db");
for (const f of [dbFile, `${dbFile}-wal`, `${dbFile}-shm`]) if (fs.existsSync(f)) fs.rmSync(f);

const actorSeeds: { key: string; name: string; org: string; role: Role; email: string; location: string }[] = [
  { key: "estate", name: "Nimal Jayasinghe", org: "Ella Ridge Estate", role: "farm", email: "estate@teatrace.demo", location: "Nuwara Eliya" },
  { key: "uva", name: "Saman Herath", org: "Badulla Highlands Smallholders", role: "farm", email: "uva@teatrace.demo", location: "Badulla, Uva" },
  { key: "cinnamon", name: "Kumari Wickramasinghe", org: "Ruhuna Cinnamon Growers' Society", role: "farm", email: "cinnamon@teatrace.demo", location: "Matara" },
  { key: "factory", name: "Ruwan Fernando", org: "Mistwood Tea Factory", role: "factory", email: "factory@teatrace.demo", location: "Nanu Oya" },
  { key: "spicefactory", name: "Dilani Perera", org: "Southern Spice Processors", role: "factory", email: "spices@teatrace.demo", location: "Galle" },
  { key: "exporter", name: "Ashan de Silva", org: "Lanka Leaf Exports", role: "exporter", email: "exporter@teatrace.demo", location: "Colombo" },
  { key: "hamburg", name: "Lena Vogel", org: "Teehaus Nord GmbH", role: "buyer", email: "buyer@teatrace.demo", location: "Hamburg, Germany" },
  { key: "osaka", name: "Haruto Sato", org: "Kansai Spice Trading", role: "buyer", email: "osaka@teatrace.demo", location: "Osaka, Japan" },
  { key: "auditor", name: "Dr. Malini Gunawardena", org: "Island Quality Labs", role: "auditor", email: "auditor@teatrace.demo", location: "Colombo" },
];

const A: Record<string, Actor> = {};
const insert = db().prepare(
  "INSERT INTO actors (id, name, org, role, email, password_hash, location, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
);
for (const s of actorSeeds) {
  const id = newId();
  insert.run(id, s.name, s.org, s.role, s.email, hashPassword(DEMO_PASSWORD), s.location, nowIso());
  A[s.key] = { id, name: s.name, org: s.org, role: s.role, email: s.email, location: s.location };
}

const daysAgo = (d: number, h = 9) => {
  const t = new Date();
  t.setUTCDate(t.getUTCDate() - d);
  t.setUTCHours(h, Math.floor(Math.random() * 60), 0, 0);
  return t.toISOString();
};

type Step = { by: string; type: EventType; at: string; raw?: Record<string, unknown>; to?: string; location?: string; notes?: string };

async function run(code: string, batchId: string, steps: Step[]) {
  for (const s of steps) {
    const ev = await addEvent(A[s.by], batchId, {
      type: s.type,
      raw: s.raw ?? {},
      toActorId: s.to ? A[s.to].id : null,
      location: s.location ?? A[s.by].location,
      notes: s.notes ?? null,
      occurredAt: s.at,
    });
    console.log(`  ${code} #${ev.seq} ${ev.type.padEnd(15)} ${ev.anchor_status}${ev.anchor_error ? ` (${ev.anchor_error})` : ""}`);
  }
}

async function main() {
  console.log(`Seeding demo data (Cardano mode: ${chainConfig().mode})`);

  // 1. A complete, clean journey: estate -> factory -> exporter -> Hamburg.
  const b1 = await createBatch(A.estate, {
    product: "Ceylon Black Tea",
    region: "Nuwara Eliya",
    quantityKg: 1200,
    harvest: { plot: "Field 7, upper division", elevation_m: 1868, method: "Hand plucked (two leaves and a bud)" },
    notes: "Morning pluck after a dry spell. Bright, light leaf.",
    occurredAt: daysAgo(26, 3),
  });
  console.log(`  ${b1.batch.code} #1 HARVESTED       ${b1.event.anchor_status}`);
  await run(b1.batch.code, b1.batch.id, [
    { by: "estate", type: "TRANSFERRED", to: "factory", at: daysAgo(26, 8), raw: { vehicle: "Lorry CP-4521", price_usd_per_kg: 0.62 } },
    { by: "factory", type: "RECEIVED", at: daysAgo(26, 10), raw: { received_kg: 1196, condition: "Good" } },
    { by: "factory", type: "PROCESSED", at: daysAgo(25, 6), raw: { process: "Orthodox", withering_hours: 16, oxidation_minutes: 95, output_kg: 268 } },
    { by: "factory", type: "GRADED", at: daysAgo(25, 11), raw: { grade: "BOPF", lot: "MW-2611-07" } },
    { by: "auditor", type: "QUALITY_TESTED", at: daysAgo(22, 7), raw: { lab: "Island Quality Labs", moisture_pct: 3.1, residue: "Pass", report_ref: "IQL-26-11832" } },
    { by: "auditor", type: "CERTIFIED", at: daysAgo(21, 9), raw: { certificate: "Pure Ceylon origin", certificate_id: "PCO-2026-004417", valid_until: "2027-11-30" } },
    { by: "factory", type: "TRANSFERRED", to: "exporter", at: daysAgo(20, 5), raw: { vehicle: "Container truck WP-LK-9932", price_usd_per_kg: 4.85 } },
    { by: "exporter", type: "RECEIVED", at: daysAgo(19, 9), raw: { received_kg: 268, condition: "Good" } },
    { by: "exporter", type: "PACKED", at: daysAgo(18, 6), raw: { package: "Paper sacks (50 kg)", units: 5, net_kg: 266 } },
    { by: "exporter", type: "SHIPPED", to: "hamburg", at: daysAgo(17, 4), raw: { port_of_loading: "Colombo", destination: "Hamburg, Germany", vessel: "MV Lanka Pearl", container: "MSCU 448120-3", bill_of_lading: "BL-CMB-HAM-77120", price_usd_per_kg: 7.4 } },
    { by: "hamburg", type: "DELIVERED", at: daysAgo(2, 10), raw: { delivered_kg: 265.5, warehouse: "Speicherstadt Block Q" } },
  ]);

  // 2. Cinnamon in transit to Japan.
  const b2 = await createBatch(A.cinnamon, {
    product: "Ceylon Cinnamon (Alba)",
    region: "Matara",
    quantityKg: 420,
    harvest: { plot: "Society members, Akuressa cluster", method: "Peeled by hand" },
    occurredAt: daysAgo(14, 4),
  });
  console.log(`  ${b2.batch.code} #1 HARVESTED       ${b2.event.anchor_status}`);
  await run(b2.batch.code, b2.batch.id, [
    { by: "cinnamon", type: "TRANSFERRED", to: "spicefactory", at: daysAgo(13, 6), raw: { vehicle: "Van SP-2231", price_usd_per_kg: 18.5 } },
    { by: "spicefactory", type: "RECEIVED", at: daysAgo(13, 9), raw: { received_kg: 418, condition: "Good" } },
    { by: "spicefactory", type: "PROCESSED", at: daysAgo(11, 7), raw: { process: "Cinnamon quill rolling", output_kg: 402 } },
    { by: "spicefactory", type: "GRADED", at: daysAgo(11, 10), raw: { grade: "Alba", lot: "SSP-ALB-118" } },
    { by: "spicefactory", type: "TRANSFERRED", to: "exporter", at: daysAgo(10, 5), raw: { price_usd_per_kg: 31 } },
    { by: "exporter", type: "RECEIVED", at: daysAgo(9, 8), raw: { received_kg: 402, condition: "Good" } },
    { by: "auditor", type: "CERTIFIED", at: daysAgo(8, 9), raw: { certificate: "GI - Ceylon Cinnamon", certificate_id: "GI-CC-2026-0931", valid_until: "2027-06-30" } },
    { by: "exporter", type: "PACKED", at: daysAgo(7, 6), raw: { package: "Bales", units: 40, net_kg: 400 } },
    { by: "exporter", type: "SHIPPED", to: "osaka", at: daysAgo(5, 4), raw: { port_of_loading: "Colombo", destination: "Osaka, Japan", vessel: "ONE Harmony", container: "ONEU 552901-8", price_usd_per_kg: 39 } },
  ]);

  // 3. A suspicious batch: weight goes UP at the exporter (blending), and the auditor flags it.
  const b3 = await createBatch(A.uva, {
    product: "Ceylon Black Tea",
    region: "Uva",
    quantityKg: 900,
    harvest: { plot: "Smallholder collection point 3", elevation_m: 1250, method: "Hand plucked (two leaves and a bud)" },
    occurredAt: daysAgo(12, 3),
  });
  console.log(`  ${b3.batch.code} #1 HARVESTED       ${b3.event.anchor_status}`);
  await run(b3.batch.code, b3.batch.id, [
    { by: "uva", type: "TRANSFERRED", to: "factory", at: daysAgo(12, 7), raw: { price_usd_per_kg: 0.58 } },
    { by: "factory", type: "RECEIVED", at: daysAgo(12, 9), raw: { received_kg: 896, condition: "Good" } },
    { by: "factory", type: "PROCESSED", at: daysAgo(11, 6), raw: { process: "Orthodox", withering_hours: 14, oxidation_minutes: 80, output_kg: 205 } },
    { by: "factory", type: "TRANSFERRED", to: "exporter", at: daysAgo(9, 5), raw: { price_usd_per_kg: 4.1 } },
    { by: "exporter", type: "RECEIVED", at: daysAgo(8, 8), raw: { received_kg: 205, condition: "Good" } },
    { by: "exporter", type: "PACKED", at: daysAgo(6, 6), raw: { package: "Paper sacks (50 kg)", units: 6, net_kg: 300 } },
    { by: "auditor", type: "FLAGGED", at: daysAgo(5, 9), raw: { reason: "Weight mismatch", details: "Packed weight 300 kg exceeds 205 kg received from factory." } },
  ]);

  // 4. A fresh white-tea batch that the demo continues live on stage.
  const b4 = await createBatch(A.estate, {
    product: "Ceylon White Tea (Silver Tips)",
    region: "Nuwara Eliya",
    quantityKg: 60,
    harvest: { plot: "Silver tips garden", elevation_m: 1900, method: "Hand plucked (two leaves and a bud)" },
    notes: "Buds only, plucked before sunrise.",
    occurredAt: daysAgo(1, 1),
  });
  console.log(`  ${b4.batch.code} #1 HARVESTED       ${b4.event.anchor_status}`);

  console.log(`\nDone. Log in with any demo account, password "${DEMO_PASSWORD}":`);
  for (const s of actorSeeds) console.log(`  ${s.role.padEnd(8)} ${s.email.padEnd(26)} ${s.org}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
