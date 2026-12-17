import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the dev badge clear of the user menu in the sidebar's bottom-left corner.
  devIndicators: { position: "bottom-right" },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    serverActions: {
      // Bulk upload of up to 40 files (5 MB each) goes through one Server Action.
      bodySizeLimit: "50mb",
    },
    // proxy.ts runs on every page route and buffers the request body, cut at
    // 10 MB by default: without this, an upload over 10 MB arrives truncated.
    proxyClientMaxBodySize: "50mb",
  },
};

export default nextConfig;
