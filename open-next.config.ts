import { defineCloudflareConfig } from "@opennextjs/cloudflare";

/**
 * No overrides. Every route is prerendered — `/` is static and the post
 * catch-all is SSG via `generateStaticParams` — so there is nothing to
 * revalidate: no incremental cache (R2/KV), no tag cache, no queue.
 *
 * If ISR or on-demand revalidation ever appears, this is where the
 * `incrementalCache` / `queue` overrides go, and `wrangler.jsonc` then needs
 * the matching bindings plus the `WORKER_SELF_REFERENCE` service.
 *
 * `buildCommand` is left at its default (`next build`), which in Next 16 means
 * Turbopack. Override to `"next build --webpack"` here to bisect a suspected
 * bundler issue.
 */
export default defineCloudflareConfig();
