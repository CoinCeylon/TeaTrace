import { BlockfrostProvider, ForgeScript, MeshTxBuilder, MeshWallet, resolveScriptHash, stringToHex } from "@meshsdk/core";
import type { UTxO } from "@meshsdk/core";
import { sha256Hex } from "./hash";

/**
 * Cardano integration (Preprod / Preview testnet).
 *
 * - Every supply-chain event is anchored as transaction metadata under label 7474.
 *   The metadata carries the event hash and the previous event hash, so the chain of
 *   metadata on Cardano mirrors the hash chain stored in the app.
 * - The first event of a batch also mints a 1-of-1 CIP-25 "batch passport" NFT under the
 *   TeaTrace issuer policy, so a batch has a unique on-chain identity.
 *
 * If BLOCKFROST_PROJECT_ID or ANCHOR_WALLET_MNEMONIC is missing, the app runs in
 * "simulated" mode: everything works the same, but no transaction is sent.
 */

export const METADATA_LABEL = 7474;

export type Network = "preprod" | "preview";

export type ChainConfig = {
  mode: "live" | "simulated";
  network: Network;
  blockfrostId: string;
  mnemonic: string[];
};

export function chainConfig(): ChainConfig {
  const network = (process.env.CARDANO_NETWORK === "preview" ? "preview" : "preprod") as Network;
  const blockfrostId = (process.env.BLOCKFROST_PROJECT_ID ?? "").trim();
  const mnemonic = (process.env.ANCHOR_WALLET_MNEMONIC ?? "").trim().split(/\s+/).filter(Boolean);
  const live = blockfrostId.length > 0 && (mnemonic.length === 24 || mnemonic.length === 15 || mnemonic.length === 12);
  return { mode: live ? "live" : "simulated", network, blockfrostId, mnemonic };
}

export function explorerTxUrl(txHash: string, network: Network = chainConfig().network): string {
  return `https://${network}.cardanoscan.io/transaction/${txHash}?tab=metadata`;
}

export function explorerTokenUrl(policyId: string, assetNameHex: string, network: Network = chainConfig().network): string {
  return `https://${network}.cardanoscan.io/token/${policyId}${assetNameHex}`;
}

function blockfrostBase(network: Network) {
  return `https://cardano-${network}.blockfrost.io/api/v0`;
}

/** Cardano metadata strings are limited to 64 bytes; long strings become arrays of chunks. */
export function chunk64(value: string): string | string[] {
  if (Buffer.byteLength(value) <= 64) return value;
  const out: string[] = [];
  for (let i = 0; i < value.length; i += 60) out.push(value.slice(i, i + 60));
  return out;
}

// ---------------------------------------------------------------------------
// Wallet (server-side issuer wallet)
// ---------------------------------------------------------------------------

type WalletCtx = { wallet: MeshWallet; provider: BlockfrostProvider; address: string; forgingScript: string; policyId: string };

declare global {
  var __teatraceWallet: Promise<WalletCtx> | undefined;
  var __teatraceSpent: Map<string, number> | undefined;
  var __teatraceQueue: Promise<unknown> | undefined;
  var __teatraceSimulateWrites: boolean | undefined;
}

/**
 * Temporarily fingerprint without sending transactions, even when Cardano is configured.
 * Used to load demo data on hosts that wipe their disk on restart, so every restart
 * does not spend test ADA. Those steps can still be anchored later from the dashboard.
 */
export async function withSimulatedWrites<T>(job: () => Promise<T>): Promise<T> {
  globalThis.__teatraceSimulateWrites = true;
  try {
    return await job();
  } finally {
    globalThis.__teatraceSimulateWrites = false;
  }
}

