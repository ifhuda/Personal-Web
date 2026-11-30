import { useState } from "react";
import { CheckCircle2, Download, Eye, Trash2 } from "lucide-react";
import { useAdmin } from "../store.jsx";
import { api, mediaUrl } from "../api.js";
import { Badge, Button, EmptyState, Modal, PageHeader, useConfirm, useToast } from "../ui.jsx";
import { UploadButton } from "../fields.jsx";
import { slugify } from "../util.js";

export default function CvPage() {
  const { files, commit } = useAdmin();
  const toast = useToast();
  const confirm = useConfirm();
  const cv = files.settings.data.cv;
  const [viewing, setViewing] = useState(null);
  const [busy, setBusy] = useState(null);

  const save = async (mutate, message, done) => {
    try {
      await commit("settings", (d) => ({ ...d, cv: mutate(d.cv) }), { message });
      toast.success(done);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  const onUploaded = async (path, { file }) => {
    const label = file.name.replace(/\.pdf$/i, "");
    const id = `${slugify(label) || "cv"}-${Date.now().toString(36)}`;
    const entry = { id, label: label.slice(0, 80), path, uploadedAt: new Date().toISOString().slice(0, 10) };
    const makeActive = cv.files.length === 0 || (await confirm({ title: "Use this CV on the site?", message: `Make “${entry.label}” the CV visitors download?`, confirmLabel: "Set as active" }));
    setBusy("upload");
    await save((c) => ({ files: [entry, ...c.files], active: makeActive ? id : c.active }), `add CV ${entry.label}`, makeActive ? "CV uploaded and set as active." : "CV uploaded.");
  };

  const setActive = (f) => {
    setBusy(f.id);
    save((c) => ({ ...c, active: f.id }), `set active CV ${f.label}`, `“${f.label}” is now the CV on the site.`);
  };

  const remove = async (f) => {
    if (f.id === cv.active) return toast.error("Choose another active CV before deleting this one.");
    if (!(await confirm({ title: "Delete CV?", message: `“${f.label}” will be removed from the list and its PDF deleted from the repository.`, confirmLabel: "Delete", danger: true }))) return;
    setBusy(f.id);
    await save((c) => ({ ...c, files: c.files.filter((x) => x.id !== f.id) }), `remove CV ${f.label}`, "CV deleted.");
    api("media", { method: "DELETE", body: { path: f.path } }).catch(() => toast.info("The PDF file is still in the media library; delete it there if needed."));
  };

  return (
    <div>
      <PageHeader
        title="CV"
        description="Upload your CV as a PDF (max 3 MB). The active CV is what the Download CV buttons serve."
        actions={<UploadButton kind="cv" accept="application/pdf" label="Upload CV" onUploaded={onUploaded} />}
      />
      {cv.files.length === 0 ? (
        <EmptyState title="No CV uploaded yet">Upload a PDF to enable the Download CV button on the site.</EmptyState>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line">
          {cv.files.map((f) => {
            const active = f.id === cv.active;
            return (
              <li key={f.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 font-medium">
                    {f.label} {active && <Badge tone="ok">Active</Badge>}
                  </p>
                  <p className="text-xs text-fog">
                    Uploaded {f.uploadedAt}. {f.path}
                  </p>
                </div>
                <Button size="sm" onClick={() => setViewing(f)}>
                  <Eye size={14} aria-hidden="true" /> Preview
                </Button>
                <a href={mediaUrl(f.path)} download className="inline-flex items-center gap-1.5 rounded border border-line px-2.5 py-1.5 text-xs font-medium hover:border-fog">
                  <Download size={14} aria-hidden="true" /> Download
                </a>
                {!active && (
                  <Button size="sm" loading={busy === f.id} onClick={() => setActive(f)}>
                    <CheckCircle2 size={14} aria-hidden="true" /> Set active
                  </Button>
                )}
                <button type="button" onClick={() => remove(f)} aria-label={`Delete ${f.label}`} className="p-1.5 text-fog hover:text-red-400">
                  <Trash2 size={15} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.label || ""} wide>
        {viewing && <iframe title={viewing.label} src={mediaUrl(viewing.path)} className="h-[70vh] w-full rounded border border-line bg-white" />}
      </Modal>
    </div>
  );
}
