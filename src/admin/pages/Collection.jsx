import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { ArrowDown, ArrowUp, Eye, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useAdmin, ConflictError } from "../store.jsx";
import { Button, EmptyState, Modal, PageHeader, useConfirm, useToast } from "../ui.jsx";
import { FormFields, issuesToErrors, useForm } from "../fields.jsx";
import { PreviewOverlay } from "../Preview.jsx";
import { slugify } from "../util.js";

const PAGE_SIZE = 10;

function ItemEditor({ config, data, item, isNew, onClose }) {
  const { commit } = useAdmin();
  const toast = useToast();
  const form = useForm(item);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);
  const fields = config.fields(data);

  const finalize = (values) => {
    const v = structuredClone(values);
    if (isNew) {
      if ("slug" in v && !v.slug) v.slug = slugify(v.title || "");
      const base = v.slug || slugify(config.idFrom(v));
      let id = base || `item-${data[config.list].length + 1}`;
      let n = 2;
      while (data[config.list].some((x) => x.id === id)) id = `${base}-${n++}`;
      v.id = id;
      if ("slug" in v && !values.slug) v.slug = id;
    }
    return v;
  };

  const validate = (v) => {
    const res = config.schema.safeParse(v);
    const errors = res.success ? {} : issuesToErrors(res.error.issues);
    if ("slug" in v && data[config.list].some((x) => x.slug === v.slug && x.id !== v.id)) errors.slug = "Another project already uses this URL";
    config.extraValidate?.(v, errors);
    return errors;
  };

  const save = async () => {
    const v = finalize(form.values);
    const errors = validate(v);
    if (Object.keys(errors).length) {
      form.setErrors(errors);
      toast.error("Some fields need fixing before saving.");
      return;
    }
    setSaving(true);
    try {
      await commit(
        config.key,
        (d) => {
          const i = d[config.list].findIndex((x) => x.id === v.id);
          if (i >= 0) d[config.list][i] = v;
          else {
            // New items go to the top so they are visible right away; shift the rest down.
            d[config.list].forEach((x) => (x.order += 1));
            d[config.list].push({ ...v, order: 1 });
          }
          return d;
        },
        { item: isNew ? null : { list: config.list, id: v.id }, message: `${isNew ? "add" : "update"} ${config.singular} "${config.label(v)}"` }
      );
      toast.success(`${isNew ? "Added" : "Saved"} “${config.label(v)}”.`);
      form.setDirty(false);
      onClose();
    } catch (e) {
      if (e instanceof ConflictError) toast.error(e.message, { timeout: 0 });
      else if (e.body?.issues) {
        form.setErrors(issuesToErrors(e.body.issues.filter((i) => i.path.startsWith(`${config.list}.`)).map((i) => ({ ...i, path: i.path.split(".").slice(2).join(".") }))));
        toast.error(e.message);
      } else toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const close = () => {
    if (form.dirty && !window.confirm("Discard your unsaved changes?")) return;
    onClose();
  };

  const draftData = () => {
    const v = finalize(form.values);
    const d = structuredClone(data);
    const i = d[config.list].findIndex((x) => x.id === v.id);
    if (i >= 0) d[config.list][i] = v;
    else d[config.list].push(v);
    return { d, v };
  };

  return (
    <>
      <Modal
        open
        wide
        onClose={close}
        title={isNew ? `Add ${config.singular}` : `Edit ${config.singular}`}
        footer={
          <>
            {config.previewRoute && (
              <Button variant="ghost" className="mr-auto" onClick={() => setPreview(true)}>
                <Eye size={15} aria-hidden="true" /> Preview
              </Button>
            )}
            <Button onClick={close}>Cancel</Button>
            <Button variant="primary" loading={saving} onClick={save}>
              {isNew ? `Add ${config.singular}` : "Save changes"}
            </Button>
          </>
        }
      >
        <FormFields fields={fields} values={form.values} errors={form.errors} onChange={form.onChange} />
      </Modal>
      {preview &&
        (() => {
          const { d, v } = draftData();
          return <PreviewOverlay overrides={{ [config.key]: d }} initialRoute={config.previewRoute(v)} onClose={() => setPreview(false)} />;
        })()}
    </>
  );
}

export default function Collection({ config, extra }) {
  const { files, commit } = useAdmin();
  const toast = useToast();
  const confirm = useConfirm();
  const data = files[config.key].data;
  const items = data[config.list];

  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({});
  const [page, setPage] = useState(1);
  // Quick actions link here with ?new=1 to open the "add" form directly.
  const [params, setParams] = useSearchParams();
  const newItem = () => ({ item: { ...config.newItem(data), order: 1 }, isNew: true });
  const [editing, setEditing] = useState(() => (params.get("new") ? newItem() : null)); // { item, isNew }
  useEffect(() => {
    if (params.get("new")) setParams({}, { replace: true });
  }, [params, setParams]);
  const [order, setOrder] = useState(null); // ids while reordering
  const [savingOrder, setSavingOrder] = useState(false);

  const sorted = useMemo(() => [...items].sort((a, b) => a.order - b.order), [items]);
  const rows = useMemo(() => {
    const list = order ? order.map((id) => items.find((x) => x.id === id)).filter(Boolean) : sorted;
    const q = query.trim().toLowerCase();
    return list.filter(
      (it) =>
        (!q || config.searchText(it).toLowerCase().includes(q)) &&
        Object.entries(filters).every(([k, v]) => !v || String(it[k]) === v)
    );
  }, [order, items, sorted, query, filters, config]);

  const filtered = query || Object.values(filters).some(Boolean);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const move = (id, dir) => {
    const ids = order || sorted.map((x) => x.id);
    const i = ids.indexOf(id);
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    const next = [...ids];
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
  };

  const saveOrder = async () => {
    setSavingOrder(true);
    try {
      await commit(
        config.key,
        (d) => {
          const pos = new Map(order.map((id, i) => [id, i + 1]));
          d[config.list].forEach((x) => (x.order = pos.get(x.id) ?? x.order + order.length));
          return d;
        },
        { message: `reorder ${config.title.toLowerCase()}` }
      );
      setOrder(null);
      toast.success("Order saved.");
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSavingOrder(false);
    }
  };

  const remove = async (item) => {
    const ok = await confirm({
      title: `Delete ${config.singular}?`,
      message: `“${config.label(item)}” will be removed from the website after the next deployment. Uploaded images stay in the media library.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      await commit(config.key, (d) => ({ ...d, [config.list]: d[config.list].filter((x) => x.id !== item.id) }), {
        item: { list: config.list, id: item.id },
        message: `delete ${config.singular} "${config.label(item)}"`,
      });
      toast.success(`Deleted “${config.label(item)}”.`);
    } catch (e) {
      toast.error(e.message);
    }
  };

  const add = () => setEditing(newItem());

  return (
    <div>
      <PageHeader
        title={config.title}
        description={config.description}
        actions={
          <Button variant="primary" onClick={add}>
            <Plus size={16} aria-hidden="true" /> Add {config.singular}
          </Button>
        }
      />
      {extra}

      {items.length === 0 ? (
        <EmptyState title={`No ${config.title.toLowerCase()} yet`} action={<Button variant="primary" onClick={add}>Add your first {config.singular}</Button>}>
          {config.emptyHint}
        </EmptyState>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <label className="relative min-w-[14rem] flex-1">
              <span className="sr-only">Search</span>
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fog" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={`Search ${config.title.toLowerCase()}`}
                className="w-full rounded border border-line bg-abyss py-2 pl-9 pr-3 text-sm focus:border-signal focus:outline-hidden"
              />
            </label>
            {(config.filters?.(data) || []).map((f) => (
              <select
                key={f.name}
                aria-label={f.label}
                value={filters[f.name] || ""}
                onChange={(e) => {
                  setFilters((x) => ({ ...x, [f.name]: e.target.value }));
                  setPage(1);
                }}
                className="rounded border border-line bg-abyss px-3 py-2 text-sm"
              >
                <option value="">{f.label}: all</option>
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ))}
            {order && (
              <div className="flex gap-2">
                <Button onClick={() => setOrder(null)}>Cancel</Button>
                <Button variant="primary" loading={savingOrder} onClick={saveOrder}>
                  Save order
                </Button>
              </div>
            )}
          </div>

          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full text-left text-sm">
              <thead className="bg-panel text-xs text-fog">
                <tr>
                  <th scope="col" className="w-20 px-3 py-2.5 font-medium">
                    <span className="sr-only">Order</span>
                  </th>
                  {config.columns.map((c) => (
                    <th key={c.label} scope="col" className="px-3 py-2.5 font-medium">
                      {c.label}
                    </th>
                  ))}
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visible.map((it) => (
                  <tr key={it.id} className="align-middle hover:bg-panel/50">
                    <td className="px-3 py-2">
                      <div className="flex">
                        <button type="button" disabled={filtered} aria-label={`Move ${config.label(it)} up`} onClick={() => move(it.id, -1)} className="rounded p-1 text-fog hover:text-mist disabled:opacity-25">
                          <ArrowUp size={14} />
                        </button>
                        <button type="button" disabled={filtered} aria-label={`Move ${config.label(it)} down`} onClick={() => move(it.id, 1)} className="rounded p-1 text-fog hover:text-mist disabled:opacity-25">
                          <ArrowDown size={14} />
                        </button>
                      </div>
                    </td>
                    {config.columns.map((c) => (
                      <td key={c.label} className="px-3 py-2">
                        {c.render(it, data)}
                      </td>
                    ))}
                    <td className="whitespace-nowrap px-3 py-2 text-right">
                      <button type="button" onClick={() => setEditing({ item: structuredClone(it), isNew: false })} className="rounded p-1.5 text-fog hover:text-mist" aria-label={`Edit ${config.label(it)}`}>
                        <Pencil size={15} />
                      </button>
                      <button type="button" onClick={() => remove(it)} className="rounded p-1.5 text-fog hover:text-red-400" aria-label={`Delete ${config.label(it)}`}>
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
                {visible.length === 0 && (
                  <tr>
                    <td colSpan={config.columns.length + 2} className="px-3 py-10 text-center text-fog">
                      Nothing matches your search or filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-fog">
            <p>
              {rows.length} of {items.length} shown{filtered ? ". Clear search and filters to reorder." : ". Use the arrows to reorder, then save."}
            </p>
            {pages > 1 && (
              <div className="flex items-center gap-2">
                <Button size="sm" disabled={current === 1} onClick={() => setPage(current - 1)}>
                  Previous
                </Button>
                <span>
                  Page {current} of {pages}
                </span>
                <Button size="sm" disabled={current === pages} onClick={() => setPage(current + 1)}>
                  Next
                </Button>
              </div>
            )}
          </div>
        </>
      )}

      {editing && <ItemEditor config={config} data={data} item={editing.item} isNew={editing.isNew} onClose={() => setEditing(null)} />}
    </div>
  );
}

