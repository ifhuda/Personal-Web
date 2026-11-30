import { useEffect, useId, useRef, useState } from "react";
import { ArrowDown, ArrowUp, FileText, ImagePlus, Trash2, Upload } from "lucide-react";
import { mediaUrl, prepareFile, uploadFile } from "./api.js";
import { useToast } from "./ui.jsx";

const inputCls =
  "w-full rounded border border-line bg-abyss px-3 py-2 text-sm text-mist placeholder:text-fog/60 focus:border-signal focus:outline-hidden aria-[invalid=true]:border-red-500";

/** Image that falls back to the repository copy when the file is uploaded but not deployed yet. */
export function AdminImg({ src, alt = "", className = "" }) {
  const [failed, setFailed] = useState(null); // the src that failed to load from the site
  if (!src) return null;
  const url = failed === src ? mediaUrl(src) : src;
  return (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      className={className}
      onError={() => url === src && src.startsWith("/uploads/") && setFailed(src)}
    />
  );
}

export function Field({ label, help, error, children, id, full, required }) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
        {required && <span className="text-fog"> (required)</span>}
      </label>
      {children}
      {help && !error && <p className="mt-1 text-xs text-fog">{help}</p>}
      {error && (
        <p className="mt-1 text-xs text-red-400" id={`${id}-err`}>
          {error}
        </p>
      )}
    </div>
  );
}

function TagsInput({ id, value, onChange, invalid, placeholder }) {
  const [text, setText] = useState((value || []).join(", "));
  const last = useRef(value);
  useEffect(() => {
    if (value !== last.current) setText((value || []).join(", "));
  }, [value]);
  return (
    <input
      id={id}
      className={inputCls}
      value={text}
      aria-invalid={invalid}
      placeholder={placeholder || "Comma separated"}
      onChange={(e) => {
        setText(e.target.value);
        const arr = e.target.value.split(",").map((s) => s.trim()).filter(Boolean);
        last.current = arr;
        onChange(arr);
      }}
    />
  );
}

function LinesInput({ id, value, onChange, invalid, rows = 5 }) {
  const [text, setText] = useState((value || []).join("\n"));
  const last = useRef(value);
  useEffect(() => {
    if (value !== last.current) setText((value || []).join("\n"));
  }, [value]);
  return (
    <textarea
      id={id}
      rows={rows}
      className={inputCls}
      value={text}
      aria-invalid={invalid}
      placeholder="One per line"
      onChange={(e) => {
        setText(e.target.value);
        const arr = e.target.value.split("\n").map((s) => s.trim()).filter(Boolean);
        last.current = arr;
        onChange(arr);
      }}
    />
  );
}

export function UploadButton({ kind, accept, onUploaded, label = "Upload", multiple = false }) {
  const toast = useToast();
  const ref = useRef(null);
  const [progress, setProgress] = useState(null);

  const handle = async (fileList) => {
    for (const file of Array.from(fileList)) {
      try {
        setProgress(0);
        const prepared = await prepareFile(file);
        const res = await uploadFile({ kind, filename: prepared.filename, data: prepared.data }, setProgress);
        onUploaded(res.path, { file, prepared });
        const saved = prepared.originalSize - prepared.size;
        toast.success(`Uploaded ${file.name}${saved > 50000 ? ` (optimised, ${Math.round(saved / 1024)} KB smaller)` : ""}. It goes live with your next save.`);
      } catch (e) {
        toast.error(`${file.name}: ${e.message}`);
      } finally {
        setProgress(null);
      }
    }
    if (ref.current) ref.current.value = "";
  };

  return (
    <div className="inline-flex flex-col gap-1.5">
      <input ref={ref} type="file" accept={accept} multiple={multiple} className="hidden" onChange={(e) => handle(e.target.files)} />
      <button
        type="button"
        disabled={progress !== null}
        onClick={() => ref.current.click()}
        className="inline-flex items-center gap-2 rounded border border-line px-3 py-2 text-sm hover:border-fog disabled:opacity-60"
      >
        <Upload size={15} aria-hidden="true" />
        {progress !== null ? `Uploading… ${progress}%` : label}
      </button>
      {progress !== null && (
        <div className="h-1 w-full overflow-hidden rounded bg-line" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-signal transition-[width]" style={{ width: `${progress}%` }} />
        </div>
      )}
    </div>
  );
}

const IMAGE_ACCEPT = "image/png,image/jpeg,image/webp";

function ImageInput({ value, onChange, kind, accept = IMAGE_ACCEPT, pdf }) {
  const isPdf = value?.endsWith(".pdf");
  return (
    <div className="flex flex-wrap items-start gap-4">
      <div className="grid h-28 w-44 place-items-center overflow-hidden rounded border border-line bg-panel">
        {value ? (
          isPdf ? (
            <a href={mediaUrl(value)} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-1 text-xs text-fog">
              <FileText size={26} /> View PDF
            </a>
          ) : (
            <AdminImg src={value} className="h-full w-full object-cover" />
          )
        ) : (
          <ImagePlus size={24} className="text-fog" aria-hidden="true" />
        )}
      </div>
      <div className="flex flex-col gap-2">
        <UploadButton kind={kind} accept={pdf ? `${accept},application/pdf` : accept} onUploaded={(p) => onChange(p)} label={value ? "Replace" : "Upload"} />
        {value && (
          <button type="button" onClick={() => onChange("")} className="inline-flex items-center gap-1.5 text-xs text-fog hover:text-red-400">
            <Trash2 size={13} aria-hidden="true" /> Remove
          </button>
        )}
        <p className="max-w-[16rem] text-xs text-fog">PNG, JPG or WebP{pdf ? " or PDF" : ""}, up to 3 MB. Large images are resized automatically.</p>
      </div>
    </div>
  );
}

