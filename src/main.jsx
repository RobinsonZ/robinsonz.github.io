import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App, { pages, routeFor } from "./App.jsx";

const path = routeFor(location.pathname);
document.title = pages[path].title; // the build sets this already; dev doesn't

const root = document.getElementById("root");
const app = (
  <StrictMode>
    <App path={path} />
  </StrictMode>
);

// Built pages arrive prerendered; the dev server serves an empty #root.
if (root.hasChildNodes()) {
  hydrateRoot(root, app);
} else {
  createRoot(root).render(app);
}
