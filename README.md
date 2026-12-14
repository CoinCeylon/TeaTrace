# TeaTrace

[![CI](https://github.com/CoinCeylon/TeaTrace/actions/workflows/ci.yml/badge.svg)](https://github.com/CoinCeylon/TeaTrace/actions/workflows/ci.yml)

**Proof of origin for Ceylon tea and spices, anchored on Cardano.**

TeaTrace gives every batch of tea or spice a tamper-proof digital passport, from the estate where it was plucked to the importer's warehouse abroad. Every business that touches the batch (grower, factory, lab, exporter, buyer) records its step. Each step is fingerprinted, chained to the step before it and written to the Cardano blockchain. A buyer or shopper scans the QR code on the pack and sees the full journey, checked live against the chain, with no app and no login.

> UniHack 2026 · Theme: Blockchain for Real-World Adoption · Built on Cardano (Preprod testnet)

| | |
| --- | --- |
| **Run the demo** | 2 minutes on any laptop: `npm install && npm run seed:demo && npm run dev`, then open http://localhost:3000 (or use [Docker](#run-with-docker)) |
| **Demo video** | [Watch the 2-minute demo (Google Drive)](https://drive.google.com/drive/folders/1SstG1bAL4OoELuPKINFhFGzsg139kERb?usp=sharing) |
| **Team** | Kamith Samaraweera, Dulsara Nimhan, Dileepa Nayanajith, Esandu Liyanarachchi |
| **Try it fast** | Open the app → **Try the live demo** → pick any account (password `demo1234`), or open `/verify/TT-2026-0001` |

| Public verify page (mobile) | Flagged batch | Exporter dashboard |
| --- | --- | --- |
| ![Verify](docs/screenshots/verify-mobile.png) | ![Flagged](docs/screenshots/verify-flagged.png) | ![Dashboard](docs/screenshots/dashboard.png) |

---

## The problem

"Pure Ceylon" is a premium label, and it is easy to fake. Cheaper non-origin tea and cassia get blended into Ceylon product after it leaves the estate, and certificates are paper or PDFs that buyers can't check quickly. Honest growers and exporters can't prove their quality to the final buyer, so they lose the premium.

## What TeaTrace does

- **Batch passport.** When a grower registers a harvest, TeaTrace mints a one-of-one **CIP-25 NFT** for the batch under a single TeaTrace issuer policy.
- **Every hand-over is recorded.** Factory, lab, exporter and buyer each record their step (receive, process, grade, lab test, certify, pack, ship, deliver). Only the current custodian can record the next step.
- **Tamper-evident hash chain.** Each step is hashed (SHA-256 over canonical JSON) and includes the previous step's hash. The hash is written to Cardano as **transaction metadata under label `7474`**.
- **Automatic fraud checks.** A *mass-balance* check flags a batch whose weight goes up between stages (a classic sign of blending). Lab results, certificates and flags raised by any party feed a **trust score**.
- **Sealed commercial data.** Prices and bills of lading are never public. Only a salted commitment goes on-chain, so a party can later prove the value to a bank or customs officer without publishing it. (This is the part designed to move to **Midnight**, see the roadmap.)
- **Public verification.** The QR code opens `/verify/<code>`: verdict, trust score, journey map, every step with its proof and a link to the Cardano explorer. There is also a public JSON API at `/api/verify/<code>` for importers' systems.

## How TeaTrace meets the judging criteria

| Criterion | Where to look |
| --- | --- |
| **Viability & Adoption** | Real users (growers, factories, exporters, labs, overseas buyers), a clear payer (exporters per batch, importers via API), free and wallet-free for smallholders, and a one-shipment pilot path. See [docs/PITCH.md](docs/PITCH.md). |
| **Technical Execution** | Hash-chained events anchored as Cardano metadata (label `7474`), CIP-25 batch passport NFTs minted with Mesh, live verification against Blockfrost, sealed price commitments, custody rules, unit tests, CI and Docker. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). |
| **Innovation** | Mass-balance fraud detection, tamper detection a buyer can see, and private commercial data that can be proven later without being published (Midnight-ready). |
| **Pitch & Demo** | Mobile verify page, one-click demo accounts, a fraud batch and a live tamper demo. See [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md). |

## Tech stack

| Layer | Choice |
| --- | --- |
| App | Next.js 15 (App Router, server actions), React 19, TypeScript |
| UI | Tailwind CSS v4, lucide icons |
| Data | SQLite via better-sqlite3 (file in `data/`) |
| Cardano | Mesh SDK (`@meshsdk/core`) for wallet, tx building, minting; Blockfrost for chain access |
| QR | `qrcode` (SVG for screen, PNG for print) |
| Tests | Node test runner via `tsx` |

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the data model, the hash chain and the on-chain format.

---

## Quick start (demo mode, 2 minutes)

Requirements: **Node.js 20.9+** (22 recommended) and npm.

```bash
npm install
npm run seed:demo        # loads a demo supply chain, no blockchain needed
npm run dev              # http://localhost:3000
```

Open http://localhost:3000, click **Try the live demo**, and pick any demo account (password for all: `demo1234`).

In demo mode everything works the same, but fingerprints are only computed locally (badges say "Fingerprinted (demo)").

## Going live on Cardano Preprod

1. **Get a Blockfrost key.** Sign up at https://blockfrost.io and create a project for **Cardano preprod**.
2. **Create the anchoring wallet.**
   ```bash
   npm run wallet:new
   ```
   This prints a 24-word mnemonic, the wallet address and the TeaTrace policy id.
3. **Configure.** Copy `.env.example` to `.env.local` and fill in:
   ```env
   APP_URL=http://<your-LAN-IP>:3000              # so phones can open QR links
   SESSION_SECRET=<any long random string>
   CARDANO_NETWORK=preprod
   BLOCKFROST_PROJECT_ID=preprodXXXXXXXX
   ANCHOR_WALLET_MNEMONIC="word1 word2 ... word24"
   ```
   `.env.local` is git-ignored. **Never commit a mnemonic. Testnet funds only.**
4. **Fund the wallet** with test ADA from the Cardano testnet faucet (choose Preprod): https://docs.cardano.org/cardano-testnets/tools/faucet
5. **Split funds into several UTxOs** so many steps can be anchored back to back without waiting for confirmations:
   ```bash
   npm run wallet:split          # 10 x 20 ADA
   ```
6. **Seed and anchor.**
   ```bash
   npm run seed                  # demo data, anchored live (takes a minute or two)
   npm run anchor                # re-run any time to anchor pending/failed steps
   npm run dev
   ```

The dashboard's Cardano card shows network, balance and UTxO count. Every step's proof links to `preprod.cardanoscan.io`, where the metadata tab shows the label `7474` payload.

## Run with Docker

```bash
docker build -t teatrace .
docker run -p 3000:3000 -v teatrace-data:/data -e SEED_DEMO=true -e SESSION_SECRET=change-me teatrace
```

The database lives in the `/data` volume. `SEED_DEMO=true` loads the demo supply chain the first time the database is empty.

## Deploy

TeaTrace deploys as a single Docker container with a persistent volume for SQLite. Ready-made configs are included for **Render's free tier** (`render.yaml`) and **Railway** (`railway.json`). Step-by-step instructions and every environment variable are in [docs/DEPLOY.md](docs/DEPLOY.md).

GitHub Actions runs lint, typecheck, tests, a production build with a smoke test, and a Docker build on every push and pull request, and publishes the image to GitHub Container Registry from `main`.

## Demo accounts

| Role | Email | Business |
| --- | --- | --- |
| Grower | `estate@teatrace.demo` | Ella Ridge Estate, Nuwara Eliya |
| Grower | `uva@teatrace.demo` | Badulla Highlands Smallholders |
| Grower | `cinnamon@teatrace.demo` | Ruhuna Cinnamon Growers' Society |
| Factory | `factory@teatrace.demo` | Mistwood Tea Factory |
| Factory | `spices@teatrace.demo` | Southern Spice Processors |
| Exporter | `exporter@teatrace.demo` | Lanka Leaf Exports |
| Buyer | `buyer@teatrace.demo` | Teehaus Nord GmbH, Hamburg |
| Buyer | `osaka@teatrace.demo` | Kansai Spice Trading, Osaka |
| Auditor | `auditor@teatrace.demo` | Island Quality Labs |

All passwords: `demo1234`. All businesses are fictional.

Seeded batches:

- `TT-2026-0001` Ceylon Black Tea, full journey to Hamburg, certified and lab tested (score 100).
- `TT-2026-0002` Ceylon Cinnamon, shipped and at sea to Osaka.
- `TT-2026-0003` Uva black tea where the packed weight jumps from 205 kg to 300 kg. Mass-balance check fails and the auditor flags it.
- `TT-2026-0004` White tea, just harvested, for continuing the story live on stage.

## Demo script

A 3-minute walkthrough for the video and the finale is in [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md). It includes the **tamper demo**:

```bash
npm run demo:tamper -- TT-2026-0001          # edits the DB behind the app's back
# refresh /verify/TT-2026-0001 -> "Record was altered", trust score 0
npm run demo:tamper -- TT-2026-0001 --undo
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on all interfaces (phones on the same Wi-Fi can scan QR codes) |
| `npm run build && npm start` | Production build and server |
| `npm run seed:demo` | Reset DB and load demo data without touching the chain |
| `npm run seed` | Reset DB and load demo data using the configured chain (live if set) |
| `npm run anchor` | Anchor every pending, failed or demo-mode step to Cardano |
| `npm run wallet:new` | Generate a testnet anchoring wallet |
| `npm run wallet:split` | Split wallet funds into many UTxOs |
| `npm run demo:tamper` | Simulate a dishonest DB edit (and `--undo`) |
| `npm test` | Unit tests |
| `npm run typecheck` / `npm run lint` | Static checks |

## Project structure

```
src/
  app/
    page.tsx                  landing page
    login/                    sign-in with one-click demo accounts
    dashboard/                role-aware dashboard
    batches/new/              register a harvest (mints the passport)
    batches/[code]/           batch workspace: record steps, QR, trust checks
    batches/[code]/label/     printable A4 sheet of QR labels
    verify/[code]/            PUBLIC batch passport page
    api/verify/[code]/        PUBLIC JSON verification API
    api/batches/[code]/qr     QR as SVG / PNG
    api/batches/[code]/passport.svg   NFT artwork
    actions.ts                server actions
  lib/
    domain.ts                 roles, products, events and their fields (config)
    batches.ts                custody rules, recording, anchoring, verification
    cardano.ts                Mesh + Blockfrost: anchor, mint, read metadata
    hash.ts                   canonical JSON, hash chain, sealed commitments
    auth.ts, db.ts, qr.ts     sessions, SQLite schema, QR generation
scripts/                      seed, anchor, wallet tools, tamper demo
tests/                        unit tests
docs/                         architecture, deploy guide, demo script, pitch notes, roadmap
.github/workflows/            CI and Docker image publishing
Dockerfile, railway.json, render.yaml   deployment
```

## Further reading

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) – data model, hash chain, on-chain format, trust score
- [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) – 3-minute demo
- [docs/PITCH.md](docs/PITCH.md) – users, who pays, pilot path (Viability & Adoption)
- [docs/DEPLOY.md](docs/DEPLOY.md) – Docker, Railway, Render and the CI pipeline
- [docs/ROADMAP.md](docs/ROADMAP.md) – what is left before 14 Dec and after

## License

Apache License 2.0. See [LICENSE](LICENSE).
