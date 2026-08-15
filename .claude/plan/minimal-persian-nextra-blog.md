# Plan — Minimal Persian (RTL) Blog: Next.js + Nextra + Cloudflare Workers

**Date:** 2026-08-15
**Status:** M0–M3 and M5 done; M4 done except step 7 (the public deploy), which needs open question 1 answered
**Scope:** one listing page (all posts) + one post detail template. No comments, auth, CMS, tags, pagination, search.

## Decisions locked with user

| Question | Answer |
|---|---|
| Theme depth | Keep `nextra-theme-blog` (style.css, MDX components), write own `PostCard` |
| Dates | Jalali + Persian numerals via `Intl.DateTimeFormat('fa-IR')`, no deps |
| Slugs | Latin (`content/hello-world.mdx` -> `/posts/hello-world`) |
| Deploy | `@opennextjs/cloudflare` Worker, as originally specified |

## Verification status

**Verified locally** by reading `node_modules/`:

- theme API surface (`nextra-theme-blog/dist/index.d.mts`)
- `dir="ltr"` hardcode in theme `Layout`
- English-only strings in `PostCard` / `GoBack`
- `contentDirBasePath` semantics (`nextra/dist/server/index.js:50`, `server/loader.js:76`)
- `generateStaticParamsFor` param shape (`nextra/dist/client/pages.js:19-35`)
- `Vazirmatn` + `Estedad` both present in pinned `next/font/google` data

**NOT verified** (Context7 + web fetch blocked during planning) — ~~pending~~ **all cleared in M0, 2026-08-15**:

- `@opennextjs/cloudflare` support matrix for Next **16.3.1** -> **supported.** Latest adapter is **1.20.2**, peer range `next: ">=15.5.21 <16 || >=16.2.11"`. 16.3.1 is inside it, so no downgrade and no static-export fallback (open question 9 is moot).
- exact `wrangler.jsonc` field names -> **confirmed** (see 4).

Further M0 findings, all folded into §4 and §5.18–5.21:

- `open-next.config.ts` is still a **separate root file**; the CLI creates a default one if missing.
- `initOpenNextCloudflareForDev()` still exists but is **only** needed to expose Cloudflare bindings during `next dev`. This project has no bindings -> **skip it** (M4 step 4 drops out).
- The adapter calls `setStandaloneBuildMode()` itself before `buildNextjsApp()` (`cli/build/build.ts`), so **do not** hand-set `output: 'standalone'`.
- Turbopack builds are exercised by the adapter's own e2e suite (`examples/e2e/app-router/open-next.turbopack.config.ts`, `buildCommand: "next build --turbopack"`). Next 16 makes Turbopack the `next build` default, so the default `buildCommand` already takes that path.
- Hard blockers to stay clear of: **edge runtime unsupported**, and **Node.js middleware unsupported** — the build calls `process.exit(1)` on detecting it. Neither is used here.
- `wrangler` peer is `^4.86.0` (latest 4.123.0). `nodejs_compat` requires `compatibility_date >= 2024-09-23`.

Config shapes below were from memory at planning time; ~~M0 gates them~~ **M0 verified them.**

---

## 1. File/folder structure

```
blog/
├─ app/
│  ├─ layout.tsx                  # <html lang="fa" dir="rtl">, font, theme shell
│  ├─ page.tsx                    # listing — React, not MDX
│  ├─ not-found.tsx               # Persian 404; also every unmatched URL
│  ├─ globals.css
│  ├─ icon.svg                    # «ن» mark, paths only (replaces favicon.ico)
│  └─ posts/
│     └─ [...mdxPath]/page.tsx    # post detail (required catch-all, not optional)
├─ components/
│  ├─ site-header.tsx             # own nav (title + ThemeSwitch) — see 2.5
│  ├─ post-card.tsx               # own; theme's is English-only
│  └─ post-meta.tsx               # date + reading time, Persian
├─ content/
│  ├─ hello-world.mdx
│  └─ chegune-nevesht.mdx
├─ lib/
│  ├─ date.ts                     # Jalali formatter
│  ├─ site.ts                     # name/description/locale, shared metadata + chrome
│  └─ shiki-runtime-stub.mjs      # bundler-only alias, see 5.7
├─ mdx-components.tsx             # root; overrides theme `wrapper`
├─ next.config.ts
├─ open-next.config.ts
├─ wrangler.jsonc
├─ AGENTS.md / CLAUDE.md / eslint.config.mjs / postcss.config.mjs / tsconfig.json
└─ (gitignored) .open-next/  .wrangler/  .dev.vars
```