function GalleryInput({ value = [], onChange, kind }) {
  const move = (i, d) => {
    const next = [...value];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  return (
    <div>
      {value.length > 0 && (
        <ul className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {value.map((src, i) => (
            <li key={src} className="overflow-hidden rounded border border-line">
              <AdminImg src={src} className="aspect-[16/10] w-full object-cover" />
              <div className="flex justify-between bg-panel px-1.5 py-1">
                <div className="flex">
                  <button type="button" aria-label="Move left" disabled={i === 0} onClick={() => move(i, -1)} className="p-1 text-fog hover:text-mist disabled:opacity-30">
                    <ArrowUp size={13} className="-rotate-90" />
                  </button>
                  <button type="button" aria-label="Move right" disabled={i === value.length - 1} onClick={() => move(i, 1)} className="p-1 text-fog hover:text-mist disabled:opacity-30">
                    <ArrowDown size={13} className="-rotate-90" />
                  </button>
                </div>
                <button type="button" aria-label="Remove image" onClick={() => onChange(value.filter((_, j) => j !== i))} className="p-1 text-fog hover:text-red-400">
                  <Trash2 size={13} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <UploadButton kind={kind} accept={IMAGE_ACCEPT} multiple label="Add images" onUploaded={(p) => onChange((cur) => [...cur, p])} />
    </div>
  );
}

/**
 * Renders a form from a field spec.
 * field: { name, label, type, help, options, kind, required, full, rows, placeholder }
 * Nested names use dots ("contact.email").
 */
export function FormFields({ fields, values, errors, onChange }) {
  const base = useId();
  const get = (name) => name.split(".").reduce((o, k) => o?.[k], values);
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {fields.map((f) => {
        if (f.type === "heading") {
          return (
            <h3 key={f.label} className="type-heading border-t border-line pt-5 text-base sm:col-span-2">
              {f.label}
            </h3>
          );
        }
        const id = `${base}-${f.name}`;
        const value = get(f.name);
        const err = errors?.[f.name];
        const set = (v) => onChange(f.name, v);
        const common = { id, "aria-invalid": err ? true : undefined, "aria-describedby": err ? `${id}-err` : undefined };
        let input;
        switch (f.type) {
          case "textarea":
            input = <textarea {...common} rows={f.rows || 4} className={inputCls} value={value ?? ""} placeholder={f.placeholder} onChange={(e) => set(e.target.value)} />;
            break;
          case "select":
            input = (
              <select {...common} className={inputCls} value={value ?? ""} onChange={(e) => set(f.number ? Number(e.target.value) : e.target.value)}>
                {f.placeholder && <option value="">{f.placeholder}</option>}
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            );
            break;
          case "checkbox":
            input = (
              <label className="flex items-center gap-2.5 text-sm">
                <input {...common} type="checkbox" className="h-4 w-4 accent-[rgb(var(--signal))]" checked={!!value} onChange={(e) => set(e.target.checked)} />
                {f.checkboxLabel}
              </label>
            );
            break;
          case "month":
            input = <input {...common} type="month" className={inputCls} value={value ?? ""} onChange={(e) => set(e.target.value)} />;
            break;
          case "tags":
            input = <TagsInput {...common} value={value} onChange={set} invalid={!!err} placeholder={f.placeholder} />;
            break;
          case "lines":
            input = <LinesInput {...common} value={value} onChange={set} invalid={!!err} rows={f.rows} />;
            break;
          case "image":
            input = <ImageInput value={value} onChange={set} kind={f.kind} pdf={f.pdf} />;
            break;
          case "gallery":
            input = <GalleryInput value={value} onChange={set} kind={f.kind} />;
            break;
          case "custom":
            input = f.render(value, set);
            break;
          case "number":
            input = <input {...common} type="number" className={inputCls} value={value ?? 0} onChange={(e) => set(Number(e.target.value))} />;
            break;
          default:
            input = <input {...common} type={f.type || "text"} className={inputCls} value={value ?? ""} placeholder={f.placeholder} onChange={(e) => set(e.target.value)} />;
        }
        return (
          <Field key={f.name} id={id} label={f.label} help={f.help} error={err} full={f.full} required={f.required}>
            {input}
          </Field>
        );
      })}
    </div>
  );
}

/** Turns zod issues into { "path.to.field": message } (first message per field). */
export function issuesToErrors(issues, prefix = "") {
  const out = {};
  for (const i of issues) {
    const p = (Array.isArray(i.path) ? i.path.join(".") : i.path).replace(prefix, "");
    if (!out[p]) out[p] = i.message;
  }
  return out;
}

export const getPath = (obj, path) => path.split(".").reduce((o, k) => o?.[k], obj);

/** Form state helper. onChange accepts a value or an updater function (for async uploads). */
export function useForm(initial) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [dirty, setDirty] = useState(false);
  const onChange = (name, v) => {
    setValues((vals) => setPath(vals, name, typeof v === "function" ? v(getPath(vals, name) || []) : v));
    setErrors((e) => (e[name] ? { ...e, [name]: undefined } : e));
    setDirty(true);
  };
  const reset = (v) => {
    setValues(v);
    setErrors({});
    setDirty(false);
  };
  return { values, errors, setErrors, onChange, reset, dirty, setDirty };
}

export function setPath(obj, path, value) {
  const keys = path.split(".");
  const next = structuredClone(obj);
  let o = next;
  keys.slice(0, -1).forEach((k) => (o = o[k] ??= {}));
  o[keys.at(-1)] = value;
  return next;
}
