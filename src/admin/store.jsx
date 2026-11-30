import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api, ApiError, setCsrf, setUnauthenticatedHandler } from "./api.js";

const AdminContext = createContext(null);
export const useAdmin = () => useContext(AdminContext);

export class ConflictError extends Error {}

function findItem(data, ref) {
  return ref ? data?.[ref.list]?.find((x) => x.id === ref.id) ?? null : null;
}

export function AdminProvider({ children }) {
  const [session, setSession] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | anon | ready
  const [methods, setMethods] = useState({ password: true, github: false });
  const [files, setFiles] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [lastSave, setLastSave] = useState(null);
  // Latest files for commit() without re-creating it on every change.
  const filesRef = useRef(null);
  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  const applySession = useCallback((s) => {
    if (s?.authenticated) {
      setCsrf(s.csrf);
      setSession(s);
      setStatus("ready");
    } else {
      setCsrf(null);
      setSession(null);
      setFiles(null);
      if (s?.methods) setMethods(s.methods);
      setStatus("anon");
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      applySession(await api("auth/session"));
    } catch {
      applySession(null);
    }
  }, [applySession]);

  useEffect(() => {
    setUnauthenticatedHandler(() => applySession(null));
    let alive = true;
    api("auth/session").then(
      (s) => alive && applySession(s),
      () => alive && applySession(null)
    );
    return () => {
      alive = false;
    };
  }, [applySession]);

  // Sign out automatically when the session cookie expires.
  useEffect(() => {
    if (!session?.expiresAt) return;
    const t = setTimeout(refreshSession, Math.max(0, session.expiresAt - Date.now()) + 1000);
    return () => clearTimeout(t);
  }, [session, refreshSession]);

  const fetchContent = useCallback(
    () =>
      api("content?file=all").then(
        ({ files }) => {
          filesRef.current = files;
          setFiles(files);
        },
        (e) => setLoadError(e.message)
      ),
    []
  );

  useEffect(() => {
    if (status === "ready" && !files && !loadError) fetchContent();
  }, [status, files, loadError, fetchContent]);

  // Retry after a failed load (called from a button, so clearing the error here is fine).
  const loadContent = useCallback(() => {
    setLoadError(null);
  }, []);

  const login = useCallback(
    async (username, password) => {
      const s = await api("auth/login", { method: "POST", body: { username, password } });
      applySession(s);
    },
    [applySession]
  );

  const logout = useCallback(async () => {
    try {
      await api("auth/logout", { method: "POST" });
    } finally {
      applySession(null);
    }
  }, [applySession]);

  /**
   * Saves one content file as a single commit.
   * `mutate(draft)` returns the new data. On a conflict (someone else saved first) the change is
   * re-applied on top of the latest version automatically — unless the same item was edited on
   * both sides, in which case a ConflictError is thrown and the editor keeps the user's input.
   */
  const commit = useCallback(async (key, mutate, { item, message } = {}) => {
    const base = filesRef.current[key];
    const put = (data, sha) => api("content", { method: "PUT", body: { file: key, data, sha, message } });
    let res;
    try {
      res = await put(mutate(structuredClone(base.data)), base.sha);
    } catch (e) {
      if (!(e instanceof ApiError) || e.status !== 409 || !e.body.current) throw e;
      const remote = e.body.current;
      const sameItem = item && JSON.stringify(findItem(base.data, item)) === JSON.stringify(findItem(remote.data, item));
      setFiles((f) => ({ ...f, [key]: remote }));
      if (!sameItem) {
        throw new ConflictError(
          item
            ? "Someone else changed this item since you opened it. The latest version is loaded; your edits are still in the form — review and save again."
            : "This was changed somewhere else since you opened it. The latest version is now loaded; re-apply your change and save again."
        );
      }
      res = await put(mutate(structuredClone(remote.data)), remote.sha);
    }
    setFiles((f) => ({ ...f, [key]: { data: res.data, sha: res.sha } }));
    if (!res.unchanged) setLastSave({ at: Date.now(), key, commitUrl: res.commitUrl });
    return res;
  }, []);

  const value = useMemo(
    () => ({ session, status, methods, files, loadError, loadContent, login, logout, commit, lastSave, setFiles }),
    [session, status, methods, files, loadError, loadContent, login, logout, commit, lastSave]
  );
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}
