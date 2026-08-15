import { useMDXComponents as getThemeComponents } from "nextra-theme-blog";
import type { $NextraMetadata } from "nextra";
import type { MDXComponents } from "nextra/mdx-components";
import { PostMeta } from "@/components/post-meta";

/**
 * `nextra-theme-blog` returns a `wrapper` component at runtime but omits it from
 * its return type, so restate it here — the post route reads `wrapper` directly.
 */
type BlogMDXComponents = ReturnType<typeof getThemeComponents> &
  MDXComponents & { wrapper: NonNullable<MDXComponents["wrapper"]> };

/** Nextra merges frontmatter into `metadata` but only types the Next.js fields. */
export type PostMetadata = $NextraMetadata & { date?: string };

const themeComponents = getThemeComponents() as BlogMDXComponents;

export function useMDXComponents(
  components?: MDXComponents,
): BlogMDXComponents {
  return {
    ...themeComponents,
    /**
     * Replaces the theme's `wrapper` wholesale — it renders `<Meta>`, hence
     * `<GoBack>` with a hardcoded English "Back" (go-back.js:17) and a
     * `toLocaleDateString()` Gregorian date. Neither is overridable by a prop.
     */
    wrapper({ children, metadata }) {
      const { title, date, readingTime } = metadata as PostMetadata;
      return (
        <>
          <h1>{title}</h1>
          <PostMeta date={date} readingTime={readingTime} />
          {children}
        </>
      );
    },
    ...components,
  } as BlogMDXComponents;
}
