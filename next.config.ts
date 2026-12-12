import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // PGlite (the local development database) loads its WebAssembly from disk.
  serverExternalPackages: ["@electric-sql/pglite"],
  partialPrefetching: true,
  turbopack: {
    rules: {
      // `import src from "./photo.avif?url"` gives the hashed file's URL and
      // skips Next's image import, which can't read AVIF and warns on every
      // build. Use it for <Image fill unoptimized>, which needs no dimensions.
      "*.avif": {
        condition: { query: "?url" },
        type: "asset",
      },
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
