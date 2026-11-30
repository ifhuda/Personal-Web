import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { Eye, X } from "lucide-react";
import App from "../site/App.jsx";
import { toPublicContent } from "@shared/public-content.js";
import { mediaUrl } from "./api.js";
import { useAdmin } from "./store.jsx";

// Images uploaded since the last deployment only exist in the repository; show them from there.
function useUploadFallback(container) {
  useEffect(() => {
    const el = container.current;
    if (!el) return;
    const onError = (e) => {
      const img = e.target;
      if (img.tagName === "IMG") {
        const src = img.getAttribute("src");
        if (src?.startsWith("/uploads/")) img.src = mediaUrl(src);
      }
    };
    el.addEventListener("error", onError, true);
    return () => el.removeEventListener("error", onError, true);
  }, [container]);
}

/**
 * Renders the real public site with unsaved changes applied.
 * The site runs in its own React root so its router is independent of the admin's.
 */
function PreviewFrame({ content, route }) {
  const host = useRef(null);
  const root = useRef(null);
  useUploadFallback(host);
  useEffect(() => {
    root.current = createRoot(host.current);
    return () => {
      const r = root.current;
      setTimeout(() => r.unmount());
    };
  }, []);
  useEffect(() => {
    root.current.render(
      <MemoryRouter key={route} initialEntries={[route]}>
        <App content={content} syncTitle={false} />
      </MemoryRouter>
    );
  }, [content, route]);
  return <div ref={host} className="min-h-full bg-abyss" />;
}

export function PreviewOverlay({ overrides = {}, initialRoute = "/", onClose }) {
  const { files } = useAdmin();
  const [route, setRoute] = useState(initialRoute);
  const [drafts, setDrafts] = useState(initialRoute.startsWith("/projects/"));
  const raw = Object.fromEntries(Object.entries(files).map(([k, v]) => [k, overrides[k] ?? v.data]));
  const content = toPublicContent(raw, { includeDrafts: drafts });
  const routes = [
    ["/", "Home"],
    ["/projects", "Projects"],
    ["/resume", "Resume"],
    ...raw.projects.items.map((p) => [`/projects/${p.slug}`, `Project: ${p.title}${p.status === "draft" ? " (draft)" : ""}`]),
  ];

  // A modal <dialog> so the preview sits above any editor dialog that opened it (top layer).
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label="Preview"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-0 h-screen max-h-none w-screen max-w-none bg-abyss p-0 text-mist"
    >
     <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-3 border-b border-line bg-panel px-4 py-2.5 text-sm">
        <span className="inline-flex items-center gap-2 font-medium">
          <Eye size={16} className="text-signal" aria-hidden="true" /> Preview
        </span>
        <span className="text-fog">Unsaved changes included. Nothing is published until you save.</span>
        <select value={route} onChange={(e) => setRoute(e.target.value)} className="ml-auto max-w-xs rounded border border-line bg-abyss px-2 py-1.5" aria-label="Page">
          {routes.map(([r, l]) => (
            <option key={r} value={r}>
              {l}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={drafts} onChange={(e) => setDrafts(e.target.checked)} /> Show draft projects
        </label>
        <button type="button" onClick={onClose} className="inline-flex items-center gap-1.5 rounded border border-line px-2.5 py-1.5 hover:border-fog">
          <X size={15} aria-hidden="true" /> Close
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        <PreviewFrame content={content} route={route} />
      </div>
     </div>
    </dialog>
  );
}
