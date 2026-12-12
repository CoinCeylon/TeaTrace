import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import type { Role } from "./domain";
import { baseUrl } from "./url";

const COOKIE = "tt_session";
const MAX_AGE_S = 60 * 60 * 24 * 7;

export type Actor = {
  id: string;
  name: string;
  org: string;
  role: Role;
  email: string;
  location: string | null;
};

function secret(): string {
  return process.env.SESSION_SECRET || "teatrace-dev-secret-change-me";
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const key = crypto.scryptSync(password, salt, 32).toString("hex");
  return `scrypt$${salt}$${key}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, key] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !key) return false;
  const test = crypto.scryptSync(password, salt, 32);
  const expected = Buffer.from(key, "hex");
  return expected.length === test.length && crypto.timingSafeEqual(expected, test);
}

function sign(value: string): string {
  return crypto.createHmac("sha256", secret()).update(value).digest("base64url");
}

export function createSessionToken(actorId: string): string {
  const payload = Buffer.from(JSON.stringify({ a: actorId, e: Date.now() + MAX_AGE_S * 1000 })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function readSessionToken(token: string | undefined): string | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const { a, e } = JSON.parse(Buffer.from(payload, "base64url").toString());
    return typeof a === "string" && typeof e === "number" && e > Date.now() ? a : null;
  } catch {
    return null;
  }
}

export async function setSession(actorId: string) {
  (await cookies()).set(COOKIE, createSessionToken(actorId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && baseUrl().startsWith("https"),
    maxAge: MAX_AGE_S,
    path: "/",
  });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

export function getActor(id: string): Actor | null {
  const row = db()
    .prepare("SELECT id, name, org, role, email, location FROM actors WHERE id = ?")
    .get(id) as Actor | undefined;
  return row ?? null;
}

export async function currentActor(): Promise<Actor | null> {
  const id = readSessionToken((await cookies()).get(COOKIE)?.value);
  return id ? getActor(id) : null;
}

export async function requireActor(): Promise<Actor> {
  const actor = await currentActor();
  if (!actor) redirect("/login");
  return actor;
}

export function findActorByEmail(email: string) {
  return db()
    .prepare("SELECT * FROM actors WHERE lower(email) = lower(?)")
    .get(email.trim()) as (Actor & { password_hash: string }) | undefined;
}

export function listActors(): Actor[] {
  return db().prepare("SELECT id, name, org, role, email, location FROM actors ORDER BY role, org").all() as Actor[];
}
