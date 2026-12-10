import { getBatchByCode } from "@/lib/batches";
import { qrSvg } from "@/lib/qr";

/** Image used by the CIP-25 batch passport NFT (wallets show it). */
export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const batch = getBatchByCode(code);
  if (!batch) return new Response("Not found", { status: 404 });
  const qr = (await qrSvg(batch.code, { margin: 0, dark: "#143226" })).replace(/<\?xml[^>]*>/, "");
  const qrInner = qr.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  const viewBox = qr.match(/viewBox="([^"]+)"/)?.[1] ?? "0 0 33 33";
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#143226"/><stop offset="1" stop-color="#0a1f17"/></linearGradient></defs>
  <rect width="600" height="600" rx="36" fill="url(#g)"/>
  <circle cx="520" cy="60" r="180" fill="#d9ad45" opacity="0.10"/>
  <text x="48" y="78" font-family="Georgia, serif" font-size="30" fill="#ffffff" font-weight="600">Tea<tspan fill="#e5c56c">Trace</tspan></text>
  <text x="48" y="108" font-family="Helvetica, Arial, sans-serif" font-size="14" letter-spacing="3" fill="#8fbca2">BATCH PASSPORT</text>
  <text x="48" y="180" font-family="Georgia, serif" font-size="36" fill="#ffffff" font-weight="600">${esc(batch.product)}</text>
  <text x="48" y="215" font-family="Helvetica, Arial, sans-serif" font-size="18" fill="#dcebe1">${esc(batch.region)}, Sri Lanka · ${batch.quantity_kg} kg</text>
  <rect x="48" y="250" width="270" height="270" rx="20" fill="#ffffff"/>
  <svg x="63" y="265" width="240" height="240" viewBox="${viewBox}">${qrInner}</svg>
  <text x="350" y="300" font-family="Helvetica, Arial, sans-serif" font-size="13" letter-spacing="2" fill="#8fbca2">BATCH</text>
  <text x="350" y="330" font-family="Menlo, monospace" font-size="22" fill="#e5c56c">${esc(batch.code)}</text>
  <text x="350" y="380" font-family="Helvetica, Arial, sans-serif" font-size="13" letter-spacing="2" fill="#8fbca2">CATEGORY</text>
  <text x="350" y="408" font-family="Helvetica, Arial, sans-serif" font-size="20" fill="#ffffff">${batch.category === "tea" ? "Ceylon Tea" : "Ceylon Spice"}</text>
  <text x="350" y="458" font-family="Helvetica, Arial, sans-serif" font-size="13" letter-spacing="2" fill="#8fbca2">ANCHORED ON</text>
  <text x="350" y="486" font-family="Helvetica, Arial, sans-serif" font-size="20" fill="#ffffff">Cardano</text>
  <text x="48" y="560" font-family="Helvetica, Arial, sans-serif" font-size="14" fill="#8fbca2">Scan to verify origin and journey</text>
</svg>`;
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" } });
}
