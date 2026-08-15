import type { Metadata } from "next";
import { Vazirmatn } from "next/font/google";
import { Footer, Layout } from "nextra-theme-blog";
import { Head } from "nextra/components";
import { SiteHeader } from "@/components/site-header";
import { SITE_DESCRIPTION, SITE_LOCALE, SITE_NAME } from "@/lib/site";
// Theme stylesheet first so our own rules win ties.
import "nextra-theme-blog/style.css";
import "./globals.css";

const vazirmatn = Vazirmatn({
  variable: "--font-vazirmatn",
  subsets: ["arabic", "latin"],
  display: "swap",
});

export const metadata: Metadata = {
  // `template` only applies to child segments, so `/` keeps the bare default and
  // each post title (Nextra returns it from `importPage`) gets the site suffix.
  // `default` is mandatory alongside `template`.
  title: { default: SITE_NAME, template: `%s — ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  openGraph: {
    type: "website",
    // No `url`/`images`: both need absolute URLs (or `metadataBase`), and the
    // public origin is not decided yet.
    locale: SITE_LOCALE,
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
};

const currentJalaliYear = new Intl.DateTimeFormat("fa-IR", {
  year: "numeric",
}).format(new Date());

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fa"
      dir="rtl"
      className={`${vazirmatn.variable} antialiased`}
      // next-themes writes the `.dark` class on <html> before paint.
      suppressHydrationWarning
    >
      {/* Sets --nextra-bg (html background), ::selection and theme-color metas. */}
      <Head />
      <body>
        <Layout>
          {/* The theme's <article> hardcodes dir="ltr"
              (nextra-theme-blog/dist/components/layout.js:31) with no prop to
              override it. A nested dir wins, and the theme's own [dir="rtl"]
              rules then match everything below this node. */}
          <div dir="rtl" className="fa-prose">
            <SiteHeader />
            {children}
            <Footer>
              © {currentJalaliYear} {SITE_NAME}
            </Footer>
          </div>
        </Layout>
      </body>
    </html>
  );
}
