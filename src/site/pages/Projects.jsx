import { useSyncExternalStore } from "react";
import { useSearchParams } from "react-router";
import { useContent } from "../content.js";
import { ProjectRow } from "../components/ProjectCard.jsx";

const noopSubscribe = () => () => {};

export default function Projects() {
  const { projects } = useContent();
  const [params, setParams] = useSearchParams();
  // The prerendered HTML has no query string, so render "all" until hydration has finished,
  // then follow ?category (useSyncExternalStore re-renders once the client snapshot differs).
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const requested = params.get("category");
  const active = hydrated && projects.categories.some((x) => x.id === requested) ? requested : "all";

  const select = (id) => {
    setParams(id === "all" ? {} : { category: id }, { replace: true, preventScrollReset: true });
  };
  const catName = (id) => projects.categories.find((c) => c.id === id)?.name || "";
  const shown = active === "all" ? projects.items : projects.items.filter((p) => p.category === active);
  const count = (id) => projects.items.filter((p) => p.category === id).length;

  const filters = [{ id: "all", name: "All", n: projects.items.length }, ...projects.categories.map((c) => ({ ...c, n: count(c.id) }))];

  return (
    <div className="page pb-24 pt-14 sm:pt-20">
      <h1 className="type-display text-[clamp(2.2rem,5vw,3.6rem)]">Projects</h1>
      <p className="mt-4 max-w-prose text-fog">
        Lab builds, documented designs and web tools. Labs are where I test a design before it goes anywhere near production.
      </p>

      <div role="group" aria-label="Filter by category" className="mt-10 flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={active === f.id}
            onClick={() => select(f.id)}
            className={`rounded border px-3 py-1.5 text-sm transition-colors ${
              active === f.id ? "border-signal bg-signal/10 text-mist" : "border-line text-fog hover:border-fog hover:text-mist"
            }`}
          >
            {f.name} <span className="ml-1 text-fog">{f.n}</span>
          </button>
        ))}
      </div>

      <p className="sr-only" aria-live="polite">
        {shown.length} projects shown
      </p>
      <div className="mt-8">
        {shown.map((p) => (
          <ProjectRow key={p.id} project={p} categoryName={catName(p.category)} />
        ))}
        {shown.length === 0 && <p className="border-t border-line py-10 text-fog">No projects in this category yet.</p>}
      </div>
    </div>
  );
}
