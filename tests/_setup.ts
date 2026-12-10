// Imported first by every test file: isolated database + simulated chain.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "teatrace-test-"));
process.env.TEATRACE_DB = path.join(dir, "test.db");
process.env.BLOCKFROST_PROJECT_ID = "";
process.env.ANCHOR_WALLET_MNEMONIC = "";
