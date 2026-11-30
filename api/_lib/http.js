import { ConfigError } from "./env.js";

export class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

const SECURITY_HEADERS = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "same-origin",
  "X-Frame-Options": "DENY",
};

export function send(res, status, body, headers = {}) {
  res.statusCode = status;
  for (const [k, v] of Object.entries({ ...SECURITY_HEADERS, "Content-Type": "application/json; charset=utf-8", ...headers })) {
    res.setHeader(k, v);
  }
  res.end(JSON.stringify(body));
}

export function getQuery(req) {
  if (req.query && typeof req.query === "object") return req.query;
  return Object.fromEntries(new URL(req.url, "http://localhost").searchParams);
}

/** Reads a JSON body with a hard size limit. Works with Vercel's parsed body and raw Node streams. */
export async function readJson(req, limitBytes = 64 * 1024) {
  const len = Number(req.headers["content-length"] || 0);
  if (len > limitBytes) throw new HttpError(413, "Request is too large.");
  const type = String(req.headers["content-type"] || "");
  if (!type.startsWith("application/json")) throw new HttpError(415, "Send JSON (Content-Type: application/json).");

  let raw;
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === "object" && !Buffer.isBuffer(req.body)) return req.body;
    raw = Buffer.isBuffer(req.body) ? req.body.toString("utf8") : String(req.body);
  } else {
    const chunks = [];
    let size = 0;
    for await (const c of req) {
      size += c.length;
      if (size > limitBytes) throw new HttpError(413, "Request is too large.");
      chunks.push(c);
    }
    raw = Buffer.concat(chunks).toString("utf8");
  }
  if (raw.length > limitBytes) throw new HttpError(413, "Request is too large.");
  try {
    return JSON.parse(raw || "{}");
  } catch {
    throw new HttpError(400, "Body is not valid JSON.");
  }
}

export function clientIp(req) {
  return (
    String(req.headers["x-real-ip"] || "").trim() ||
    String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() ||
    req.socket?.remoteAddress ||
    "unknown"
  );
}

/** Wraps a handler: method allow-list + uniform error responses (no stack traces leak). */
export function handler(methods, fn) {
  return async (req, res) => {
    try {
      if (!methods.includes(req.method)) {
        throw new HttpError(405, "Method not allowed.", { headers: { Allow: methods.join(", ") } });
      }
      await fn(req, res);
    } catch (err) {
      if (err instanceof HttpError) {
        const { headers, ...extra } = err.extra || {};
        return send(res, err.status, { error: err.message, ...extra }, headers);
      }
      if (err instanceof ConfigError) {
        console.error("[config]", err.message);
        return send(res, 500, { error: `Server configuration problem: ${err.message}` });
      }
      console.error("[api]", err);
      return send(res, 500, { error: "Unexpected server error. Check the function logs in Vercel." });
    }
  };
}
