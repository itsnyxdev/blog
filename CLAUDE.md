# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm run dev     # dev server (Turbopack default in Next 16) at :3000
npm run build   # production build
npm run start   # serve the production build
npm run lint    # eslint (flat config, no args needed — `eslint`, not `next lint`)
npm run preview # opennextjs-cloudflare build + local workerd preview
npm run deploy  # opennextjs-cloudflare build + deploy to Cloudflare
```

No test runner is configured.

`preview` is the only local runtime that matches production (workerd, not Node) — check `Intl` and bundle problems there, never in `next dev`.

## Stack versions

Next.js **16.3.1**, React **19.2.8**, Tailwind CSS **v4**, TypeScript 5 (`strict`), Nextra **4.6.1** + `nextra-theme-blog` 4.6.1.

Do not write Next.js code from training memory — see `@AGENTS.md`. Version-pinned docs ship in `node_modules/next/dist/docs/` (`01-app`, `02-pages`, `03-architecture`, `04-community`). Read the relevant guide there first. For Nextra, prefer Context7 (`/websites/nextra_site`) over memory.

## Current state

A working two-post Persian (RTL) blog on `nextra-theme-blog`, wired for Cloudflare Workers via `@opennextjs/cloudflare` (`open-next.config.ts` + `wrangler.jsonc`, Worker name `nyx-blog`). Not deployed yet — `npm run deploy` is the only remaining step. Full design rationale, risks and milestones: `.claude/plan/minimal-persian-nextra-blog.md`.

Layout of the moving parts:

- `next.config.ts` wraps the config in `nextra({ contentDirBasePath: "/posts", readingTime: true, search: false })`.
- Posts are flat MDX in `content/`, served under `/posts` by the catch-all at `app/posts/[...mdxPath]/page.tsx`. `contentDirBasePath` is what keeps `/` free for a plain React page — the usual root `[[...mdxPath]]` catch-all would collide with `app/page.tsx`.
- `app/page.tsx` is the listing: `getPageMap("/posts")` (**not** `getPageMap()` — `contentDirBasePath` nests a real `posts` folder in the page map), filtered on `frontMatter.title`, sorted by `date` desc.
- `mdx-components.tsx` at the root overrides the theme's `wrapper` wholesale. The theme's version renders `<Meta>` -> `<GoBack>` with a hardcoded English `"Back"` and a `toDateString()` date, neither overridable.
- Own `components/` replace the untranslatable theme parts: `site-header.tsx` (the theme `Navbar` would render every post as a nav link), `post-card.tsx`, `post-meta.tsx`.
- `lib/date.ts` formats Jalali dates and Persian digits via `Intl` — no date library. Frontmatter `date` stays ISO Gregorian (the theme's `isValidDate` throws otherwise); it is converted at render only, with `timeZone: "UTC"` so bare `YYYY-MM-DD` does not drift a day.
- `lib/site.ts` holds `SITE_NAME` / `SITE_DESCRIPTION` / `SITE_LOCALE` — the strings that appear in both `metadata` and the chrome (header, footer, post `openGraph`). Change them there, not inline.
- `app/not-found.tsx` is the Persian 404 and, being the root one, also answers every unmatched URL — no `global-not-found.js`. It renders inside the root layout, so RTL and the font come for free; a `metadata` export there would be ignored (only `global-not-found` honours one).
- `app/icon.svg` is the favicon (Persian «ن» as arc + dot). Drawn with paths on purpose: an SVG favicon gets no font guarantee, so a text glyph would render per-browser. Default `favicon.ico` and the create-next-app `public/*.svg` assets are gone.

## Metadata

`app/layout.tsx` sets `title: { default, template: "%s — نیکس" }` — a `default` is mandatory alongside `template`, and the template applies only to **child** segments (so `/` shows the bare site name).

A child `openGraph` object **replaces** the parent's instead of merging, so `app/posts/[...mdxPath]/page.tsx` restates `siteName`/`locale` next to its per-post `type: "article"`, title, description and `publishedTime`. Without that block, every post inherits the site-level `og:title`.

No `metadataBase`, `og:url` or `og:image` yet — they need an absolute origin, and the public domain is undecided. Relative URLs in those fields without `metadataBase` are a **build error**, so add all of them together.

Nextra and `nextra-theme-blog` are pinned to exact `4.6.1` on purpose — the code above depends on theme internals. Re-check them on any bump.

## RTL

`app/layout.tsx` sets `<html lang="fa" dir="rtl">`, but the theme's `Layout` renders `<article dir="ltr">` unconditionally (`dist/components/layout.js:31`, no prop). The fix is the nested `<div dir="rtl" className="fa-prose">` inside theme `Layout` — a nested `dir` wins, and the theme's own `[dir="rtl"]` rules then match. Do not CSS-flip it instead (`direction: rtl` leaves the attribute lying, so `:dir()` and the theme's RTL rules stay off), and do not drop theme `Layout` (it provides `ViewTransitions`, which theme links require).

Code must be pinned back to LTR — `globals.css` does this for `pre`/`code`/`kbd`/`samp`. In new components use logical spacing (`ms-*`/`me-*`), never `ml-*`/`mr-*`.

## Next 16 conventions already in use

- **Globally typed route props.** `app/layout.tsx` uses `LayoutProps<"/">` — a generated global type keyed by route, not a hand-written `{ children: React.ReactNode }`. Types come from `.next/types/**` and `.next/dev/types/**`, both in `tsconfig.json` `include`. Use `PageProps<"/route">` / `LayoutProps<"/route">` for new routes; run a build or dev server if the type is missing.
- `next-env.d.ts` is gitignored and regenerated — never edit or commit it.

## Cloudflare Workers

`@opennextjs/cloudflare` 1.20.2 (Next 16.3.1 is inside its peer range). The adapter sets standalone mode itself, so never add `output: "standalone"`. Edge runtime and Node.js middleware are unsupported — the build hard-exits on Node middleware. All routes are prerendered, so there is no incremental cache: `open-next.config.ts` passes no overrides and `wrangler.jsonc` has no KV/R2/`WORKER_SELF_REFERENCE`. Adding ISR means adding all of those together.

**Do not remove the `shiki` alias in `next.config.ts`.** Nextra force-transpiles `shiki` under Turbopack and `<Playground>` lazily imports the MDX compiler, which loads every bundled grammar — that put 9.76 MB of 14.85 MB into the Worker and pushed it to 3170 KiB gzip, past the 3072 KiB free-plan cap. Aliasing `shiki` to `lib/shiki-runtime-stub.mjs` cuts it to 1471 KiB. Highlighting is unaffected because it runs in the MDX loader at build time, which resolves `shiki` through Node rather than the bundler. The tradeoff is that `<Playground>` throws at runtime.

Check the real size with `npx wrangler deploy --dry-run --outdir /tmp/x` (prints gzip total, publishes nothing). To attribute bytes, read `.open-next/server-functions/default/handler.mjs.meta.json` — it is an esbuild metafile.


Tailwind v4, CSS-first: there is no `tailwind.config.*` — design tokens go in `app/globals.css` under `@theme inline`, not a JS config. PostCSS runs only `@tailwindcss/postcss`.

Two Tailwind builds coexist. `nextra-theme-blog/style.css` is ~97 KB of precompiled Tailwind 4.1.10 with an `x:` prefix, its own `--x-*` token namespace **and its own preflight**; `app/globals.css` is the app's own build. Consequences:

- `globals.css` imports Tailwind layer-explicitly (`theme.css` + `utilities.css`, preflight omitted) so the document does not get a second preflight. `@layer theme, base, components, utilities;` declares the order.
- Fonts need **both** tokens: `@theme inline { --font-sans }` for our utilities, and an unlayered `--x-font-sans` for the theme's `html { font-family }` (it resolves through `--x-default-font-family`). Setting only `--font-sans` leaves every theme component on system sans. Vazirmatn via `next/font/google`; Geist is gone.
- Dark mode is class-based to match the theme's `next-themes` (`attribute: "class"`): `@custom-variant dark (&:where(.dark, .dark *))`. No `prefers-color-scheme`.
- The theme ships **unlayered** element rules that no `@layer utilities` class can outrank — notably `article { padding: 5rem top / 8rem bottom }`, which nested post-card `<article>`s inherit as ~208px of dead space. `p-0` cannot win; `globals.css` resets it with an unlayered `.fa-prose article { padding: 0 }`. Own components also get `not-prose` to escape `x:prose` em-margins.

Import order matters: `nextra-theme-blog/style.css` first, then `globals.css`, so ours wins ties.

Import alias: `@/*` maps to the repo root.
