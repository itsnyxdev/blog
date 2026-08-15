import type { NextConfig } from "next";
import nextra from "nextra";

const withNextra = nextra({
  // Posts live flat in `content/` but are served under `/posts`, so `app/page.tsx`
  // can stay a plain React listing page instead of an MDX file.
  contentDirBasePath: "/posts",
  readingTime: true,
  search: false,
});

const nextConfig: NextConfig = {};

export default withNextra(nextConfig);
