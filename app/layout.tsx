import type { Metadata } from "next";
import { Vazirmatn } from "next/font/google";
import { Footer, Layout } from "nextra-theme-blog";
import { Head } from "nextra/components";
import { SiteHeader } from "@/components/site-header";
// Theme stylesheet first so our own rules win ties.
import "nextra-theme-blog/style.css";
import "./globals.css";

const vazirmatn = Vazirmatn({
  variable: "--font-vazirmatn",
  subsets: ["arabic", "latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "نیکس",
  description: "نوشته‌های کوتاه درباره برنامه‌نویسی و وب",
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
            <Footer>© {currentJalaliYear} نیکس</Footer>
          </div>
        </Layout>
      </body>
    </html>
  );
}
