import { useEffect, useMemo, useState } from "react";
import { FileText, Trash2 } from "lucide-react";
import { api } from "../api.js";
import { useAdmin } from "../store.jsx";
import { Badge, Button, EmptyState, PageHeader, Spinner, useConfirm, useToast } from "../ui.jsx";
import { AdminImg } from "../fields.jsx";
import { formatBytes } from "../util.js";

function usedPaths(files) {
  const out = new Set();
  const walk = (v) => {
    if (typeof v === "string" && v.startsWith("/uploads/")) out.add(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  Object.values(files).forEach((f) => walk(f.data));
  return out;
}

export default function MediaPage() {
  const { files } = useAdmin();
  const toast = useToast();
  const confirm = useConfirm();
  const [list, setList] = useState(null);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("all");

  const [tick, setTick] = useState(0); // bump to reload
  const load = () => {
    setError(null);
    setTick((n) => n + 1);
  };
  useEffect(() => {
    let alive = true;
    api("media?list=1").then(
      (r) => alive && setList(r.files),
      (e) => alive && setError(e.message)
    );
    return () => {
      alive = false;
    };
  }, [tick]);

  const used = useMemo(() => usedPaths(files), [files]);
  const shown = (list || []).filter((f) => (filter === "unused" ? !used.has(f.path) : filter === "all" ? true : f.path.startsWith(`/uploads/${filter}/`)));
  const unusedCount = (list || []).filter((f) => !used.has(f.path)).length;

  const remove = async (f) => {
    if (used.has(f.path)) return toast.error("This file is still used on the site. Remove it from the content first.");
    if (!(await confirm({ title: "Delete file?", message: `${f.path} will be deleted from the repository.`, confirmLabel: "Delete", danger: true }))) return;
    try {
      await api("media", { method: "DELETE", body: { path: f.path } });
      setList((l) => l.filter((x) => x.path !== f.path));
      toast.success("File deleted.");
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div>
      <PageHeader title="Media library" description="Every uploaded image and PDF. Unused files can be deleted to keep the repository small." />
      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        {["all", "unused", "projects", "certificates", "profile", "cv", "docs", "site"].map((f) => (
          <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={`rounded border px-3 py-1.5 ${filter === f ? "border-signal bg-signal/10" : "border-line text-fog hover:text-mist"}`}>
            {f === "unused" ? `Unused (${unusedCount})` : f[0].toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>
      {error && (
        <p className="text-sm text-red-400">
          {error} <Button size="sm" onClick={load}>Retry</Button>
        </p>
      )}
      {!list && !error && <Spinner label="Loading files" />}
      {list && shown.length === 0 && <EmptyState title="No files here">{filter === "unused" ? "Every uploaded file is in use." : "Upload files from the content editors."}</EmptyState>}
      {list && shown.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((f) => (
            <li key={f.path} className="overflow-hidden rounded-lg border border-line">
              <div className="grid aspect-[4/3] place-items-center bg-panel">
                {f.path.endsWith(".pdf") ? <FileText size={30} className="text-fog" aria-hidden="true" /> : <AdminImg src={f.path} className="h-full w-full object-cover" />}
              </div>
              <div className="flex items-start justify-between gap-2 p-2.5">
                <div className="min-w-0">
                  <p className="truncate text-xs" title={f.path}>
                    {f.path.split("/").pop()}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-fog">
                    {formatBytes(f.size)} {used.has(f.path) ? <Badge tone="ok">In use</Badge> : <Badge>Unused</Badge>}
                  </p>
                </div>
                <button type="button" onClick={() => remove(f)} aria-label={`Delete ${f.path}`} disabled={used.has(f.path)} className="p-1 text-fog hover:text-red-400 disabled:opacity-25">
                  <Trash2 size={14} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
