import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, Loader2, X } from "lucide-react";

export function Button({ variant = "secondary", size = "md", loading, children, className = "", ...props }) {
  const v = {
    primary: "bg-signal text-white hover:bg-signal/85 disabled:bg-signal/50",
    secondary: "border border-line bg-panel text-mist hover:border-fog disabled:opacity-50",
    danger: "bg-red-600 text-white hover:bg-red-500 disabled:opacity-50",
    ghost: "text-fog hover:bg-panel hover:text-mist disabled:opacity-50",
  }[variant];
  const s = size === "sm" ? "px-2.5 py-1.5 text-xs" : "px-3.5 py-2 text-sm";
  return (
    <button type="button" disabled={loading || props.disabled} className={`inline-flex items-center justify-center gap-2 rounded font-medium transition-colors ${v} ${s} ${className}`} {...props}>
      {loading && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Spinner({ label = "Loading" }) {
  return (
    <div role="status" className="flex items-center gap-2 py-10 text-sm text-fog">
      <Loader2 size={18} className="animate-spin" aria-hidden="true" /> {label}…
    </div>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="rounded-lg border border-dashed border-line px-6 py-14 text-center">
      <p className="font-medium">{title}</p>
      {children && <p className="mx-auto mt-1 max-w-md text-sm text-fog">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Badge({ tone = "neutral", children }) {
  const t = {
    neutral: "border-line text-fog",
    ok: "border-ok/40 text-ok",
    warn: "border-warn/40 text-warn",
    signal: "border-signal/40 text-signal",
  }[tone];
  return <span className={`inline-flex items-center rounded border px-1.5 py-0.5 text-xs ${t}`}>{children}</span>;
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="type-heading text-2xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-fog">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Modal built on <dialog>: focus trapping, Esc and inert background come from the browser. */
export function Modal({ open, onClose, title, children, footer, wide }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={`m-auto w-[calc(100vw-2rem)] ${wide ? "max-w-4xl" : "max-w-lg"} rounded-lg border border-line bg-abyss p-0 text-mist backdrop:bg-black/70`}
      aria-labelledby="modal-title"
    >
      {open && (
        <div className="flex max-h-[88vh] flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 id="modal-title" className="type-heading text-lg">
              {title}
            </h2>
            <button type="button" onClick={onClose} className="rounded p-1 text-fog hover:text-mist" aria-label="Close">
              <X size={18} />
            </button>
          </div>
          <div className="overflow-y-auto px-5 py-5">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-4">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}

/* ---------- confirm ---------- */
const ConfirmContext = createContext(null);
export const useConfirm = () => useContext(ConfirmContext);

export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null);
  const confirm = useCallback(
    (opts) => new Promise((resolve) => setState({ ...opts, resolve })),
    []
  );
  const close = (v) => {
    state?.resolve(v);
    setState(null);
  };
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal
        open={!!state}
        onClose={() => close(false)}
        title={state?.title || "Are you sure?"}
        footer={
          <>
            <Button onClick={() => close(false)}>Cancel</Button>
            <Button variant={state?.danger ? "danger" : "primary"} onClick={() => close(true)} autoFocus>
              {state?.confirmLabel || "Confirm"}
            </Button>
          </>
        }
      >
        <p className="text-sm text-fog">{state?.message}</p>
      </Modal>
    </ConfirmContext.Provider>
  );
}

/* ---------- toasts ---------- */
const ToastContext = createContext(null);
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((tone, message, { timeout = tone === "error" ? 9000 : 4500, action } = {}) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, tone, message, action }].slice(-4));
    if (timeout) setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), timeout);
  }, []);
  const api = useMemo(
    () => ({
      success: (m, o) => push("success", m, o),
      error: (m, o) => push("error", m, o),
      info: (m, o) => push("info", m, o),
    }),
    [push]
  );
  const Icon = { success: CheckCircle2, error: AlertTriangle, info: Info };
  // Toasts live in a manual popover so they render in the top layer, above open modal dialogs.
  // Re-showing it on every change moves it above any dialog opened since.
  const host = useRef(null);
  useEffect(() => {
    const el = host.current;
    if (!el?.showPopover) return;
    if (el.matches(":popover-open")) el.hidePopover();
    if (toasts.length) el.showPopover();
  }, [toasts]);
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        ref={host}
        popover="manual"
        aria-live="polite"
        className="fixed bottom-4 right-4 left-auto top-auto m-0 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2 overflow-visible border-0 bg-transparent p-0 text-mist"
      >
        {toasts.map((t) => {
          const I = Icon[t.tone];
          return (
            <div key={t.id} role={t.tone === "error" ? "alert" : "status"} className="flex items-start gap-3 rounded-lg border border-line bg-panel p-3.5 text-sm shadow-2xl">
              <I size={17} className={`mt-0.5 shrink-0 ${t.tone === "error" ? "text-red-400" : t.tone === "success" ? "text-ok" : "text-signal"}`} aria-hidden="true" />
              <div className="flex-1">
                <p>{t.message}</p>
                {t.action && (
                  <a href={t.action.href} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-signal underline underline-offset-2">
                    {t.action.label}
                  </a>
                )}
              </div>
              <button type="button" aria-label="Dismiss" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))} className="text-fog hover:text-mist">
                <X size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
