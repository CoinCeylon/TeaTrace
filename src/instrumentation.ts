/**
 * Runs once when the server starts. With SEED_DEMO=true and an empty database
 * (for example a fresh Docker volume), it loads the demo supply chain so a new
 * deployment is ready to show without shell access.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.SEED_DEMO !== "true") return;

  const { databaseIsEmpty, seedDemo } = await import("./lib/demo-seed");
  if (!databaseIsEmpty()) return;

  // Do not block startup: in live Cardano mode anchoring takes a while.
  seedDemo((msg) => console.log(`[seed] ${msg}`)).catch((err) => console.error("[seed] failed", err));
}
