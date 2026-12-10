import * as framebuffer from "./writing/framebuffer.md";

// Posts, newest first. Each is a Markdown file in src/writing/, turned into
// HTML at build time (along with a preview: its epigraph and first paragraph,
// or its first two paragraphs), and gets a page at /writing/<slug>/.
//   title:      full title, shown at the top of the post, under the nav bar
//   shortTitle: for the browser tab
//   date:       YYYY-MM-DD
//   origin:     optional note on where it first appeared (JSX is fine)
export const posts = [
  {
    slug: "framebuffer",
    title:
      "Through the Frame-Buffer; or, Thomas and Zack’s Adventures in FPGA-Land",
    shortTitle: "Through the Frame-Buffer",
    date: "2023-12-23",
    html: framebuffer.html,
    preview: framebuffer.preview,
    origin: (
      <>
        Originally posted on{" "}
        <a href="https://medium.com/@zkislakrobinson/fpga-adventures-part-2-0201c04df8f4">
          Medium
        </a>
        .
      </>
    ),
  },
];

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// "2023-12-23" -> "December 23, 2023". Done by hand so the prerendered page
// and the browser always agree.
function formatDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

export default function Writing() {
  return (
    <ul className="mt-6">
      {posts.map((post) => (
        <li key={post.slug} className="mb-8">
          <p>
            <a href={`/writing/${post.slug}/`}>{post.title}</a>
          </p>
          <p className="text-sm text-muted">{formatDate(post.date)}</p>
          <div
            className="prose mt-2 [&>:last-child]:mb-0"
            dangerouslySetInnerHTML={{ __html: post.preview }}
          />
        </li>
      ))}
    </ul>
  );
}

// The page's big title stays "writing"; the post's own title sits under the
// nav bar.
export function Post({ post }) {
  return (
    <>
      <h2 className="text-2xl font-semibold mt-6 mb-1">{post.title}</h2>
      <p className="text-sm text-muted mb-6">
        {formatDate(post.date)}
        {post.origin && <>. {post.origin}</>}
      </p>
      <article
        className="prose"
        dangerouslySetInnerHTML={{ __html: post.html }}
      />
    </>
  );
}
