import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import {
  Award, Briefcase, Building2, ExternalLink, FileText, FolderKanban, GraduationCap, Image, LayoutDashboard, LogOut, Menu, Settings, User, Wrench, X,
} from "lucide-react";
import { useAdmin } from "./store.jsx";
import { Button, Spinner } from "./ui.jsx";

export const NAV = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/profile", label: "Profile", icon: User },
  { to: "/projects", label: "Projects", icon: FolderKanban },
  { to: "/experience", label: "Experience", icon: Briefcase },
  { to: "/clients", label: "Client work", icon: Building2 },
  { to: "/skills", label: "Skills", icon: Wrench },
  { to: "/certifications", label: "Certifications", icon: Award },
  { to: "/education", label: "Education", icon: GraduationCap },
  { to: "/cv", label: "CV", icon: FileText },
  { to: "/media", label: "Media library", icon: Image },
  { to: "/settings", label: "Website settings", icon: Settings },
];

function PublishBanner() {
  const { lastSave } = useAdmin();
  // Shown for each new save, hidden two minutes later.
  const [expired, setExpired] = useState(null);
  useEffect(() => {
    if (!lastSave) return;
    const t = setTimeout(() => setExpired(lastSave.at), 120000);
    return () => clearTimeout(t);
  }, [lastSave]);
  if (!lastSave || expired === lastSave.at) return null;
  return (
    <div role="status" className="border-b border-signal/30 bg-signal/10 px-5 py-2.5 text-sm">
      Saved to GitHub. Vercel is rebuilding the site; changes are usually live within 1–2 minutes.
      {lastSave.commitUrl && (
        <a href={lastSave.commitUrl} target="_blank" rel="noopener noreferrer" className="ml-2 text-signal underline underline-offset-2">
          View commit
        </a>
      )}
    </div>
  );
}

export default function Shell() {
  const { session, logout, files, loadError, loadContent } = useAdmin();
  // The mobile menu belongs to the page it was opened on, so navigating closes it.
  const { pathname } = useLocation();
  const [openOn, setOpenOn] = useState(null);
  const open = openOn === pathname;
  const setOpen = (v) => setOpenOn(v ? pathname : null);

  const nav = (
    <nav aria-label="Dashboard">
      <ul className="space-y-0.5">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded px-3 py-2 text-sm ${isActive ? "bg-signal/15 text-mist" : "text-fog hover:bg-panel hover:text-mist"}`
              }
            >
              <Icon size={16} aria-hidden="true" /> {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className={`${open ? "fixed inset-0 z-50 bg-abyss" : "hidden"} flex-col border-r border-line p-4 lg:sticky lg:top-0 lg:flex lg:h-screen`}>
        <div className="mb-6 flex items-center justify-between px-3">
          <p className="type-heading">Portfolio CMS</p>
          <button type="button" className="lg:hidden" aria-label="Close menu" onClick={() => setOpen(false)}>
            <X size={20} />
          </button>
        </div>
        {nav}
        <div className="mt-auto space-y-1 border-t border-line pt-4 text-sm">
          <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 rounded px-3 py-2 text-fog hover:bg-panel hover:text-mist">
            <ExternalLink size={16} aria-hidden="true" /> View live site
          </a>
          <button type="button" onClick={logout} className="flex w-full items-center gap-2.5 rounded px-3 py-2 text-fog hover:bg-panel hover:text-mist">
            <LogOut size={16} aria-hidden="true" /> Sign out
          </button>
          <p className="px-3 pt-2 text-xs text-fog">
            Signed in as {session.user}
            {session.backend === "local" && " (local files)"}
          </p>
        </div>
      </aside>
      <div className="min-w-0">
        <div className="flex items-center justify-between border-b border-line px-4 py-3 lg:hidden">
          <p className="type-heading">Portfolio CMS</p>
          <button type="button" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
            <Menu size={20} />
          </button>
        </div>
        <PublishBanner />
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
          {loadError ? (
            <div className="rounded-lg border border-red-500/40 p-5">
              <p className="font-medium">Couldn't load your content.</p>
              <p className="mt-1 text-sm text-fog">{loadError}</p>
              <Button className="mt-4" onClick={loadContent}>
                Try again
              </Button>
            </div>
          ) : files ? (
            <Outlet />
          ) : (
            <Spinner label="Loading content from GitHub" />
          )}
        </main>
      </div>
    </div>
  );
}
