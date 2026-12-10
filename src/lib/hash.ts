import crypto from "node:crypto";

/**
 * Deterministic JSON: object keys sorted recursively, no whitespace.
 * Two parties hashing the same event always get the same bytes.
 */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(sortKeys(value));
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === "object") {
    return Object.keys(value as Record<string, unknown>)
      .sort()
      .reduce<Record<string, unknown>>((acc, key) => {
        const v = (value as Record<string, unknown>)[key];
        if (v !== undefined) acc[key] = sortKeys(v);
        return acc;
      }, {});
  }
  return value;
}

export function sha256Hex(input: string): string {
  return crypto.createHash("sha256").update(input, "utf8").digest("hex");
}

export const GENESIS = "0".repeat(64);

/** The exact fields that are hashed for an event. Changing any of them changes the hash. */
export type HashableEvent = {
  batchCode: string;
  seq: number;
  type: string;
  actor: string; // actor org name, as shown publicly
  toActor: string | null;
  location: string | null;
  notes: string | null;
  data: Record<string, unknown>;
  privateCommit: string | null;
  occurredAt: string;
  prevHash: string;
};

export function hashEvent(e: HashableEvent): string {
  return sha256Hex(canonicalJson({ v: 1, ...e }));
}

/**
 * Salted commitment for private fields (prices, B/L numbers).
 * Only the commitment goes on-chain. The owner can later reveal salt + data
 * to a buyer, bank or customs officer, who can check it against the chain.
 * This is the piece designed to move to a Midnight zero-knowledge contract.
 */
export function commitPrivate(data: Record<string, unknown>, salt: string): string {
  return sha256Hex(`${salt}:${canonicalJson(data)}`);
}

export function randomSalt(): string {
  return crypto.randomBytes(16).toString("hex");
}

export function newId(): string {
  return crypto.randomUUID();
}
