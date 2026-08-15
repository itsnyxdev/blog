import Link from "next/link";
import { ThemeSwitch } from "nextra-theme-blog";
import { SITE_NAME } from "@/lib/site";

/**
 * Replaces the theme's `Navbar`, which derives its links from `getPageMap()`
 * (nextra-theme-blog/dist/components/navbar.js:17-23). With `content/` holding
 * nothing but posts, that would render every post as a nav item.
 *
 * `not-prose` opts the header out of the `x:prose` typography rules.
 */
export function SiteHeader() {
  return (
    <header className="not-prose mb-12 flex items-center justify-between gap-4">
      <Link href="/" className="text-xl font-bold no-underline">
        {SITE_NAME}
      </Link>
      {/* Theme component; its aria-label is a hardcoded English
          "Toggle Dark Mode" (theme-switch.js) with no prop to override. */}
      <ThemeSwitch />
    </header>
  );
}
