import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The UI runs only on this machine: no telemetry headers, no image service.
  poweredByHeader: false,
  images: { unoptimized: true },
};

export default nextConfig;
