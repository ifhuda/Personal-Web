import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ExternalLink, Plus, RefreshCw } from "lucide-react";
import { api } from "../api.js";
import { useAdmin } from "../store.jsx";
import { Badge, Button, PageHeader } from "../ui.jsx";
import { timeAgo } from "../util.js";

const DEPLOY = {
  success: ["ok", "Live"],
  pending: ["warn", "Deploying"],
  failure: ["neutral", "Failed"],
  error: ["neutral", "Failed"],
};

export default function Overview() {
  const { files, session, lastSave } = useAdmin();
  const [history, setHistory] = useState(null);
  const [error, setError] = useState(null);
  const [tick, setTick] = useState(0); // bump to reload
  const load = () => setTick((n) => n + 1);

  useEffect(() => {
    let alive = true;
    api("overview").then(
      (h) => {
        if (!alive) return;
        setHistory(h);
        setError(null);
      },
      (e) => alive && setError(e.message)
    );
    return () => {
      alive = false;
    };
  }, [lastSave, tick]);
  // Poll while a deployment is running.
  useEffect(() => {
    if (history?.deploy?.state !== "pending") return;
    const t = setInterval(() => setTick((n) => n + 1), 15000);
    return () => clearInterval(t);
  }, [history]);

  const p = files.projects.data.items;
  const stats = [
    { label: "Projects", value: p.length, note: `${p.filter((x) => x.status === "draft").length} draft`, to: "/projects" },
    { label: "Client projects", value: files.clients.data.items.length, note: `${files.experience.data.items.length} roles`, to: "/clients" },
    { label: "Certifications", value: files.certifications.data.items.length, to: "/certifications" },
    { label: "Skills", value: files.skills.data.items.length, note: `${files.skills.data.categories.length} categories`, to: "/skills" },
  ];
  const last = history?.commits?.[0];
  const deploy = history?.deploy && DEPLOY[history.deploy.state];

  return (
    <div>
      <PageHeader title={`Welcome back, ${session.user}`} description="Everything you save is committed to GitHub; Vercel then rebuilds the static site." />

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <li key={s.label}>
            <Link to={s.to} className="block h-full rounded-lg border border-line p-4 hover:border-fog">
              <p className="text-sm text-fog">{s.label}</p>
              <p className="type-heading mt-1 text-3xl">{s.value}</p>
              {s.note && <p className="mt-1 text-xs text-fog">{s.note}</p>}
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <section className="rounded-lg border border-line p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="type-heading text-base">Recent content changes</h2>
            <Button size="sm" variant="ghost" onClick={load} aria-label="Refresh">
              <RefreshCw size={14} aria-hidden="true" /> Refresh
            </Button>
          </div>
          {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
          {!history && !error && <p className="mt-4 text-sm text-fog">Loading…</p>}
          {history && history.commits.length === 0 && <p className="mt-4 text-sm text-fog">No history available{session.backend === "local" ? " (local mode)" : ""}.</p>}
          {history && history.commits.length > 0 && (
            <>
              <p className="mt-3 text-sm">
                Last update <strong>{timeAgo(last.date)}</strong>
                {deploy && (
                  <span className="ml-3">
                    <Badge tone={deploy[0]}>{deploy[1]}</Badge>
                    {history.deploy.url && (
                      <a href={history.deploy.url} target="_blank" rel="noopener noreferrer" className="ml-2 text-xs text-signal underline underline-offset-2">
                        Deployment
                      </a>
                    )}
                  </span>
                )}
              </p>
              <ul className="mt-4 divide-y divide-line text-sm">
                {history.commits.map((c) => (
                  <li key={c.sha} className="flex items-center justify-between gap-4 py-2.5">
                    <span className="min-w-0 truncate">{c.message}</span>
                    <a href={c.url} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 text-xs text-fog hover:text-mist">
                      {timeAgo(c.date)} <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="rounded-lg border border-line p-5">
          <h2 className="type-heading text-base">Quick actions</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {[
              ["/projects?new=1", "Add a project"],
              ["/certifications?new=1", "Add a certification"],
              ["/experience?new=1", "Add a role"],
              ["/cv", "Upload a new CV"],
            ].map(([to, label]) => (
              <li key={to}>
                <Link to={to} className="flex items-center gap-2 rounded border border-line px-3 py-2.5 hover:border-fog">
                  <Plus size={15} className="text-signal" aria-hidden="true" /> {label}
                </Link>
              </li>
            ))}
            <li>
              <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded border border-line px-3 py-2.5 hover:border-fog">
                <ExternalLink size={15} className="text-signal" aria-hidden="true" /> Open the live site
              </a>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
