import { useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from "lucide-react";
import { useAdmin } from "./store.jsx";
import { Button, useToast } from "./ui.jsx";
import { slugify } from "./util.js";
import { SKILL_ICON_OPTIONS } from "./collections.jsx";

/** Add, rename, reorder and delete categories for projects or skills. Saved as one commit. */
export default function CategoryManager({ fileKey, itemNoun, withIcon }) {
  const { files, commit } = useAdmin();
  const toast = useToast();
  const data = files[fileKey].data;
  const [open, setOpen] = useState(false);
  const [cats, setCats] = useState(data.categories);
  const [saving, setSaving] = useState(false);
  // When the saved categories change (after a save or a reload), start from them again.
  const [base, setBase] = useState(data.categories);
  if (base !== data.categories) {
    setBase(data.categories);
    setCats(data.categories);
  }

  const dirty = JSON.stringify(cats) !== JSON.stringify(data.categories);
  const used = (id) => data.items.filter((x) => x.category === id).length;

  const update = (i, patch) => setCats((c) => c.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const move = (i, d) =>
    setCats((c) => {
      const n = [...c];
      [n[i], n[i + d]] = [n[i + d], n[i]];
      return n;
    });
  const add = () => setCats((c) => [...c, { id: "", name: "", ...(withIcon ? { icon: "network", order: c.length + 1 } : {}) }]);

  const save = async () => {
    const taken = new Set();
    const next = [];
    for (const c of cats) {
      const name = c.name.trim();
      if (!name) return toast.error("Every category needs a name.");
      let id = c.id || slugify(name);
      let n = 2;
      while (taken.has(id) || (!c.id && data.categories.some((x) => x.id === id))) id = `${slugify(name)}-${n++}`;
      taken.add(id);
      next.push({ ...c, id, name, ...(withIcon ? { order: next.length + 1 } : {}) });
    }
    setSaving(true);
    try {
      await commit(fileKey, (d) => ({ ...d, categories: next }), { message: `update ${fileKey} categories` });
      toast.success("Categories saved.");
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mb-8 rounded-lg border border-line">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between px-4 py-3 text-sm font-medium">
        Categories ({data.categories.length})
        <ChevronDown size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="border-t border-line p-4">
          <ul className="space-y-2">
            {cats.map((c, i) => (
              <li key={c.id || `new-${i}`} className="flex flex-wrap items-center gap-2">
                <div className="flex">
                  <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="p-1 text-fog disabled:opacity-25">
                    <ArrowUp size={14} />
                  </button>
                  <button type="button" aria-label="Move down" disabled={i === cats.length - 1} onClick={() => move(i, 1)} className="p-1 text-fog disabled:opacity-25">
                    <ArrowDown size={14} />
                  </button>
                </div>
                <input
                  aria-label="Category name"
                  value={c.name}
                  onChange={(e) => update(i, { name: e.target.value })}
                  placeholder="Category name"
                  className="min-w-[12rem] flex-1 rounded border border-line bg-abyss px-3 py-1.5 text-sm focus:border-signal focus:outline-hidden"
                />
                {withIcon && (
                  <select aria-label="Icon" value={c.icon} onChange={(e) => update(i, { icon: e.target.value })} className="rounded border border-line bg-abyss px-2 py-1.5 text-sm">
                    {SKILL_ICON_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                )}
                <span className="w-24 text-xs text-fog">
                  {c.id ? `${used(c.id)} ${itemNoun}${used(c.id) === 1 ? "" : "s"}` : "new"}
                </span>
                <button
                  type="button"
                  aria-label={`Delete ${c.name || "category"}`}
                  disabled={c.id && used(c.id) > 0}
                  title={c.id && used(c.id) > 0 ? `Move its ${itemNoun}s to another category first` : "Delete"}
                  onClick={() => setCats((x) => x.filter((_, j) => j !== i))}
                  className="p-1.5 text-fog hover:text-red-400 disabled:opacity-25"
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" onClick={add}>
              <Plus size={14} aria-hidden="true" /> Add category
            </Button>
            {dirty && (
              <>
                <Button size="sm" onClick={() => setCats(data.categories)}>
                  Discard
                </Button>
                <Button size="sm" variant="primary" loading={saving} onClick={save}>
                  Save categories
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
