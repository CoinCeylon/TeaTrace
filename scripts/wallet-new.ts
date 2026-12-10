/**
 * Generates a fresh TESTNET wallet for anchoring.
 * Put the words in .env.local as ANCHOR_WALLET_MNEMONIC (never commit them),
 * then fund the address from https://docs.cardano.org/cardano-testnets/tools/faucet
 */
import { ForgeScript, MeshWallet, resolveScriptHash } from "@meshsdk/core";

async function main() {
  const words = MeshWallet.brew() as string[];
  const wallet = new MeshWallet({ networkId: 0, key: { type: "mnemonic", words } });
  await wallet.init();
  const address = await wallet.getChangeAddress();
  console.log("\nTestnet anchoring wallet created.\n");
  console.log(`ANCHOR_WALLET_MNEMONIC="${words.join(" ")}"\n`);
  console.log(`Address:   ${address}`);
  console.log(`Policy id: ${resolveScriptHash(ForgeScript.withOneSignature(address))}  (TeaTrace batch passports)\n`);
  console.log("Next: add the line above to .env.local, then request test ADA for the address from the Cardano faucet (Preprod).");
}

main();
