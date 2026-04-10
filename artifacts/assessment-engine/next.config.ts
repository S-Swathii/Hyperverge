import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverComponentsExternalPackages: ["@workspace/db", "@workspace/integrations-openai-ai-server"],
  },
};

export default nextConfig;
