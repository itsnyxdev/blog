import type { NextConfig } from "next";
import nextra from "nextra";

const withNextra = nextra({
  // Posts live flat in `content/` but are served under `/posts`, so `app/page.tsx`
  // can stay a plain React listing page instead of an MDX file.
  contentDirBasePath: "/posts",
  readingTime: true,
  search: false,
});

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com", pathname: "/**" }],
  },
  turbopack: {
    // Nextra force-adds `transpilePackages: ["shiki", "ts-morph"]` under
    // Turbopack (server/index.js:117), which pulls every `@shikijs/langs`
    // grammar into the server bundle — 9.76 MB of a 14.85 MB Worker, all of it
    // unreachable at runtime because highlighting happens at build time in the
    // MDX loader. The loader resolves `shiki` through Node, so this alias only
    // affects bundled code. Nextra merges this map (server/index.js:105).
    resolveAlias: {
      shiki: "./lib/shiki-runtime-stub.mjs",
    },
  },
};

export default withNextra(nextConfig);
