import Link from "next/link";
import type { MdxFile } from "nextra";
import { formatJalali } from "@/lib/date";

export type PostFrontMatter = {
  title?: string;
  date?: string;
  description?: string;
};

/**
 * Own card instead of the theme's `PostCard`, which renders an English
 * "Read More →" default, a `toDateString()` Gregorian date with no override
 * (post-card.js:10,49) and a physical `ml-2` that lands on the wrong side in RTL.
 *
 * `not-prose` keeps the card out of `x:prose`, whose em-based heading and
 * paragraph margins add up to huge gaps between cards.
 */
export function PostCard({ post }: { post: MdxFile<PostFrontMatter> }) {
  const { title, date, description } = post.frontMatter ?? {};

  return (
    <article className="not-prose mb-10">
      <h2 className="mb-2 text-xl font-semibold">
        <Link href={post.route} className="hover:underline">
          {title}
        </Link>
      </h2>
      {description && (
        <p className="mb-2 text-gray-600 dark:text-gray-400">{description}</p>
      )}
      <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
        {date && (
          <>
            <time dateTime={date}>{formatJalali(date)}</time>
            <span aria-hidden>·</span>
          </>
        )}
        <Link href={post.route} className="hover:underline">
          ادامه مطلب ←
        </Link>
      </div>
    </article>
  );
}