No `content/_meta.ts` — 2 posts, ordering from frontmatter `date`, nav hand-written.

---

## 2. Architectural decisions

### 2.1 Routing — `contentDirBasePath: '/posts'`

Nextra's catch-all normally sits at `app/[[...mdxPath]]/page.tsx`, which collides with `app/page.tsx` (both resolve `/` -> Next build error).

Fix: posts flat in `content/`, config `contentDirBasePath: '/posts'`, catch-all at `app/posts/[...mdxPath]/page.tsx`. Root `/` stays a plain React page.

Mechanism, confirmed in `nextra/dist/client/pages.js:19-35`: `generateStaticParamsFor('mdxPath')` derives params from `RouteToFilepath` keys, which are **content-relative** (`hello-world`), not base-path-prefixed. So `mdxPath = ['hello-world']` under `app/posts/` yields `/posts/hello-world`, and `importPage(['hello-world'])` resolves. `contentDirBasePath` only prefixes `route` strings in the page map (`server/loader.js:76`) — exactly what post links need.

Consequence: ~~`getPageMap()` returns the flat post list (structure is *not* prefixed). `getPageMap('/posts')` **throws** `Can't find pageMap for "posts"`.~~ **Wrong — corrected during M3.** The generated page map root is `[{name:'index', route:'/'}, {name:'posts', route:'/posts', children:[…posts]}]`: `contentDirBasePath` nests a real `posts` folder. `getPageMap()` returns *that*, so the listing must call `getPageMap('/posts')`, which resolves the folder by `name` (`page-map/get.js`) and returns its children. Post `frontMatter` there also carries `filePath` and `readingTime`.

Rejected alternative: official pattern — root `[[...mdxPath]]` + `content/index.mdx` importing `<PostList/>`. Makes the listing an MDX file passing through theme `wrapper` (injects `<h1>` + meta), no gain.

Required catch-all `[...mdxPath]`, not `[[...]]` — optional would match bare `/posts`, call `importPage([])`, miss, 404 anyway.

Blessed by the Nextra docs (M0 step 4): "If you've set `contentDirBasePath` in your `next.config` file, place this file in the corresponding directory." Not a workaround.

### 2.2 Content source

MDX in `content/`, Latin slugs, Persian frontmatter. Dates stay **ISO Gregorian** — theme `isValidDate` throws otherwise (`mdx-components.js:66`) and `new Date()` can't parse Jalali. Convert at render only.

```yaml
---
title: سلام دنیا
date: 2026-08-15
description: اولین نوشته این وبلاگ
---
```

### 2.3 RTL setup

- `<html lang="fa" dir="rtl">` in `app/layout.tsx`.
- **Theme fights this.** `nextra-theme-blog/dist/components/layout.js:31` renders `<article ... dir="ltr">`, unconditional, no prop. Fix: wrap children in own `<div dir="rtl">` inside theme `Layout`. Nested `dir` wins; theme's own `[dir="rtl"]` rules then match descendants.
- Do *not* pure-CSS it (`article[dir=ltr]{direction:rtl}`) — flips rendering but leaves the attribute lying, so `:dir()` and theme `[dir="rtl"]` rules stay off.
- Do *not* drop theme `Layout` to own the `<article>` — `Layout` also provides `<ViewTransitions>`, and theme `NavbarLink`/`PostCard` call `useTransitionRouter` under it.
- Code blocks must be pinned back to LTR — see 5.6.

### 2.4 Font — Vazirmatn via `next/font/google`

Both `Vazirmatn` and `Estedad` exist in pinned font data. Vazirmatn: variable, widest coverage, well-tested Persian metrics.

```ts
Vazirmatn({ subsets: ["arabic", "latin"], variable: "--font-vazirmatn", display: "swap" })
```

Bind **two** variables in `globals.css` — theme CSS is compiled with an `x:` prefix and its own token namespace:

```css
:root { --x-font-sans: var(--font-vazirmatn), ui-sans-serif, system-ui, sans-serif; }
@theme inline { --font-sans: var(--font-vazirmatn); }
```

