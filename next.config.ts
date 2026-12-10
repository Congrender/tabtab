import type { NextConfig } from "next";

// BASE_PATH lets the same build run under a sub-path (e.g. a preview host).
const basePath = process.env.BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  // Optional: serve /_next assets from another prefix (preview host reserves top-level "_" names).
  ...(process.env.ASSET_PREFIX ? { assetPrefix: process.env.ASSET_PREFIX } : {}),
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
