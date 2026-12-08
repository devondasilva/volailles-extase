import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: { ignoreDuringBuilds: true },
  serverExternalPackages: ["postgres"],
  experimental: {
    // Photos envoyées depuis le tableau de bord (déjà réduites dans le navigateur)
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;
