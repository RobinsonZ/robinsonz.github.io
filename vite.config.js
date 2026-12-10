import { createServer, defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { marked } from "marked";
import { viteSingleFile } from "vite-plugin-singlefile";
import { readFileSync, writeFileSync, mkdirSync, statSync } from "fs";
import { dirname } from "path";

// Define redirects: slug -> target URL
const redirects = {
  slate: "https://medium.com/@zkislakrobinson/developing-slate-f751be5fa3db",
  // The old Hugo blog lived at /blog; once it's down, its URLs land here.
  blog: "/writing/",
  "blog/posts": "/writing/",
  "blog/posts/framebuffer": "/writing/framebuffer/",
};

// Generate redirect HTML files from template
const generateRedirects = () => ({
  name: "generate-redirects",
  closeBundle() {
    const template = readFileSync("src/redirect.html", "utf-8");

    for (const [slug, url] of Object.entries(redirects)) {
      const html = template.replaceAll("{{REDIRECT_URL}}", url);

      // Output both slug.html and slug/index.html for flexible URL handling
      mkdirSync(dirname(`dist/${slug}`), { recursive: true });
      writeFileSync(`dist/${slug}.html`, html);
      mkdirSync(`dist/${slug}`, { recursive: true });
      writeFileSync(`dist/${slug}/index.html`, html);
    }
  },
});

// The resume's file size (e.g. "137 kB"), shown next to its link
const resumeSize = () => {
  const bytes = statSync("src/static/robinsonz-resume.pdf").size;
  return `${Math.round(bytes / 1000)}\u00a0kB`;
};

// `import { html, preview } from "./post.md"` gives the post rendered to
// HTML, plus a preview, also as HTML: its opening epigraph (a leading quote)
// and first paragraph, or its first two paragraphs if it has no epigraph. All
// at build time, so the browser never needs a Markdown parser.
const markdown = () => ({
  name: "markdown",
  transform(code, id) {
    if (!id.endsWith(".md")) return;
    const tokens = marked.lexer(code);
    const blocks = tokens.filter((t) => t.type !== "space");
    const epigraph = blocks[0]?.type === "blockquote" ? [blocks[0]] : [];
    const paragraphs = blocks
      .filter((t) => t.type === "paragraph")
      .slice(0, epigraph.length ? 1 : 2);
    const lead = [...epigraph, ...paragraphs];
    lead.links = tokens.links;
    return {
      code: [
        `export const html = ${JSON.stringify(marked.parse(code))};`,
        `export const preview = ${JSON.stringify(marked.parser(lead))};`,
      ].join("\n"),
      map: null,
    };
  },
});

const define = {
  __RESUME_SIZE__: JSON.stringify(resumeSize()),
  __BUILD_YEAR__: JSON.stringify(new Date().getFullYear()),
};

// Render every page to HTML at build time. The homepage becomes index.html;
// once that's built (with JS and CSS inlined), it's copied to <path>index.html
// for each other page, with that page's HTML and title swapped in. main.jsx
// then hydrates whichever page it lands on.
const prerender = () => {
  const placeholder = '<div id="root"></div>';
  const root = (html) => `<div id="root">${html}</div>`;
  const title = (text) => `<title>${text}</title>`;
  let rendered;

  return {
    name: "prerender",
    apply: "build",
    async transformIndexHtml(html) {
      const server = await createServer({
        configFile: false,
        root: "src",
        // Its own cache, and no dependency prebundling (SSR doesn't need it),
        // so a build doesn't disturb a running dev server's cache.
        cacheDir: "../node_modules/.vite-prerender",
        optimizeDeps: { noDiscovery: true, include: [] },
        define,
        plugins: [react(), markdown()],
        logLevel: "warn",
        server: { middlewareMode: true, hmr: false },
        appType: "custom",
      });
      try {
        const { routes, render } = await server.ssrLoadModule(
          "/entry-server.jsx",
        );
        rendered = Object.fromEntries(routes.map((r) => [r, render(r)]));
      } finally {
        await server.close();
      }
      if (!html.includes(placeholder)) {
        throw new Error(`prerender: ${placeholder} not found in index.html`);
      }
      const home = rendered["/"];
      return html
        .replace(placeholder, root(home.html))
        .replace(/<title>.*?<\/title>/, title(home.title));
    },
    closeBundle() {
      const home = rendered["/"];
      const built = readFileSync("dist/index.html", "utf-8");
      for (const [path, page] of Object.entries(rendered)) {
        if (path === "/") continue;
        const html = built
          .replace(root(home.html), () => root(page.html))
          .replace(title(home.title), () => title(page.title));
        if (!html.includes(root(page.html))) {
          throw new Error(`prerender: couldn't place ${path} in index.html`);
        }
        mkdirSync(`dist${path}`, { recursive: true });
        writeFileSync(`dist${path}index.html`, html);
      }
    },
  };
};

export default defineConfig({
  root: "src",
  publicDir: "static",
  build: {
    outDir: "../dist",
    emptyOutDir: true,
  },
  define,
  plugins: [
    react(),
    markdown(),
    prerender(),
    // Keep "/" as the base (the plugin defaults to "./") so asset URLs like
    // /fonts/... still resolve from pages in subfolders, e.g. /collection/.
    viteSingleFile({ overrideConfig: { base: "/" } }),
    generateRedirects(),
  ],
  server: {
    host: "127.0.0.1",
    port: 5173,
    open: true,
  },
});
