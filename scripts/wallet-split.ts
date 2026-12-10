/**
 * Splits the anchoring wallet's funds into many small UTxOs so several events can be
 * anchored back to back without waiting for each transaction to confirm.
 *
 *   npm run wallet:split            -> 10 outputs of 20 ADA
 *   npm run wallet:split -- 15 10   -> 15 outputs of 10 ADA
 */
import "./_env";
import { BlockfrostProvider, MeshTxBuilder, MeshWallet } from "@meshsdk/core";
import { chainConfig, explorerTxUrl } from "../src/lib/cardano";

async function main() {
  const cfg = chainConfig();
  if (cfg.mode !== "live") throw new Error("Set BLOCKFROST_PROJECT_ID and ANCHOR_WALLET_MNEMONIC in .env.local first");
  const [count = "10", ada = "20"] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const provider = new BlockfrostProvider(cfg.blockfrostId);
  const wallet = new MeshWallet({ networkId: 0, fetcher: provider, submitter: provider, key: { type: "mnemonic", words: cfg.mnemonic } });
  await wallet.init();
  const address = await wallet.getChangeAddress();
  const utxos = await wallet.getUtxos();
  const txb = new MeshTxBuilder({ fetcher: provider });
  for (let i = 0; i < Number(count); i++) txb.txOut(address, [{ unit: "lovelace", quantity: String(Number(ada) * 1_000_000) }]);
  const unsigned = await txb.changeAddress(address).selectUtxosFrom(utxos).complete();
  const txHash = await wallet.submitTx(await wallet.signTx(unsigned));
  console.log(`Split into ${count} x ${ada} ADA: ${explorerTxUrl(txHash, cfg.network)}`);
}

main().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});
