import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the root to this folder. A stray lockfile in a parent folder otherwise
  // makes Next treat that parent as the project and scan all of it.
  turbopack: { root: __dirname },
  outputFileTracingRoot: __dirname,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
};

export default nextConfig;
