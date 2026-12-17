import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
  },
};

export default nextConfig;
