import { Link } from "react-router";
import { useContent } from "../content.js";
import { Section } from "../components/ui.jsx";
import { FeaturedProject, ProjectRow } from "../components/ProjectCard.jsx";

export default function Projects() {
  const { projects } = useContent();
  const catName = (id) => projects.categories.find((c) => c.id === id)?.name || "";
  const featured = projects.items.filter((p) => p.featured);
  const [lead, ...rest] = featured.length ? featured : projects.items;
  if (!lead) return null;

  return (
    <Section id="projects" title="Selected projects" intro="Lab builds and documented designs. Labs are where a design gets tested before production.">
      <FeaturedProject project={lead} categoryName={catName(lead.category)} />
      <div className="mt-12">
        {rest.slice(0, 3).map((p) => (
          <ProjectRow key={p.id} project={p} categoryName={catName(p.category)} />
        ))}
      </div>
      <Link to="/projects" className="btn-ghost mt-8">
        See all {projects.items.length} projects
      </Link>
    </Section>
  );
}
