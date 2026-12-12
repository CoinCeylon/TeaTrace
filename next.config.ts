import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Native / WASM heavy packages must stay on the Node.js side and not be bundled.
  serverExternalPackages: ["better-sqlite3", "@meshsdk/core"],
  poweredByHeader: false,
  // Self-contained server bundle for the Docker image.
  output: "standalone",
};

export default nextConfig;
