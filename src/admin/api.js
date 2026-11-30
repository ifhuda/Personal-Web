// Browser-side API client. Holds the CSRF token in memory only (never localStorage).
let csrf = null;
export const setCsrf = (t) => {
  csrf = t;
};

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error || `Request failed (${status})`);
    this.status = status;
    this.body = body || {};
  }
}

let onUnauthenticated = () => {};
export const setUnauthenticatedHandler = (fn) => {
  onUnauthenticated = fn;
};

export async function api(path, { method = "GET", body } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (method !== "GET" && csrf) headers["X-CSRF-Token"] = csrf;
  let res;
  try {
    res = await fetch(`/api/${path}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, credentials: "same-origin" });
  } catch {
    throw new ApiError(0, { error: "Can't reach the server. Check your connection and try again." });
  }
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* empty body */
  }
  if (!res.ok) {
    if (res.status === 401 && path !== "auth/login") onUnauthenticated();
    throw new ApiError(res.status, json);
  }
  return json;
}

/** Upload with progress events (fetch has no upload progress). */
export function uploadFile({ kind, filename, data }, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/upload");
    xhr.setRequestHeader("Content-Type", "application/json");
    if (csrf) xhr.setRequestHeader("X-CSRF-Token", csrf);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      let json = null;
      try {
        json = JSON.parse(xhr.responseText);
      } catch {
        /* ignore */
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(json);
      else {
        if (xhr.status === 401) onUnauthenticated();
        reject(new ApiError(xhr.status, json || { error: xhr.status === 413 ? "File is too large." : undefined }));
      }
    };
    xhr.onerror = () => reject(new ApiError(0, { error: "Upload failed: can't reach the server." }));
    xhr.send(JSON.stringify({ kind, filename, data }));
  });
}

const IMAGE_MAX_EDGE = 2000;

/**
 * Prepares a file for upload. Large photos/screenshots are resized and re-encoded to WebP
 * in the browser, so uploads stay small and the public site stays fast.
 */
export async function prepareFile(file) {
  const isRaster = /^image\/(png|jpeg|webp)$/.test(file.type);
  let blob = file;
  let name = file.name;
  if (isRaster) {
    const bmp = await createImageBitmap(file).catch(() => null);
    if (bmp && (file.size > 350 * 1024 || Math.max(bmp.width, bmp.height) > IMAGE_MAX_EDGE)) {
      const scale = Math.min(1, IMAGE_MAX_EDGE / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bmp.width * scale);
      canvas.height = Math.round(bmp.height * scale);
      canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
      const webp = await new Promise((r) => canvas.toBlob(r, "image/webp", 0.85));
      if (webp && webp.size < file.size) {
        blob = webp;
        name = file.name.replace(/\.[^.]+$/, "") + ".webp";
      }
    }
    bmp?.close?.();
  }
  const buf = new Uint8Array(await blob.arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  return { filename: name, data: btoa(bin), size: blob.size, originalSize: file.size };
}

export const mediaUrl = (p) => `/api/media?path=${encodeURIComponent(p)}`;
