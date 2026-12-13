# What's left

## Must do before 14 Dec, 12:00 noon

- [x] Push this code to the official repo `CoinCeylon/TeaTrace` (Apache 2.0 license is already included).
- [ ] Create a Blockfrost Preprod project and an anchoring wallet (`npm run wallet:new`), fund it from the faucet, `npm run wallet:split`.
- [ ] Run `npm run seed` in live mode and check every step shows **On Cardano** on `/verify/TT-2026-0001`.
- [ ] Check one transaction and the batch NFT on preprod.cardanoscan.io (metadata label 7474).
- [ ] Test QR scanning from a phone on the same Wi-Fi (`APP_URL=http://<LAN-IP>:3000`).
- [ ] Record the 2 to 4 minute demo video (see `docs/DEMO_SCRIPT.md`) and link it in the README.
- [ ] Fill in the TODO rows at the top of the README (live demo URL, video link, team).
- [x] CI pipeline green on GitHub.
- [ ] Deploy on Render free (see `docs/DEPLOY.md`) and put the URL in the README.

## Nice to have for the finale (17 Dec)

- [ ] **Midnight integration** for sealed fields: a Compact contract that proves "price paid to the grower ≥ the agreed minimum" or "certificate is valid" without revealing the value. The app already stores a salted commitment per sealed field, which is the input such a proof needs. Hybrid Cardano + Midnight gets extra credit.
- [ ] **Lace wallet (CIP-30) signing** for exporters and buyers, so their steps are signed by their own keys and not only by the server wallet.
- [ ] **Sinhala and Tamil** UI for growers and factories.
- [ ] **Batch split and merge** (one harvest into several export lots, or blending declared openly) with mass balance across lots.
- [ ] **Per-pack serial QR codes** (child NFTs or serial numbers) to detect copied labels.
- [ ] Photo upload for harvest and lab reports (hash stored on-chain, file on IPFS).
- [ ] Map on the verify page.
- [ ] Printed pitch deck and one-page leaflet.

## Later (after the hackathon)

- Move from SQLite to Postgres; background job queue for anchoring.
- Aiken validator so only registered actors can append to a batch (on-chain custody).
- Integration with the tea auction / exporters' ERPs; webhooks for importers.
- Pilot with one exporter and one overseas buyer.