`--font-sans` alone leaves every theme component on system sans. Geist + `--font-geist-*` removed. Mono stays `--x-font-mono` (code is Latin).

### 2.5 Own header instead of theme `Navbar`

`navbar.js:17-23` builds items from `normalizePages({list: pageMap, route: '/'}).topLevelNavbarItems`. With `content/` holding only posts, that renders **every post as a nav link**. Write ~10-line `site-header.tsx`: site title `<Link href="/">` + theme's exported `ThemeSwitch`.

### 2.6 Styling

Import order: `nextra-theme-blog/style.css` **first**, then `globals.css`, so ours wins ties.

Theme `style.css` = 97 KB precompiled Tailwind 4.1.10 **including its own preflight** (3 preflight markers). Our `@import "tailwindcss"` adds a second. Avoid via layer-explicit imports:

```css
@layer theme, base, components, utilities;
@import "tailwindcss/theme.css" layer(theme);
@import "tailwindcss/utilities.css" layer(utilities);
/* preflight comes from theme */
```

Dark mode: current `globals.css` uses `prefers-color-scheme`, theme uses `next-themes` with `attribute: "class"`. Both = media query fires while class says light. Move to class-based:

```css
@custom-variant dark (&:where(.dark, .dark *));
```

### 2.7 Post header — override `wrapper`

Theme `useMDXComponents` spreads `...components` *after* its `wrapper` (`mdx-components.js:53-77`), so our own `wrapper` replaces theirs wholesale. That is the escape hatch for untranslatable bits: theme `wrapper` renders `<Meta>`, which renders `<GoBack>` with hardcoded `"Back"` (`go-back.js:17`), no override prop. Own wrapper = own `<h1>` + Persian meta line, no `GoBack`, no `DateFormatter` plumbing.

### 2.8 Dates — Jalali via `Intl`, zero deps

`fa-IR` defaults to the persian calendar *and* extended Arabic-Indic digits:

```ts
new Intl.DateTimeFormat("fa-IR", { dateStyle: "long" }).format(d) // ۲۴ مرداد ۱۴۰۵
```

`<time dateTime={iso}>` keeps machine-readable Gregorian; visible text Jalali.

### 2.9 Deploy — OpenNext Worker

Full Next runtime on Workers. All pages prerendered via `generateStaticParams` -> **no incremental cache binding** (no KV/R2/D1), `defineCloudflareConfig({})` bare.

Cost: a Worker + bundle-size exposure (5.7) for a 100%-static site. Benefit: ISR, route handlers, middleware, `next/image` stay available without migration.

---

## 3. Task breakdown

### M0 — Gate: verify the stack (before writing anything) — **DONE 2026-08-15** (run late, after M1–M3)

1. Check `@opennextjs/cloudflare` latest version + documented Next.js support range against **16.3.1**. Read `node_modules/@opennextjs/cloudflare/README.md` after install, plus opennext.js.org. -> **1.20.2, peer `>=16.2.11`, 16.3.1 supported.**
2. If 16.3.1 unsupported: stop and choose — pin Next to newest supported minor, or switch to `output: 'export'` + Workers Assets. Ask before picking. -> **not needed.**
3. Confirm current wrangler config format (`wrangler.jsonc` vs `wrangler.toml`) and whether `initOpenNextCloudflareForDev()` is still required in `next.config.ts`. -> **`wrangler.jsonc`; `initOpenNextCloudflareForDev()` only for bindings in local dev, so skipped here.**
4. Fetch Nextra 4 content-directory docs via Context7 (`/websites/nextra_site`) to confirm `contentDirBasePath` + non-root catch-all is blessed. -> **blessed, verbatim:** "The `[[...mdxPath]]/page.jsx` file acts as a gateway to your content directory. If you've set `contentDirBasePath` in your `next.config` file, place this file in the corresponding directory."
5. Commit existing dirty tree (`package.json`, `CLAUDE.md`, `AGENTS.md`, `.gitignore`) so later diffs stay clean. -> **done**, plus: `nextra`/`nextra-theme-blog` pinned exact per 5.2, `.claude/settings.local.json` gitignored, stale "Current state"/"Styling" sections in `CLAUDE.md` rewritten to match M1–M3 reality.

