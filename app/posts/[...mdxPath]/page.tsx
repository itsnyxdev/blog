import type { Metadata } from "next";
import { generateStaticParamsFor, importPage } from "nextra/pages";
import { SITE_LOCALE, SITE_NAME } from "@/lib/site";
import {
  useMDXComponents as getMDXComponents,
  type PostMetadata,
} from "@/mdx-components";

export const generateStaticParams = generateStaticParamsFor("mdxPath");

export async function generateMetadata(
  props: PageProps<"/posts/[...mdxPath]">,
): Promise<Metadata> {
  const params = await props.params;
  const { metadata } = await importPage(params.mdxPath);
  const { title, description, date } = metadata as PostMetadata;

  return {
    ...metadata,
    // A child `openGraph` replaces the parent's wholesale, so `siteName` and
    // `locale` are restated. Without this block every post would inherit the
    // layout's `og:title` and `og:type: website`.
    openGraph: {
      type: "article",
      title,
      // Next's `description` is nullable, `openGraph.description` is not.
      description: description ?? undefined,
      publishedTime: date,
      siteName: SITE_NAME,
      locale: SITE_LOCALE,
    },
  };
}

const Wrapper = getMDXComponents().wrapper;

export default async function Page(props: PageProps<"/posts/[...mdxPath]">) {
  const params = await props.params;
  const {
    default: MDXContent,
    toc,
    metadata,
    sourceCode,
  } = await importPage(params.mdxPath);

  return (
    <Wrapper toc={toc} metadata={metadata} sourceCode={sourceCode}>
      <MDXContent {...props} params={params} />
    </Wrapper>
  );
}
