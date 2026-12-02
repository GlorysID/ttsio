import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  webpack(config, { dev }) {
    // Writes to the SQLite db, docs, and tool logs must not trigger a dev rebuild mid-request.
    if (dev) {
      config.watchOptions = {
        ...config.watchOptions,
        ignored: /(^|[\\/])(\.git|\.next|node_modules|prisma|docs|_prototype|\.playwright-mcp|\.superpowers)([\\/]|$)/,
      };
    }
    return config;
  },
};

export default nextConfig;
