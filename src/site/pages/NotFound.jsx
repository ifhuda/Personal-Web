import { Link } from "react-router";

export default function NotFound() {
  return (
    <div className="page grid min-h-[60vh] content-center py-24">
      <p className="text-sm text-fog">404</p>
      <h1 className="type-display mt-3 text-[clamp(2.2rem,5vw,3.6rem)]">No route to this page</h1>
      <p className="mt-4 max-w-prose text-fog">The address may be mistyped, or the page was moved when the site was rebuilt.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/" className="btn-primary">
          Go to the home page
        </Link>
        <Link to="/projects" className="btn-ghost">
          Browse projects
        </Link>
      </div>
    </div>
  );
}