async function walletCtx(): Promise<WalletCtx> {
  const cfg = chainConfig();
  if (cfg.mode !== "live") throw new Error("Cardano is not configured (simulated mode)");
  if (!globalThis.__teatraceWallet) {
    globalThis.__teatraceWallet = (async () => {
      const provider = new BlockfrostProvider(cfg.blockfrostId);
      const wallet = new MeshWallet({
        networkId: 0,
        fetcher: provider,
        submitter: provider,
        key: { type: "mnemonic", words: cfg.mnemonic },
      });
      await wallet.init();
      const address = await wallet.getChangeAddress();
      const forgingScript = ForgeScript.withOneSignature(address);
      return { wallet, provider, address, forgingScript, policyId: resolveScriptHash(forgingScript) };
    })().catch((err) => {
      globalThis.__teatraceWallet = undefined;
      throw err;
    });
  }
  return globalThis.__teatraceWallet;
}

/** Issuer policy id (same for every batch). Derived offline from the mnemonic, no network needed. */
export async function issuerPolicyId(): Promise<string | null> {
  const cfg = chainConfig();
  if (cfg.mode !== "live") return null;
  const wallet = new MeshWallet({ networkId: 0, key: { type: "mnemonic", words: cfg.mnemonic } });
  await wallet.init();
  return resolveScriptHash(ForgeScript.withOneSignature(await wallet.getChangeAddress()));
}

/**
 * UTxOs we spent in transactions that may not be confirmed yet. Excluding them lets
 * several events be anchored back to back without double-spending the same input.
 */
function spentSet(): Map<string, number> {
  globalThis.__teatraceSpent ??= new Map();
  const now = Date.now();
  for (const [k, exp] of globalThis.__teatraceSpent) if (exp < now) globalThis.__teatraceSpent.delete(k);
  return globalThis.__teatraceSpent;
}

/** Serialise all chain writes in this process. */
function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const run = (globalThis.__teatraceQueue ?? Promise.resolve()).then(job, job);
  globalThis.__teatraceQueue = run.catch(() => undefined);
  return run;
}

export type AnchorPayload = {
  batch: string;
  seq: number;
  type: string;
  hash: string;
  prev: string;
  priv?: string | null;
};

export type MintPayload = {
  assetName: string; // utf8, e.g. TT-2026-0001
  name: string;
  product: string;
  region: string;
  quantityKg: number;
  verifyUrl: string;
  imageUrl: string;
};

export type AnchorResult = {
  mode: "live" | "simulated";
  txHash: string;
  policyId?: string;
  assetNameHex?: string;
};

export function buildAnchorMetadata(p: AnchorPayload) {
  const meta: Record<string, unknown> = {
    app: "TeaTrace",
    v: 1,
    batch: p.batch,
    seq: p.seq,
    type: p.type,
    hash: p.hash,
    prev: p.prev,
  };
  if (p.priv) meta.priv = p.priv;
  return meta;
}