### M1 — Nextra renders one post

1. `next.config.ts`: wrap in `nextra({ contentDirBasePath: '/posts', readingTime: true, search: false })`.
2. `mdx-components.tsx` at repo root: re-export theme `useMDXComponents`, pass through for now.
3. `content/hello-world.mdx` with frontmatter.
4. `app/posts/[...mdxPath]/page.tsx`: `generateStaticParams = generateStaticParamsFor('mdxPath')`, `generateMetadata` from `importPage`, render `<Wrapper toc metadata>`.
5. `npm run dev`, hit `/posts/hello-world`. Then `npm run build` — confirm prerender, not SSR.

### M2 — RTL + font + styling shell

1. `app/layout.tsx`: `lang="fa" dir="rtl"`, Vazirmatn, drop Geist, import `nextra-theme-blog/style.css` then `globals.css`, wrap in theme `<Layout>` + inner `<div dir="rtl">`, add `<SiteHeader/>` + `<Footer>` with Persian text.
2. `globals.css`: layer-explicit Tailwind import, `--x-font-sans` + `--font-sans`, `@custom-variant dark`, delete `prefers-color-scheme` block and `body { font-family: Arial }`.
3. `components/site-header.tsx`.
4. Force `pre`/`code` back to LTR (5.6).
5. Visual check: text right-aligned, headings RTL, code blocks LTR, theme toggle works.

### M3 — Persian dates + listing page

1. `lib/date.ts`: `formatJalali(iso)`, `formatFaNumber(n)`.
2. `mdx-components.tsx`: own `wrapper` — `<h1>`, Persian date, reading time in Persian digits, no `GoBack`.
3. `components/post-card.tsx`: title link, description, Jalali date, Persian read-more label. Logical spacing only (`ms-*`/`me-*`, never `ml-*`).
4. `app/page.tsx`: `await getPageMap()` -> keep items with `frontMatter.title` -> sort `date` desc -> map to `PostCard`. Persian page heading.
5. Add second post, confirm ordering.

### M4 — Cloudflare — **steps 1–6 DONE 2026-08-15**, step 7 (public deploy) awaiting go-ahead

