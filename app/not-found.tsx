import Link from "next/link";
import { formatFaNumber } from "@/lib/date";

/**
 * Root `not-found` also catches every unmatched URL, so this is the whole 404
 * story — no `global-not-found.js` (one root layout, no dynamic root segments).
 *
 * It renders inside the root layout, hence `dir="rtl"`, Vazirmatn and the theme
 * shell come for free. A `metadata` export would be ignored here (only
 * `global-not-found` honours one), so the tab title stays the layout default.
 *
 * `not-prose` keeps the block out of the theme's `x:prose` em-margins.
 */
export default function NotFound() {
  return (
    <div className="not-prose">
      <p className="mb-2 text-sm text-gray-600 dark:text-gray-400">
        خطای {formatFaNumber(404)}
      </p>
      <h1 className="mb-4 text-2xl font-bold">صفحه پیدا نشد</h1>
      <p className="mb-6 text-gray-600 dark:text-gray-400">
        نشانی‌ای که باز کرده‌اید وجود ندارد یا جابه‌جا شده است.
      </p>
      <Link href="/" className="hover:underline">
        بازگشت به فهرست نوشته‌ها ←
      </Link>
    </div>
  );
}
