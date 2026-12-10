import { getBatchByCode } from "@/lib/batches";
import { qrPng, qrSvg } from "@/lib/qr";

export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const batch = getBatchByCode(code);
  if (!batch) return new Response("Not found", { status: 404 });
  const format = new URL(req.url).searchParams.get("format") ?? "svg";
  const download = new URL(req.url).searchParams.has("download");
  const disposition: Record<string, string> = download ? { "Content-Disposition": `attachment; filename="${batch.code}-qr.${format === "png" ? "png" : "svg"}"` } : {};
  if (format === "png") {
    const png = await qrPng(batch.code);
    return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600", ...disposition } });
  }
  return new Response(await qrSvg(batch.code), { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=3600", ...disposition } });
}
