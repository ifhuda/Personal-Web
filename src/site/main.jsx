import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import content from "virtual:content";
import App from "./App.jsx";
import "../styles/site.css";

const root = document.getElementById("root");
const app = (
  <StrictMode>
    <BrowserRouter>
      <App content={content} />
    </BrowserRouter>
  </StrictMode>
);

// Production pages are prerendered → hydrate. In `vite dev` the root is empty → render.
if (root.hasChildNodes()) hydrateRoot(root, app);
else createRoot(root).render(app);
