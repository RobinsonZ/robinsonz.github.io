import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import App, { pages } from "./App.jsx";

// Called at build time to fill in #root, so pages work before (and without) JS.
export const routes = Object.keys(pages);

export function render(path) {
  return {
    title: pages[path].title,
    html: renderToString(
      <StrictMode>
        <App path={path} />
      </StrictMode>,
    ),
  };
}
