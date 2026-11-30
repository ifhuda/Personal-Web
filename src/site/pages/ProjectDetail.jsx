import { useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { Github } from "../components/BrandIcons.jsx";
import { useContent, formatMonth } from "../content.js";
import { Img, RichText, Tags } from "../components/ui.jsx";
import Lightbox from "../components/Lightbox.jsx";
import NotFound from "./NotFound.jsx";

// Literal class names so Tailwind keeps them in the build.
const STORY_COLS = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3" };

export default function ProjectDetail() {
  const { slug } = useParams();
  const { projects } = useContent();
  const [open, setOpen] = useState(null);
  const idx = projects.items.findIndex((p) => p.slug === slug);
  const p = projects.items[idx];
  if (!p) return <NotFound />;

  const category = projects.categories.find((c) => c.id === p.category)?.name;
  const images = [p.thumbnail, ...p.gallery].filter(Boolean).map((src, i) => ({ src, alt: `${p.title}, image ${i + 1}` }));
  const prev = projects.items[idx - 1];
  const next = projects.items[idx + 1];
  const story = [
    ["Challenge", p.challenges],
    ["Solution", p.solutions],
    ["Result", p.results],
  ].filter(([, t]) => t);

  return (
    <article className="page pb-24 pt-10 sm:pt-14">
      <Link to="/projects" className="inline-flex items-center gap-1.5 text-sm text-fog hover:text-mist">
        <ArrowLeft size={15} aria-hidden="true" /> All projects
      </Link>
      <header className="mt-8 max-w-4xl">
        <p className="text-sm text-fog">
          {category && (
            <Link to={`/projects?category=${p.category}`} className="hover:text-mist">
              {category}
            </Link>
          )}
          {p.date && <span className="ml-3">{formatMonth(p.date)}</span>}
        </p>
        <h1 className="type-display mt-3 text-[clamp(2rem,4.6vw,3.4rem)]">{p.title}</h1>
        <p className="mt-5 max-w-prose text-lg text-fog">{p.summary}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          {p.projectUrl && (
            <a href={p.projectUrl} target="_blank" rel="noopener noreferrer" className="btn-primary">
              {p.projectUrl.toLowerCase().endsWith(".pdf") ? "Read the documentation (PDF)" : "Open project"} <ExternalLink size={15} aria-hidden="true" />
            </a>
          )}
          {p.githubUrl && (
            <a href={p.githubUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost">
              <Github size={15} aria-hidden="true" /> Source code
            </a>
          )}
        </div>
      </header>

      {p.thumbnail && (
        <button type="button" onClick={() => setOpen(0)} className="mt-10 block w-full rounded-lg border border-line" aria-label="Enlarge main image">
          <Img src={p.thumbnail} alt={p.title} ratio="16/9" eager className="rounded-lg" imgClassName="object-contain bg-panel" />
        </button>
      )}

      <div className="mt-12 grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <RichText text={p.description} className="max-w-prose text-[1.0625rem]" />
          {story.length > 0 && (
            <div className={`mt-12 grid gap-px overflow-hidden rounded-lg border border-line bg-line ${STORY_COLS[story.length]}`}>
              {story.map(([label, t]) => (
                <section key={label} className="bg-abyss p-5">
                  <h2 className="type-heading text-base text-signal">{label}</h2>
                  <RichText text={t} className="mt-2 text-sm" />
                </section>
              ))}
            </div>
          )}
        </div>
        <aside className="lg:col-span-4">
          <h2 className="text-sm font-medium">Technologies</h2>
          <Tags items={p.technologies} className="mt-3" />
        </aside>
      </div>

      {images.length > 1 && (
        <section className="mt-16" aria-labelledby="gallery-title">
          <h2 id="gallery-title" className="type-heading text-lg">
            Gallery
          </h2>
          <ul className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3">
            {images.map((img, i) => (
              <li key={img.src}>
                <button type="button" onClick={() => setOpen(i)} className="block w-full rounded border border-line" aria-label={`Enlarge ${img.alt}`}>
                  <Img src={img.src} alt="" ratio="16/10" className="rounded" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <nav aria-label="More projects" className="mt-20 grid gap-4 border-t border-line pt-8 sm:grid-cols-2">
        {prev ? (
          <Link to={`/projects/${prev.slug}`} className="group">
            <span className="text-xs text-fog">Previous</span>
            <span className="type-heading mt-1 block group-hover:text-signal">{prev.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link to={`/projects/${next.slug}`} className="group sm:text-right">
            <span className="text-xs text-fog">Next</span>
            <span className="type-heading mt-1 block group-hover:text-signal">{next.title}</span>
          </Link>
        )}
      </nav>
      <Lightbox images={images} index={open} onClose={() => setOpen(null)} onIndex={setOpen} />
    </article>
  );
}
