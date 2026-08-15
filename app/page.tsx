import type { MdxFile, PageMapItem } from "nextra";
import { getPageMap } from "nextra/page-map";
import { PostCard, type PostFrontMatter } from "@/components/post-card";

type Post = MdxFile<PostFrontMatter>;

/**
 * `getPageMap('/posts')` descends into the `posts` folder that
 * `contentDirBasePath` creates and returns the post items. Folders and `_meta`
 * entries are filtered out; a frontmatter title marks a post.
 */
function isPost(item: PageMapItem): item is Post {
  return (
    !("children" in item) &&
    "frontMatter" in item &&
    Boolean(item.frontMatter?.title)
  );
}

function byDateDesc(a: Post, b: Post) {
  return (
    new Date(b.frontMatter?.date ?? 0).getTime() -
    new Date(a.frontMatter?.date ?? 0).getTime()
  );
}

export default async function Home() {
  const posts = (await getPageMap("/posts")).filter(isPost).sort(byDateDesc);

  return (
    <>
      <h1>نوشته‌ها</h1>
      {posts.map((post) => (
        <PostCard key={post.route} post={post} />
      ))}
    </>
  );
}
