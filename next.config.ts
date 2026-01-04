import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "utfs.io",
      },
    ],
  },
  webpack: (config) => {
    config.module.rules.push({
      test: /\.(md|txt|license|LICENSE)$/i,
      type: 'asset/source',
    });
    return config;
  },
};

export default nextConfig;
