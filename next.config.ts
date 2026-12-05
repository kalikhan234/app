import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: false,
  },
  reactStrictMode: false,
  // The certificate engine uses the native canvas binary; keep it out of the
  // webpack bundle so the .node addon is loaded by Node at runtime instead.
  serverExternalPackages: ["@napi-rs/canvas"],
  webpack: (config, { dev }) => {
    if (dev) {
      config.watchOptions = {
        ignored: ["**/*"],
      };
    }
    return config;
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
