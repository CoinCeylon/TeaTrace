# Architecture

## Overview

```
 Grower ─┐                                     ┌─> Buyer / shopper scans QR
 Factory ─┤   Next.js app (server actions)     │     /verify/<code>  (public)
 Lab ─────┼─> custody rules + hash chain ──────┤     /api/verify/<code> (JSON)
 Exporter ┤        │            │              │
 Buyer ───┘     SQLite       Mesh SDK ──> Blockfrost ──> Cardano Preprod
                (full data)  (sign + submit)          (fingerprints, NFT)
```

- **Off-chain (SQLite):** full event data, sealed fields, users, scans.
- **On-chain (Cardano):** one transaction per step with a small metadata record, plus a one-of-one NFT per batch.
- **Verification** recomputes every hash from the off-chain data and compares it with the hash chain and with the Cardano metadata.

## Data model

| Table | Purpose |
| --- | --- |
| `actors` | Businesses that use the app: role (`farm`, `factory`, `exporter`, `buyer`, `auditor`), org, location, password hash |
| `batches` | One per harvest lot: code `TT-YYYY-NNNN`, product, region, quantity, current holder, status, NFT policy id and asset name |
| `events` | Steps of a batch: `seq`, type, actor, recipient, public data, sealed data + salt + commitment, `prev_hash`, `hash`, anchoring status, tx hash, block height |
| `scans` | Every public verification (hashed visitor id) |

Event types and their form fields live in `src/lib/domain.ts`. Adding a stage is a config change.

## Hash chain

For each step:

```
hash = sha256( canonicalJson({
  v: 1, batchCode, seq, type,
  actor: <org name>, toActor: <org name or null>,
  location, notes, data: <public fields>,
  privateCommit: <commitment or null>,
  occurredAt, prevHash
}) )
```

`prevHash` of step 1 is 64 zeros. Canonical JSON sorts keys recursively, so anyone can recompute the hash from the public JSON API.

**Sealed fields** (price, bill of lading): `commit = sha256(salt + ":" + canonicalJson(sealedFields))`. Only `commit` is public and part of the hash. A party who knows the salt can reveal the values to a third party, who checks them against the chain.

## On-chain format

Every step is one Cardano transaction from the TeaTrace issuer wallet back to itself, carrying:

```json
{
  "7474": {
    "app": "TeaTrace",
    "v": 1,
    "batch": "TT-2026-0001",
    "seq": 3,
    "type": "PROCESSED",
    "hash": "<64 hex>",
    "prev": "<64 hex>",
    "priv": "<64 hex, only if sealed fields exist>"
  }
}
```

The first step of a batch also mints a CIP-25 NFT (label `721`) named after the batch code, under a native-script policy that requires the issuer key (`ForgeScript.withOneSignature`). Every TeaTrace passport therefore shares one policy id, which buyers can check.

Cost: roughly 0.17 to 0.2 tADA per step, about 1.5 tADA locked with each NFT.

### Anchoring reliability

- Chain writes are serialised in-process. Inputs used by a just-submitted transaction are excluded for 3 minutes, so steps can be anchored back to back if the wallet has several UTxOs (`npm run wallet:split`).
- If anchoring fails, the step is still saved with status `failed`. The dashboard and `npm run anchor` retry it.
- Status moves `pending → submitted → confirmed`. Confirmation is detected lazily when the verify page reads the transaction from Blockfrost.

## Verification and trust score

`verifyBatch()` in `src/lib/batches.ts`:

1. **Integrity:** recompute each hash, check it equals the stored hash and that `prev_hash` links to the previous step. Any mismatch → verdict `tampered`, score 0.
2. **Chain match (live mode):** read each transaction's label-7474 metadata from Blockfrost and compare its `hash` with the recomputed one.
3. **Business checks:** mass balance (weight may not rise more than 2% between weighed stages), certificate present, lab test present and passed, no open flags.

Score: starts at 100. Minus 35 for a mass-balance issue, 30 for an open flag, 30 for a failed lab test, 10 each for no certificate or no lab test, 5 per unanchored step (max 20). ≥80 authentic, ≥50 caution, otherwise warning.

## Security notes (MVP)

- Passwords: scrypt with per-user salt. Sessions: HMAC-signed, httpOnly cookies.
- The issuer wallet is server-side (custodial). Actors don't need wallets, which matters for smallholders. Roadmap: optional CIP-30 signing with Lace for exporters, so steps are signed by the actor's own key.
- Testnet only. Never commit `.env.local`.
