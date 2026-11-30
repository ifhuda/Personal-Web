import { Link } from "react-router";
import { Img, Tags } from "./ui.jsx";
import { formatMonth } from "../content.js";

export function ProjectRow({ project, categoryName }) {
  return (
    <article className="group relative grid gap-5 border-t border-line py-7 sm:grid-cols-[minmax(0,15rem)_1fr]">
      <Img src={project.thumbnail} alt="" ratio="16/10" className="rounded border border-line" imgClassName="transition-transform duration-300 group-hover:scale-[1.02]" />
      <div className="min-w-0">
        <p className="text-xs text-fog">
          {categoryName}
          {project.date && <span className="ml-3">{formatMonth(project.date)}</span>}
        </p>
        <h3 className="type-heading mt-1.5 text-lg">
          <Link to={`/projects/${project.slug}`} className="after:absolute after:inset-0 hover:text-signal">
            {project.title}
          </Link>
        </h3>
        <p className="mt-2 max-w-prose text-sm text-fog">{project.summary}</p>
        <Tags items={project.technologies.slice(0, 6)} className="mt-4" />
      </div>
    </article>
  );
}

export function FeaturedProject({ project, categoryName }) {
  return (
    <article className="group relative grid gap-6 md:grid-cols-5">
      <Img src={project.thumbnail} alt="" ratio="16/10" className="rounded-lg border border-line md:col-span-3" imgClassName="transition-transform duration-300 group-hover:scale-[1.02]" />
      <div className="md:col-span-2 md:py-2">
        <p className="text-xs text-fog">
          {categoryName}
          {project.date && <span className="ml-3">{formatMonth(project.date)}</span>}
        </p>
        <h3 className="type-heading mt-2 text-xl">
          <Link to={`/projects/${project.slug}`} className="after:absolute after:inset-0 hover:text-signal">
            {project.title}
          </Link>
        </h3>
        <p className="mt-3 text-fog">{project.summary}</p>
        <Tags items={project.technologies} className="mt-5" />
      </div>
    </article>
  );
}
