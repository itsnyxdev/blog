/**
 * Stub that replaces `shiki` in the bundled output. See `next.config.ts`.
 *
 * Syntax highlighting happens at build time inside Nextra's MDX loader, which
 * runs in the bundler's Node process and resolves `shiki` normally — so the
 * generated HTML keeps its highlighting and every language stays available.
 * Only code that Turbopack *bundles* gets this stub, and the sole runtime
 * importer is Nextra's `<Playground>`, which lazily pulls in the MDX compiler
 * to evaluate MDX in the browser. This blog never uses `<Playground>`.
 *
 * Without this, all of `@shikijs/langs` is bundled into the Worker: 9.76 MB of
 * 14.85 MB, for grammars nothing at runtime can reach.
 */
const message =
  "shiki is stubbed out of the runtime bundle (see next.config.ts). Syntax highlighting runs at build time; <Playground> is not supported.";

export const bundledLanguages = {};
export const bundledLanguagesAlias = {};
export const bundledLanguagesBase = {};
export const bundledLanguagesInfo = [];
export const bundledThemes = {};
export const bundledThemesInfo = [];

export function createHighlighter() {
  throw new Error(message);
}

export function getSingletonHighlighter() {
  throw new Error(message);
}

export function createHighlighterCore() {
  throw new Error(message);
}

export function codeToHast() {
  throw new Error(message);
}

export function codeToHtml() {
  throw new Error(message);
}

export function codeToTokens() {
  throw new Error(message);
}

export function codeToTokensBase() {
  throw new Error(message);
}

export function codeToTokensWithThemes() {
  throw new Error(message);
}