/** Anchor one event (and optionally mint the batch passport NFT) in a single transaction. */
export async function anchorOnChain(payload: AnchorPayload, mint?: MintPayload): Promise<AnchorResult> {
  const cfg = chainConfig();
  if (cfg.mode !== "live" || globalThis.__teatraceSimulateWrites) {
    return { mode: "simulated", txHash: sha256Hex(`simulated:${payload.hash}`) };
  }

  return enqueue(async () => {
    const { wallet, provider, address, forgingScript, policyId } = await walletCtx();
    const spent = spentSet();
    const utxos: UTxO[] = (await wallet.getUtxos()).filter((u) => !spent.has(`${u.input.txHash}#${u.input.outputIndex}`));
    if (utxos.length === 0) {
      throw new Error("Anchor wallet has no free UTxOs. Fund it from the testnet faucet or wait for pending transactions to confirm.");
    }

    const txb = new MeshTxBuilder({ fetcher: provider, verbose: false });
    txb.metadataValue(METADATA_LABEL, buildAnchorMetadata(payload));

    let assetNameHex: string | undefined;
    if (mint) {
      assetNameHex = stringToHex(mint.assetName);
      txb
        .mint("1", policyId, assetNameHex)
        .mintingScript(forgingScript)
        .metadataValue(721, {
          [policyId]: {
            [mint.assetName]: {
              name: mint.name,
              image: chunk64(mint.imageUrl),
              mediaType: "image/svg+xml",
              description: chunk64(`Digital passport for ${mint.product} from ${mint.region}, Sri Lanka`),
              product: mint.product,
              region: mint.region,
              quantity_kg: String(mint.quantityKg),
              verify: chunk64(mint.verifyUrl),
            },
          },
          version: "1.0",
        })
        .txOut(address, [
          { unit: "lovelace", quantity: "1500000" },
          { unit: policyId + assetNameHex, quantity: "1" },
        ]);
    }

    const unsigned = await txb.changeAddress(address).selectUtxosFrom(utxos).complete();
    const signed = await wallet.signTx(unsigned);
    const txHash = await wallet.submitTx(signed);

    // Remember which inputs this tx consumed for ~3 minutes.
    const body = txb.meshTxBuilderBody;
    for (const input of body.inputs) {
      spent.set(`${input.txIn.txHash}#${input.txIn.txIndex}`, Date.now() + 3 * 60_000);
    }
    return { mode: "live" as const, txHash, policyId: mint ? policyId : undefined, assetNameHex };
  });
}

// ---------------------------------------------------------------------------
// Reading the chain (used by the public verify page)
// ---------------------------------------------------------------------------

export type OnChainTx = {
  found: boolean;
  confirmed: boolean;
  blockHeight?: number;
  blockTime?: string;
  metadata?: Record<string, unknown>;
  error?: string;
};

async function bf<T>(pathName: string, cfg: ChainConfig): Promise<{ status: number; body: T | null }> {
  const res = await fetch(`${blockfrostBase(cfg.network)}${pathName}`, {
    headers: { project_id: cfg.blockfrostId },
    next: { revalidate: 30 },
  });
  if (!res.ok) return { status: res.status, body: null };
  return { status: res.status, body: (await res.json()) as T };
}

export async function readOnChain(txHash: string): Promise<OnChainTx> {
  const cfg = chainConfig();
  if (!cfg.blockfrostId) return { found: false, confirmed: false, error: "No Blockfrost key configured" };
  try {
    const tx = await bf<{ block_height: number; block_time: number }>(`/txs/${txHash}`, cfg);
    if (tx.status === 404) return { found: false, confirmed: false };
    if (!tx.body) return { found: false, confirmed: false, error: `Blockfrost HTTP ${tx.status}` };
    const meta = await bf<{ label: string; json_metadata: Record<string, unknown> }[]>(`/txs/${txHash}/metadata`, cfg);
    const entry = meta.body?.find((m) => m.label === String(METADATA_LABEL));
    return {
      found: true,
      confirmed: true,
      blockHeight: tx.body.block_height,
      blockTime: new Date(tx.body.block_time * 1000).toISOString(),
      metadata: entry?.json_metadata,
    };
  } catch (err) {
    return { found: false, confirmed: false, error: (err as Error).message };
  }
}

export async function walletOverview(): Promise<{ mode: "live" | "simulated"; network: Network; address?: string; ada?: number; utxos?: number; policyId?: string; error?: string }> {
  const cfg = chainConfig();
  if (cfg.mode !== "live") return { mode: "simulated", network: cfg.network };
  try {
    const { wallet, address, policyId } = await walletCtx();
    const utxos = await wallet.getUtxos();
    const lovelace = utxos.reduce((sum, u) => sum + BigInt(u.output.amount.find((a) => a.unit === "lovelace")?.quantity ?? "0"), BigInt(0));
    return { mode: "live", network: cfg.network, address, ada: Number(lovelace) / 1_000_000, utxos: utxos.length, policyId };
  } catch (err) {
    return { mode: "live", network: cfg.network, error: (err as Error).message };
  }
}
