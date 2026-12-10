# Pitch notes (Viability & Adoption)

Judging weights: Viability & Adoption 30%, Technical Execution 25%, Pitch & Demo 25%, Innovation 20%. These notes map to them.

## One line

TeaTrace is a tamper-proof passport for every batch of Ceylon tea and spice, anchored on Cardano, that a buyer verifies by scanning a QR code.

## Users

| User | Pain today | What they get |
| --- | --- | --- |
| **Exporters** (primary customer) | Buyers in the EU and Japan ask for traceability and due-diligence evidence; proving origin takes paperwork and re-testing | A shareable, verifiable record per shipment; flags problems before the container leaves |
| **Importers / brands** | Can't check "Pure Ceylon" claims or certificates quickly | Public verify page + JSON API to plug into their own systems and packaging |
| **Estates, smallholders, spice societies** | Can't prove quality to the final buyer, so they don't capture the premium | Free recording from a phone; their name travels with the product |
| **Factories and labs** | Their quality work is invisible downstream | Signed steps with lab results and certificates attached |
| **Consumers** | Can't tell genuine Ceylon from blends | Scan, see the journey, see a trust score |

## Who pays

- **Exporters:** per-batch fee. The cost should be a fraction of one re-test or one rejected shipment. On-chain cost per step is well under 1 ADA.
- **Importers / brands:** subscription for the verification API, branded consumer pages and alerts.
- **Growers:** free, because their participation is what makes the data valuable.
- Later: industry bodies and certification schemes, for origin-protection dashboards.

(Final prices are open. Validate them in pilot conversations.)

## Why blockchain, and why Cardano

- Several companies that don't fully trust each other share one record. No single company, including TeaTrace, can quietly rewrite it.
- Low, predictable fees make one transaction per step affordable.
- Native tokens: each batch gets a CIP-25 passport NFT without a smart contract.
- Transaction metadata is publicly readable on any explorer, so verification does not depend on TeaTrace staying online.
- Midnight (roadmap) fits the private part: proving facts about prices or contracts without revealing them.

## What makes it more than "a QR code to a database"

1. **Hash chain + on-chain fingerprints:** edits after the fact are detected (live tamper demo).
2. **Mass-balance fraud check:** catches blending, the actual fraud in tea and cinnamon.
3. **Sealed commercial data:** businesses share proof without sharing prices.
4. **No wallet needed** for growers: the server wallet pays the fees, so smallholders can use it.

## Pilot path

1. One estate or smallholder society + one factory + one exporter + one overseas buyer.
2. Track one real shipment end to end on Cardano.
3. Measure: time to answer a buyer's due-diligence request, number of manual documents replaced, buyer willingness to pay.
4. Then extend to spices (cinnamon has a GI to protect), and to more exporters.

## Risks and answers

- *Garbage in, garbage out:* the chain proves who said what and when, not that it's true. Answer: signed steps by named businesses, cross-checks (mass balance), independent lab/auditor role, and flags that every buyer can see.
- *Label copying:* a copied QR shows the real batch. Answer: scan counts and first-scan date are shown; roadmap adds per-pack serial QR / NFC tags.
- *Adoption by small growers:* free, phone-first, no wallet, Sinhala and Tamil UI on the roadmap.
