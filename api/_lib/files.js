// Upload validation: extension allow-list per destination, size limits, and magic-byte
// checks so a renamed HTML/SVG/script file cannot be stored as an "image" or "PDF".
import { randomBytes } from "node:crypto";
import { KIND_RULES, UPLOAD_KINDS, UPLOAD_RULES } from "../../shared/schema.js";
import { HttpError } from "./http.js";

const SIGNATURES = {
  png: (b) => b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  jpg: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  webp: (b) => b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP",
  pdf: (b) => b.length > 5 && b.toString("ascii", 0, 5) === "%PDF-",
  ico: (b) => b.length > 4 && b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0,
};

export const MIME = { png: "image/png", jpg: "image/jpeg", webp: "image/webp", pdf: "application/pdf", ico: "image/x-icon" };

export function slugify(name) {
  return (
    String(name)
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "file"
  );
}

/** Validates an upload and returns { repoPath, publicPath, buffer, mime }. */
export function validateUpload({ kind, filename, data }) {
  if (!UPLOAD_KINDS.includes(kind)) throw new HttpError(400, "Unknown upload destination.");
  if (typeof filename !== "string" || filename.length > 200) throw new HttpError(400, "Invalid file name.");
  if (typeof data !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) throw new HttpError(400, "File data must be base64.");

  const m = filename.toLowerCase().match(/\.([a-z0-9]+)$/);
  let ext = m ? m[1] : "";
  if (ext === "jpeg") ext = "jpg";
  const rule = KIND_RULES[kind]
    .map((r) => UPLOAD_RULES[r])
    .find((r) => r.exts.includes(ext) || (ext === "jpg" && r.exts.includes("jpeg")));
  if (!rule) {
    const allowed = [...new Set(KIND_RULES[kind].flatMap((r) => UPLOAD_RULES[r].exts))].join(", ");
    throw new HttpError(415, `That file type is not allowed here. Allowed: ${allowed}.`);
  }

  const buffer = Buffer.from(data, "base64");
  if (buffer.length === 0) throw new HttpError(400, "The file is empty.");
  if (buffer.length > rule.maxBytes) {
    throw new HttpError(413, `File is ${(buffer.length / 1048576).toFixed(1)} MB; the limit is ${(rule.maxBytes / 1048576).toFixed(1)} MB.`);
  }
  if (!SIGNATURES[ext]?.(buffer)) throw new HttpError(415, `The file content is not a real .${ext} file.`);

  const base = slugify(filename.replace(/\.[^.]+$/, ""));
  const name = `${base}-${randomBytes(3).toString("hex")}.${ext}`;
  return {
    repoPath: `public/uploads/${kind}/${name}`,
    publicPath: `/uploads/${kind}/${name}`,
    buffer,
    mime: MIME[ext],
  };
}