1. `npm i -D @opennextjs/cloudflare@1.20.2 wrangler@^4.86.0`. -> **done**, except the adapter goes in `dependencies` per its docs; wrangler resolved to 4.123.0.
2. `open-next.config.ts` — `defineCloudflareConfig({})`. Separate root file (M0-confirmed); the CLI writes a default one if absent. -> **done**, arg omitted (it is optional).
3. `wrangler.jsonc` — name, `main`, `compatibility_date` (≥ 2024-09-23 for `nodejs_compat`), `compatibility_flags`, `assets`. -> **done.** `name: "nyx-blog"`, `compatibility_date: "2026-08-11"` (matches installed workerd 1.20260811.1; the adapter warns when the date is >6 months stale, so the docs' 2024-12-30 sample would have warned). Added `images.binding` because Nextra maps MDX images to `next/image`. Skipped `services`/`r2_buckets` — no revalidation, so no `WORKER_SELF_REFERENCE`.
4. ~~`next.config.ts` — add `initOpenNextCloudflareForDev()` if M0 says still needed.~~ **Not needed** — no Cloudflare bindings, and it only exists to expose bindings to `next dev`.
5. Scripts: `preview`, `deploy`, `upload`, `cf-typegen`. `.gitignore`: `.open-next`, `.wrangler`, `.dev.vars`, `cloudflare-env.d.ts`. `public/_headers` for immutable `/_next/static/*`. -> **done.** Also had to add `.open-next/**` + `.wrangler/**` to `eslint.config.mjs` — the build output made `npm run lint` report 14,075 problems in vendored code.
6. Local `preview` (runs on workerd — where Intl/bundle problems surface, not in `next dev`). -> **done, all green on workerd:** `/` 200, both posts 200, unknown route 404; `dir="rtl"` present; Jalali dates with Persian digits (`۲۴ مرداد ۱۴۰۵`), reading time `۱ دقیقه مطالعه`; shiki spans present; `<code dir="ltr">`; no English "Back"; `_headers` applied (`Cache-Control: public,max-age=31536000,immutable` on `/_next/static/*`); Vazirmatn woff2 served (34 KB).
7. Deploy to `*.workers.dev`, verify both routes + fonts + dark mode on real edge. -> **not run.** `wrangler whoami` shows an authenticated account, so this is one `npm run deploy` away; held back because it publishes a public URL and picks the permanent Worker name. Open question 1 still unanswered.

### M5 — Polish — **DONE 2026-08-15**

1. `metadata` in `app/layout.tsx`: Persian `title.template`, description, `openGraph.locale: 'fa_IR'`. -> **done.** `title: { default: 'نیکس', template: '%s — نیکس' }` (a `default` is mandatory with a template, and the template only reaches *child* segments — so `/` renders `نیکس` and a post renders `سلام دنیا — نیکس`). `openGraph` gets `type: 'website'`, `locale`, `siteName`, `title`, `description`. No `metadataBase`/`og:url`/`og:image` — those need an absolute origin, and open question 1 is still open; a relative URL without `metadataBase` is a build error, so they stay out until the domain is picked.
   Also found and fixed beyond the step: a child `openGraph` **replaces** the parent's wholesale, so every post was emitting the site-level `og:title` + `og:type: website`. `app/posts/[...mdxPath]/page.tsx` now extends Nextra's metadata with a per-post `openGraph` (`type: 'article'`, frontmatter title/description, `publishedTime: date`) and restates `siteName`/`locale`. `description` needs `?? undefined` — Next types it nullable, `openGraph.description` doesn't.
   Strings that appear in both metadata and chrome moved to `lib/site.ts` (`SITE_NAME`, `SITE_DESCRIPTION`, `SITE_LOCALE`), consumed by the layout, header, footer and post route.
2. Favicon, `not-found.tsx` in Persian. -> **done.** `app/icon.svg` (32×32 rounded square, Persian «ن» drawn as an arc + dot — *paths, not text*, since an SVG favicon has no font guarantee); the default create-next-app `app/favicon.ico` and the five unused `public/*.svg` template assets are deleted. `app/not-found.tsx` renders inside the root layout, so it inherits `dir="rtl"` + Vazirmatn; root `not-found` also catches every unmatched URL, so no experimental `global-not-found.js` is needed. A `metadata` export there would be ignored (only `global-not-found` honours one), so the tab title stays the layout default; Next injects `robots: noindex` itself.
3. `npm run lint` clean, `npm run build` clean, commit. -> **done.** Build prerenders 6 routes (`/`, `/_not-found`, `/icon.svg`, both posts). Verified in the prerendered HTML: post `<title>` suffix, per-post `og:*`/`article:published_time`, `<link rel="icon" type="image/svg+xml">`. Re-checked on workerd (`wrangler dev` against the OpenNext build): `/` 200, post 200, `/icon.svg` 200 `image/svg+xml`, unknown route **404** with the Persian body (`خطای ۴۰۴`, `صفحه پیدا نشد`, `dir="rtl"`). Bundle 1461 KiB gzip — still well under the 3072 KiB free-plan cap.

---

## 4. Config files

| File | Responsibility |
|---|---|
| `next.config.ts` | Wraps `NextConfig` in `nextra({...})` — MDX loaders, page-map generation, `contentDirBasePath: '/posts'`, `readingTime`, `search: false`. Also hosts `initOpenNextCloudflareForDev()` if required. Plugin injects `turbopack.rules` + `resolveAlias` (`private-next-content-dir/*`) — don't hand-write conflicting turbopack rules. |
| `mdx-components.tsx` (root, mandatory) | Nextra 4 resolves MDX components here. Re-exports theme components, overrides `wrapper` for the Persian post header. |
| `open-next.config.ts` | OpenNext build config — `defineCloudflareConfig({})`. Where an incremental cache (R2/KV) would go; empty because all pages prerendered. |
| `wrangler.jsonc` | Worker deploy manifest: `main: ".open-next/worker.js"`, `compatibility_date`, `compatibility_flags: ["nodejs_compat"]`, `assets: { directory: ".open-next/assets", binding: "ASSETS" }`, name, optional custom-domain route. |
| `postcss.config.mjs` | Unchanged — `@tailwindcss/postcss` only. |
| `tsconfig.json` | Unchanged. `.next/types/**` already in `include`, so `PageProps<"/posts/[...mdxPath]">` resolves after a build. |
| `.dev.vars` | Only if bindings/secrets appear. Gitignored. Not needed at this scope. |
| `.gitignore` | Add `.open-next/`, `.wrangler/`, `.dev.vars`. |
| `content/_meta.ts` | **Not** created — only matters for theme `Navbar`, which we replace. |

---

## 5. Risks and gotchas

**5.1 OpenNext x Next 16.3.1 — ~~the real risk~~ cleared in M0.** Adapter 1.20.2 declares peer `next: ">=15.5.21 <16 || >=16.2.11"`; 16.3.1 qualifies. Fallbacks (pin Next down, static export) are off the table. Residual risk moves to 5.7 (bundle size) and 5.8 (workerd `Intl`), which only `preview` can settle.

**5.2 Theme hardcodes `dir="ltr"`.** `dist/components/layout.js:31`. Verified. Inner `<div dir="rtl">` fixes it. A theme upgrade could move this — pin `nextra-theme-blog` exactly (no caret), re-check on bump.

**5.3 Untranslatable theme strings.** `GoBack` -> `"Back"`, no prop (`go-back.js:17`). `PostCard` -> English read-more default (prop-overridable) and `dateObj.toDateString()` -> `"Sat Aug 15 2026"`, **not** overridable (`post-card.js:10,49`). Post-detail dates *are* overridable via `DateFormatter`. Mitigation: own `wrapper` + own `PostCard`.

**5.4 Theme uses physical `ml-2`** in `PostCard` (`post-card.js:38`) — wrong side in RTL. In our code: `ms-*`/`me-*` only.

**5.5 Two Tailwind builds, two token namespaces.** Theme ships prefixed `--x-*` tokens + own preflight. `--font-sans` alone won't reach theme components; set `--x-font-sans`. Skip our preflight via layer-explicit imports.

**5.6 Code blocks inherit RTL — must be pinned.** With `dir="rtl"` on the container, `pre`/`code` go RTL, so leading/trailing punctuation and operators visually reorder — silently unreadable code. Add:

```css
pre, code, kbd, samp { direction: ltr; text-align: left; unicode-bidi: isolate; }
```

Same treatment for inline Latin identifiers inside Persian sentences.

**5.7 Worker bundle size — fired in M4, mitigated.** First bundle measured **3170 KiB gzip** (`wrangler deploy --dry-run`), over the 3072 KiB free-plan cap (paid: 10 MB). The esbuild metafile (`.open-next/server-functions/default/handler.mjs.meta.json`) attributed **9.76 MB of 14.85 MB to shiki** — 7.81 MB of `@shikijs/langs` grammars alone.

Cause: Nextra force-adds `transpilePackages: ["shiki", "ts-morph"]` under Turbopack (`server/index.js:117`), and `<Playground>` lazily `import()`s `server/compile.js` (`playground.js:99`), which statically imports `rehype-plugins/rehype.js`, which loads **every** bundled grammar (`Object.keys(bundledLanguages)`, minus mermaid). So the whole grammar set lands in the server chunk graph, and OpenNext bundles it into the Worker.

Neither documented mitigation was needed. Highlighting runs at build time inside the MDX loader, which resolves `shiki` through Node — not through the bundler — so aliasing `shiki` to `lib/shiki-runtime-stub.mjs` in `turbopack.resolveAlias` strips it from the Worker while keeping highlighted HTML and all languages. Nextra merges the alias map (`server/index.js:105`). Result: **3170 -> 1471 KiB gzip**, highlighting verified intact in the prerendered HTML (`--shiki-light`/`--shiki-dark` token spans). Cost: `<Playground>` would throw at runtime; unused here.

**5.8 `Intl` persian calendar on workerd.** All pages prerendered in Node at build -> formatting happens off-Worker, safe. If any page ever renders at runtime, verify workerd ICU has the persian calendar + `fa-IR` digits. Test in `opennextjs-cloudflare preview`, never `next dev` — different runtime.

**5.9 Persian digits leak.** `fa-IR` yields Persian digits — correct for prose, wrong for version numbers, code, and `<time dateTime>` (keep ISO Latin there). Keep the Latin path explicit, not global.

**5.10 Bidi punctuation.** A Latin run inside a Persian sentence can push adjacent `?`/`.` to the wrong side. Wrap Latin runs in `<span dir="ltr">` or `<bdi>` when they abut punctuation.

**5.11 Line-height.** Persian needs more leading than Latin; Tailwind `prose` defaults look cramped with Vazirmatn. Plan a `prose` line-height bump + slight font-size bump.

**5.12 `next/font/google` needs network at build.** Fonts fetched and self-hosted at build time — CI without egress fails the build. `arabic` subset is heavy; `display: 'swap'` means visible fallback flash in system Persian font.

**5.13 Tags.** Theme `Meta` links tags to `/tags/<tag>` (`meta.js:99`). No tags route in scope -> dead links. Omit `tags` from frontmatter, or don't render them in our wrapper.

**5.14 Search.** Nextra search = Pagefind, needs a post-build index step + static asset serving. `search: false`.

**5.15 View transitions provider.** Keeping theme `Layout` keeps `ViewTransitions` mounted; theme `Link`s depend on it. If `Layout` is ever dropped, mount the provider yourself or purge every theme component importing `next-view-transitions`.

**5.16 Theme styles the bare `article` element.** Found in M3: `style.css` ships an **unlayered** `article { padding-top: 5rem; padding-bottom: 8rem; margin-inline: auto; display: block }` for its own page wrapper. Any nested `<article>` (post cards) inherits ~208px of dead space, and unlayered beats every `@layer utilities` class, so `p-0` does nothing — needs `p-0!` or an unlayered rule. Current fix: `.fa-prose article { padding: 0 }` in `globals.css`.

**5.17 `x:prose` em-margins inside own components.** Cards nested in the theme's `x:prose` article pick up `:where(h2)` `margin-top: 2em` and `:where(p)` `1.25em` on top of their own spacing. Own components get `not-prose` so spacing stays deterministic.

**5.18 Edge runtime and Node.js middleware are unsupported by the adapter.** `cli/build/build.ts` logs `"Node.js middleware is not currently supported. Consider switching to Edge Middleware."` and `process.exit(1)`. Neither is used at this scope — but that closes the door on `export const runtime = 'edge'` and on any future `middleware.ts` without `runtime: 'edge'`.

**5.19 Don't hand-set `output: 'standalone'`.** The adapter calls `setStandaloneBuildMode()` before `buildNextjsApp()`. Setting it in `next.config.ts` as well is redundant and risks fighting the patched config the adapter writes (`patchOriginalNextConfig`).

**5.20 Wrangler + compat date coupling.** Adapter peer is `wrangler ^4.86.0`; `nodejs_compat` needs `compatibility_date >= 2024-09-23`. An older date silently drops Node built-ins the Next runtime needs.

**5.21 Turbopack is the `next build` default in Next 16.** The adapter's default `buildCommand` is plain `next build`, so Turbopack is what actually runs. The adapter tests that path (`examples/e2e/app-router/open-next.turbopack.config.ts`), but if the bundle misbehaves, `buildCommand: "next build --webpack"` in `open-next.config.ts` is the escape hatch to bisect against.

---

## 6. Open questions (blocking implementation)

1. **Cloudflare target** — `workers.dev` subdomain, or custom domain (need zone + hostname for `wrangler.jsonc` routes)? Is `wrangler` already authenticated on this machine?
2. **Site identity in Persian** — blog title, tagline, author name, footer/copyright line, nav items beyond home.
3. **Dark mode** — keep the toggle (`ThemeSwitch`, needs Persian labels), or force a single theme and delete `next-themes` plumbing?
4. **Reading time** — show it? Costs `readingTime: true` + Persian digit formatting.
5. **Horizon** — tags, archive, or pagination later? If yes, leave seams (tag route stub, page-size constant) instead of hardcoding "all posts".
6. **Typography target** — Vazirmatn or Estedad? Reference site whose Persian look to match (size/leading/measure)?
7. **RSS / sitemap** — out of stated scope; want them? Cheap while pages are static.
8. **Deploy trigger** — manual `npm run deploy`, or GitHub Actions on push to `main`? Branch flow: currently on `dev` with one commit — PR into `main`, or commit straight to `dev`?
9. ~~**Fallback if M0 fails** — if OpenNext doesn't support Next 16.3.1: downgrade Next, or static export? Recommendation: static export for this scope.~~ **Resolved in M0: 16.3.1 is supported, no fallback needed.**
