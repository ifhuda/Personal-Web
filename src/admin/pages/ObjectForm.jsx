import { useEffect, useState } from "react";
import { useBlocker } from "react-router";
import { Eye } from "lucide-react";
import { useAdmin, ConflictError } from "../store.jsx";
import { Button, PageHeader, useToast } from "../ui.jsx";
import { FormFields, issuesToErrors, useForm } from "../fields.jsx";
import { PreviewOverlay } from "../Preview.jsx";

/** Editor for single-object content files (profile, settings). */
export default function ObjectForm({ fileKey, title, description, fields, schema, previewRoute = "/", children }) {
  const { files, commit } = useAdmin();
  const toast = useToast();
  const data = files[fileKey].data;
  const form = useForm(data);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);

  // Pick up the latest version after a conflict reload, unless the user has unsaved edits.
  useEffect(() => {
    if (!form.dirty) form.reset(data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const blocker = useBlocker(({ currentLocation, nextLocation }) => form.dirty && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (blocker.state === "blocked") {
      if (window.confirm("You have unsaved changes. Leave this page and discard them?")) blocker.proceed();
      else blocker.reset();
    }
  }, [blocker]);
  useEffect(() => {
    const h = (e) => {
      if (form.dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [form.dirty]);

  const save = async () => {
    const res = schema.safeParse(form.values);
    if (!res.success) {
      form.setErrors(issuesToErrors(res.error.issues));
      toast.error("Some fields need fixing before saving.");
      return;
    }
    setSaving(true);
    try {
      const r = await commit(fileKey, () => res.data, { message: `update ${title.toLowerCase()}` });
      form.reset(r.data);
      toast.success(r.unchanged ? "No changes to save." : `${title} saved.`);
    } catch (e) {
      if (e instanceof ConflictError) toast.error(e.message, { timeout: 0 });
      else if (e.body?.issues) {
        form.setErrors(issuesToErrors(e.body.issues));
        toast.error(e.message);
      } else toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={title}
        description={description}
        actions={
          <>
            <Button onClick={() => setPreview(true)}>
              <Eye size={15} aria-hidden="true" /> Preview
            </Button>
            <Button disabled={!form.dirty} onClick={() => form.reset(data)}>
              Discard changes
            </Button>
            <Button variant="primary" loading={saving} disabled={!form.dirty} onClick={save}>
              Save and publish
            </Button>
          </>
        }
      />
      {children}
      <div className="rounded-lg border border-line p-5 sm:p-6">
        <FormFields fields={fields} values={form.values} errors={form.errors} onChange={form.onChange} />
      </div>
      {form.dirty && (
        <div className="sticky bottom-4 mt-6 flex items-center justify-between gap-3 rounded-lg border border-signal/40 bg-panel px-4 py-3 text-sm shadow-2xl">
          <span>You have unsaved changes.</span>
          <Button variant="primary" loading={saving} onClick={save}>
            Save and publish
          </Button>
        </div>
      )}
      {preview && <PreviewOverlay overrides={{ [fileKey]: form.values }} initialRoute={previewRoute} onClose={() => setPreview(false)} />}
    </div>
  );
}
