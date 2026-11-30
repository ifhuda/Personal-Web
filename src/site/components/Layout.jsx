import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { Menu, Moon, Sun, X } from "lucide-react";
import { useContent } from "../content.js";
import { SocialIcon } from "./ui.jsx";

const NAV = [
  { href: "/#about", label: "About", section: "about" },
  { href: "/#skills", label: "Skills", section: "skills" },
  { href: "/#experience", label: "Experience", section: "experience" },
  { href: "/projects", label: "Projects", section: "projects" },
  { href: "/#certifications", label: "Certifications", section: "certifications" },
  { href: "/resume", label: "Resume" },
  { href: "/#contact", label: "Contact", section: "contact" },
];

function ThemeToggle() {
  const [theme, setTheme] = useState(null);
  useEffect(() => setTheme(document.documentElement.getAttribute("data-theme")), []);
  const next = theme === "light" ? "dark" : "light";
  const toggle = () => {
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* storage unavailable: theme still applies for this visit */
    }
    setTheme(next);
  };
  return (
    <button
      type="button"
      onClick={toggle}
      className="grid h-9 w-9 place-items-center rounded text-fog hover:text-mist"
      aria-label={`Switch to ${next} theme`}
    >
      {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
    </button>
  );
}

function SiteHeader() {
  const { profile, settings } = useContent();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname, location.hash]);

  const items = NAV.filter((n) => !n.section || settings.sections[n.section] !== false);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-line/60 bg-abyss/85 backdrop-blur">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded focus:bg-panel focus:px-3 focus:py-2">
        Skip to content
      </a>
      <div className="page flex h-16 items-center justify-between gap-4">
        <Link to="/" className="type-heading text-base">
          {profile.name}
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1 text-sm">
            {items.map((n) => (
              <li key={n.href}>
                {n.href.startsWith("/#") ? (
                  <a href={n.href} className="rounded px-3 py-2 text-fog hover:text-mist">
                    {n.label}
                  </a>
                ) : (
                  <NavLink
                    to={n.href}
                    className={({ isActive }) => `rounded px-3 py-2 hover:text-mist ${isActive ? "text-mist" : "text-fog"}`}
                  >
                    {n.label}
                  </NavLink>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <button
            type="button"
            className="grid h-9 w-9 place-items-center rounded text-fog hover:text-mist lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Main" className="border-t border-line/60 lg:hidden">
          <ul className="page grid gap-1 py-3">
            {items.map((n) => (
              <li key={n.href}>
                <a href={n.href} className="block rounded px-2 py-2.5 text-mist hover:bg-panel">
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}

function SiteFooter() {
  const { profile, settings, buildTime } = useContent();
  const year = new Date(buildTime).getFullYear();
  return (
    <footer className="no-print border-t border-line/60">
      <div className="page grid gap-8 py-12 sm:grid-cols-2">
        <div>
          <p className="type-heading">{profile.name}</p>
          <p className="mt-1 text-sm text-fog">{profile.title}</p>
          {settings.footer.text && <p className="mt-4 max-w-sm text-sm text-fog">{settings.footer.text}</p>}
        </div>
        <div className="flex flex-col gap-6 sm:items-end">
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-fog sm:justify-end">
              {NAV.filter((n) => !n.section || settings.sections[n.section] !== false).map((n) => (
                <li key={n.href}>
                  <a href={n.href} className="hover:text-mist">
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <ul className="flex gap-2">
            {profile.socials.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="grid h-9 w-9 place-items-center rounded border border-line text-fog hover:text-mist">
                  <SocialIcon platform={s.platform} size={16} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="page flex flex-wrap justify-between gap-2 border-t border-line/60 py-5 text-xs text-fog">
        <p>© {year} {profile.name}</p>
        {settings.footer.showLastUpdated && <p>Last updated <time dateTime={buildTime}>{new Date(buildTime).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" })}</time></p>}
      </div>
    </footer>
  );
}

export default function Layout({ children }) {
  const { pathname, hash } = useLocation();
  // Scroll handling for client-side navigation (anchors on the home page, top on new pages).
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) el.scrollIntoView();
    } else window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
