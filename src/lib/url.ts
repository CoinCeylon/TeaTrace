/** Absolute URL for links that leave the app (QR codes, NFT metadata). */
export function appUrl(path = "/"): string {
  const base = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}
