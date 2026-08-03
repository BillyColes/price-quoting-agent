import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Business logo uploads (stored as data URLs) go through a Server Action;
    // default 1MB limit is too small for our 2MB logo cap plus multipart overhead.
    serverActions: {
      bodySizeLimit: "3mb",
    },
  },
};

export default nextConfig;
