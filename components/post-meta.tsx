import type { ReadingTime } from "nextra";
import { formatFaNumber, formatJalali } from "@/lib/date";

/**
 * Persian replacement for the theme's `Meta`, which hardcodes an English
 * `GoBack` label and renders tag links to a `/tags/*` route this blog has no
 * page for.
 */
export function PostMeta({
  date,
  readingTime,
}: {
  date?: string;
  readingTime?: ReadingTime;
}) {
  const minutes = readingTime && Math.max(1, Math.round(readingTime.minutes));

  return (
    <div className="not-prose mb-8 flex flex-wrap items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
      {date && <time dateTime={date}>{formatJalali(date)}</time>}
      {date && minutes ? <span aria-hidden>·</span> : null}
      {minutes ? <span>{formatFaNumber(minutes)} دقیقه مطالعه</span> : null}
    </div>
  );
}
