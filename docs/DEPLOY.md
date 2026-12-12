# Deploying TeaTrace

TeaTrace is one Docker container. The SQLite database lives in `/data`. With a persistent volume on `/data` data survives restarts. Without one (free hosts) the database starts fresh on every restart, and `SEED_DEMO` loads the demo supply chain again, which is fine for a demo.

Vercel and other serverless hosts are not a good fit, because they have no persistent disk for SQLite.

## Environment variables

| Variable | Required | Example | Notes |
| --- | --- | --- | --- |
| `SESSION_SECRET` | Yes | 64 random characters | Signs login cookies. Generate with `openssl rand -hex 32`. |
| `APP_URL` | Recommended | `https://teatrace.up.railway.app` | Public URL written into QR codes and NFT metadata. Detected automatically on Railway and Render if empty. |
| `TEATRACE_DB` | Set in image | `/data/teatrace.db` | Database path. Keep it under the mounted volume. |
| `SEED_DEMO` | Optional | `true` or `simulated` | Loads the demo supply chain when the database is empty. `simulated` loads it without sending Cardano transactions (use on hosts without a persistent disk, so restarts don't spend test ADA). |
| `CARDANO_NETWORK` | Optional | `preprod` | `preprod` (default) or `preview`. |
| `BLOCKFROST_PROJECT_ID` | For live chain | `preprodAbC...` | Leave empty for demo mode. |
| `ANCHOR_WALLET_MNEMONIC` | For live chain | 24 words | Testnet wallet only. Store it only as a secret in the host, never in git. |

## Option A: Render free (no cost, no card)

Render's free web services run Docker images, sleep after 15 minutes without traffic (about a minute to wake up) and have 750 free hours a month. They have **no persistent disk**, so data recorded during a session is lost when the service sleeps or redeploys, and the demo data is loaded again on wake-up.

1. Push the code to GitHub.
2. On https://render.com sign in with GitHub, then **New → Blueprint →** pick the repo. Render reads `render.yaml` (free plan, `SEED_DEMO=simulated`, generated `SESSION_SECRET`).
3. When asked for `BLOCKFROST_PROJECT_ID` and `ANCHOR_WALLET_MNEMONIC`, leave them empty for demo mode, or fill them in for live Cardano.
4. Wait for the deploy, then open `https://<name>.onrender.com/api/health`.
5. Before a demo or judging, open the site once a minute or two early so it is awake.

`APP_URL` is detected from Render automatically, so QR codes point at the right domain.

To keep data permanently, change `plan: free` to `plan: starter` in `render.yaml` and add a disk:

```yaml
    disk:
      name: teatrace-data
      mountPath: /data
      sizeGB: 1
```

## Option B: Railway (paid after the trial)

1. Push the code to GitHub.
2. On https://railway.com: **New Project → Deploy from GitHub repo →** pick the repo. Railway finds `railway.json` and builds the `Dockerfile`.
3. In the service, open **Settings → Volumes → Add volume** and set the mount path to **`/data`**.
4. Open **Variables** and add `SESSION_SECRET`, `SEED_DEMO=true`, and (for live Cardano) `BLOCKFROST_PROJECT_ID` and `ANCHOR_WALLET_MNEMONIC`.
5. Open **Settings → Networking → Generate domain**. `APP_URL` is picked up from Railway automatically.
6. Redeploy. Check `https://<your-domain>/api/health`. It should show `"ok":true` and the Cardano mode.

Every push to `main` redeploys automatically.

## Option C: Any server with Docker

```bash
docker build -t teatrace .
docker run -d --name teatrace -p 80:3000 \
  -v teatrace-data:/data \
  -e SESSION_SECRET="$(openssl rand -hex 32)" \
  -e APP_URL="http://<server-ip>" \
  -e SEED_DEMO=true \
  --restart unless-stopped \
  teatrace
```

The CI pipeline also publishes a ready-made image to GitHub Container Registry on every push to `main`:

```bash
docker pull ghcr.io/coinceylon/teatrace:latest
```

(The package may need to be made public, or the server logged in with `docker login ghcr.io`, in the GitHub org's **Packages** settings.)

## Going live on Cardano after deploying

1. Create a wallet locally with `npm run wallet:new`, fund it from the Preprod faucet and run `npm run wallet:split` (see the README).
2. Add `BLOCKFROST_PROJECT_ID` and `ANCHOR_WALLET_MNEMONIC` to the host's variables and redeploy.
3. New steps are anchored live. To also anchor the seeded demo steps, sign in to the dashboard and press **Anchor now** (it anchors up to 10 steps per press; press again until all are done).

To start fresh, delete the volume (or the `teatrace.db` file in it) and redeploy with `SEED_DEMO=true`.

## CI pipeline

`.github/workflows/ci.yml` runs on every push and pull request:

1. **Lint, typecheck and test:** `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`
2. **Production build:** `npm run build`, then starts the standalone server with demo data and checks `/api/health`, `/verify/TT-2026-0001` and the JSON API.
3. **Docker image builds:** builds the `Dockerfile` (no push).

`.github/workflows/docker-publish.yml` pushes the image to `ghcr.io/<owner>/<repo>` on pushes to `main` and on `v*` tags.
