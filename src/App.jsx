import { Fragment, useEffect, useState } from "react";
import Collection, { collectionImages } from "./Collection.jsx";
import Writing, { Post, posts } from "./Writing.jsx";

// Middot separator. The trailing regular space is part of it, so lines can
// still wrap after it.
const Sep = () => <>&nbsp;&middot;&nbsp; </>;

// Same style as the name at the top of the homepage.
function PageTitle({ children }) {
  return <h1 className="text-4xl font-semibold mb-2">{children}</h1>;
}

function SectionHeader({ href, children }) {
  return (
    <h2 className="text-lg italic mt-6 mb-3">
      {href ? <a href={href}>{children}</a> : children}
    </h2>
  );
}

const navItems = [
  { href: "/", label: "home" },
  { href: "/collection/", label: "collection" },
  { href: "/writing/", label: "writing" },
];

// Top bar on every page. The current page shows as plain text.
function NavBar({ path }) {
  return (
    <nav className="text-lg italic mb-4">
      {navItems.map(({ href, label }, i) => (
        <Fragment key={label}>
          {i > 0 && <Sep />}
          {href === path ? (
            <span aria-current="page">{label}</span>
          ) : (
            <a href={href}>{label}</a>
          )}
        </Fragment>
      ))}
    </nav>
  );
}

// One line: email · X · resume. Each piece stays whole if the line wraps.
function Header() {
  return (
    <header className="mb-7">
      <p>
        <span className="whitespace-nowrap">z [at] robinsonz [dot] me</span>
        <Sep />
        <span className="whitespace-nowrap">
          X <a href="https://x.com/zackR154/">@zackR154</a>
        </span>
        <Sep />
        <span className="whitespace-nowrap">
          <a href="/robinsonz-resume.pdf">resume</a>&nbsp;({__RESUME_SIZE__}
          &nbsp;pdf)
        </span>
      </p>
    </header>
  );
}

// Starts at the build year so hydration matches the prerendered HTML, then
// catches up if the page is viewed in a later year.
function CopyrightYear() {
  const [year, setYear] = useState(__BUILD_YEAR__);
  useEffect(() => setYear(new Date().getFullYear()), []);
  return year;
}

// "Switch to dark mode." in the footer. The prerendered page assumes light;
// after hydrating it reads the theme the script in index.html applied.
function ThemeSwitch() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", next ? "#141414" : "#ffffff");
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {}
    setDark(next);
  };

  return (
    <>
      Switch to{" "}
      <button type="button" className="link" onClick={toggle}>
        {dark ? "light" : "dark"} mode
      </button>
      .
    </>
  );
}

function Footer() {
  return (
    <footer className="text-sm mt-8">
      <p>
        &copy; <CopyrightYear /> Zack Robinson. Set in{" "}
        <a href="https://overpassfont.org/">Overpass</a>. <ThemeSwitch /> View
        the source code on{" "}
        <a href="https://github.com/RobinsonZ/robinsonz.github.io">GitHub</a>.
      </p>
    </footer>
  );
}

// Once the page has loaded and the browser is idle, fetch these images in the
// background so they're cached by the time someone clicks over. Skipped when
// the visitor has asked to save data or is on a very slow connection.
function usePreloadImages(urls) {
  useEffect(() => {
    const connection = navigator.connection;
    if (connection?.saveData || /2g/.test(connection?.effectiveType ?? "")) {
      return;
    }
    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 200));
    const preload = () =>
      idle(() => {
        for (const url of urls) new Image().src = url;
      });
    if (document.readyState === "complete") preload();
    else addEventListener("load", preload, { once: true });
    return () => removeEventListener("load", preload);
  }, [urls]);
}

function Home() {
  usePreloadImages(collectionImages);
  return (
    <>
      <Header />
      <p className="mb-4">Hi, I'm Zack. I like using technology to solve problems and explore the universe.</p>
      <p className="mb-4">
        I lead a small team at <a href="https://www.spacex.com/">SpaceX</a>{" "}
        focused on delivering{" "}
        <a href="https://www.starlink.com/">Internet from space</a> to our
        largest and most complex customers. If you'd like to hear more about
        what I'm working on lately,{" "}
        <a href="https://job-boards.greenhouse.io/spacex/jobs/8927257002">
          we're hiring
        </a>
        .
      </p>
      <p className="mb-4">
        I grew up in Portland, Oregon, and now live in San&nbsp;Francisco.
      </p>      
    </>
  );
}

// Each page is prerendered to <path>index.html at build time.
//   title:   the browser tab title
//   heading: the big title at the top of the page, above the nav bar
//   width:   optional max-width class for the page; defaults to max-w-3xl
export const pages = {
  "/": { title: "Zack Robinson", heading: "Zack Robinson", Page: Home },
  "/collection/": {
    title: "collection · Zack Robinson",
    heading: "collection",
    Page: Collection,
  },
  "/writing/": {
    title: "writing · Zack Robinson",
    heading: "writing",
    Page: Writing,
  },
  ...Object.fromEntries(
    posts.map((post) => [
      `/writing/${post.slug}/`,
      {
        title: `${post.shortTitle} · Zack Robinson`,
        heading: "writing",
        Page: () => <Post post={post} />,
      },
    ]),
  ),
};

// "/collection", "/collection/index.html" -> "/collection/"
export function routeFor(pathname) {
  const path = pathname.replace(/index\.html$/, "").replace(/\/?$/, "/");
  return path in pages ? path : "/";
}

export default function App({ path }) {
  const { heading, Page, width = "max-w-3xl" } = pages[path];
  return (
    <main className={`${width} mx-auto px-4 py-6`}>
      <PageTitle>{heading}</PageTitle>
      <NavBar path={path} />
      <Page />
      <Footer />
    </main>
  );
}
