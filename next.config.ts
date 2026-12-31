import type { NextConfig } from "next";

// Set only by the GitHub Pages deploy workflow — local `next dev`/`next build` stay unprefixed.
const basePath = process.env.GITHUB_PAGES === "true" ? "/snomnom-dex" : undefined;

const nextConfig: NextConfig = {
  // GitHub Pages only serves static files — no server for SSR or on-demand image optimization.
  output: "export",
  basePath,
  // The round N in the corner while developing.
  devIndicators: false,
  // For fetch(), which unlike <Link> doesn't add basePath by itself.
  env: { NEXT_PUBLIC_BASE_PATH: basePath ?? "" },
  images: {
    // Static export can't run the image-optimization server; browsers fetch originals directly.
    unoptimized: true,
    remotePatterns: [
      {
        // Single wildcard covers all GitHub raw content repos
        protocol: "https",
        hostname: "raw.githubusercontent.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "static.dotgg.gg",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "images.pokemontcg.io",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "images.scrydex.com",
        pathname: "/**",
      },

      {
        protocol: "https",
        hostname: "assets.tcgdex.net",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "s3.pokeos.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "limitlesstcg.nyc3.cdn.digitaloceanspaces.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "static.tcgcollector.com",
        pathname: "/**",
      },
      {
        // Bulbapedia official-artwork fallback for named trainers with no TCG/Pocket card.
        protocol: "https",
        hostname: "archives.bulbagarden.net",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
