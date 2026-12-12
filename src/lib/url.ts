/**
 * Public base URL of this deployment, used in QR codes and NFT metadata.
 *
 * Read at runtime (not inlined at build time), so one Docker image works anywhere:
 *   APP_URL                -> explicit setting (recommended)
 *   NEXT_PUBLIC_APP_URL    -> older name, still supported
 *   RAILWAY_PUBLIC_DOMAIN  -> set automatically by Railway
 *   RENDER_EXTERNAL_URL    -> set automatically by Render
 */
export function baseUrl(): string {
  const env = process.env;
  const legacyKey = "NEXT_PUBLIC_APP_URL";
  const explicit = env.APP_URL || env[legacyKey];
  if (explicit) return explicit.replace(/\/+$/, "");
  if (env.RAILWAY_PUBLIC_DOMAIN) return `https://${env.RAILWAY_PUBLIC_DOMAIN}`;
  if (env.RENDER_EXTERNAL_URL) return env.RENDER_EXTERNAL_URL.replace(/\/+$/, "");
  return "http://localhost:3000";
}

/** Absolute URL for links that leave the app (QR codes, NFT metadata). */
export function appUrl(path = "/"): string {
  return `${baseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}
