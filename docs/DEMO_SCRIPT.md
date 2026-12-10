# Demo script (about 3 minutes)

Before recording: `npm run seed` (or `seed:demo`), `npm run dev`, set `NEXT_PUBLIC_APP_URL` to your laptop's LAN IP so a phone can scan the QR. Have a phone and two browser windows ready (one logged in, one private window for the public page).

## 0:00 – The hook (20 s)

> "Ceylon tea and cinnamon earn a premium because of where they come from. But once a sack leaves the estate, nobody abroad can prove it is really Ceylon. Cheaper leaf gets blended in, and the paper certificates can't stop it."

Show the landing page.

## 0:20 – Scan a real pack (40 s)

Hold up a printed label for `TT-2026-0001` and scan it with a phone (or open `/verify/TT-2026-0001`).

- Trust score 100, "Authentic Ceylon origin".
- Journey strip: Ella Ridge Estate → Mistwood Tea Factory → Lanka Leaf Exports → Teehaus Nord, Hamburg.
- Scroll to the timeline. Open **Show proof** on one step and click the Cardano transaction. Show the metadata tab with label `7474` and the same hash.

> "No app, no login. Every step is fingerprinted on Cardano, so not even we can change it."

## 1:00 – Record a step live (50 s)

Log in as **Ella Ridge Estate** (one click on the sign-in page).

- Open `TT-2026-0004` (white tea) → **Hand over** to Mistwood Tea Factory, enter a price. Point out the **sealed** price: only a fingerprint is public.
- Switch to **Mistwood Tea Factory** → **Receive** 59 kg → the step appears and anchors.
- Show the dashboard Cardano card (live balance) and the batch passport NFT on Cardanoscan.

## 1:50 – Catch the fraud (40 s)

Open `/verify/TT-2026-0003`.

- Trust score 15, "Issues found".
- **Mass balance:** 205 kg left the factory, 300 kg were packed. "Where did 95 kg come from?"
- The auditor flagged it, and every buyer sees that.

## 2:30 – Catch the cover-up (30 s)

In a terminal: `npm run demo:tamper -- TT-2026-0001` (changes the origin in the database, like a dishonest admin would).

Refresh the public page: **"Record was altered"**, score 0, the altered step shows a red badge, and its recomputed fingerprint no longer matches Cardano.

> "A normal database would never notice. TeaTrace does, because the original fingerprint lives on Cardano."

Run `npm run demo:tamper -- TT-2026-0001 --undo` afterwards.

## 3:00 – Close (15 s)

> "Growers record for free. Exporters pay a small fee per batch to win buyers who pay more for proof. Our pilot: one estate, one factory, one exporter and one EU buyer, one shipment, end to end on Cardano."
