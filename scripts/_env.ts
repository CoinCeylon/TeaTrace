// Load .env / .env.local the same way Next.js does, so scripts see the same config.
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

if (process.argv.includes("--simulate")) {
  process.env.BLOCKFROST_PROJECT_ID = "";
  process.env.ANCHOR_WALLET_MNEMONIC = "";
}
