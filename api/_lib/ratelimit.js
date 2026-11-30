// Fixed-window rate limiting.
// With UPSTASH_REDIS_REST_URL/TOKEN set, counters are shared across all serverless
// instances (recommended for production). Without them, counters live in the memory
// of each warm instance: still slows down brute force, but an attacker hitting many
// cold instances is not fully stopped. scrypt hashing adds cost per attempt either way.
import { config } from "./env.js";

const memory = new Map();

async function upstash(cmds) {
  const { url, token } = config().upstash;
  const r = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error(`Upstash ${r.status}`);
  return r.json();
}

/** Returns { allowed, remaining, retryAfter } and counts this hit. */
export async function hit(key, limit, windowSec) {
  const cfg = config();
  if (cfg.upstash.url && cfg.upstash.token) {
    try {
      const k = `rl:${key}`;
      const [[, count], [, ttl]] = (await upstash([["INCR", k], ["TTL", k]])).map((x) => [null, x.result]);
      if (ttl < 0) await upstash([["EXPIRE", k, windowSec]]);
      return { allowed: count <= limit, remaining: Math.max(0, limit - count), retryAfter: ttl > 0 ? ttl : windowSec };
    } catch (e) {
      console.error("[ratelimit] Upstash unavailable, using memory:", e.message);
    }
  }
  const now = Date.now();
  let entry = memory.get(key);
  if (!entry || entry.reset <= now) {
    entry = { count: 0, reset: now + windowSec * 1000 };
    memory.set(key, entry);
  }
  entry.count += 1;
  if (memory.size > 5000) for (const [k, v] of memory) if (v.reset <= now) memory.delete(k);
  return { allowed: entry.count <= limit, remaining: Math.max(0, limit - entry.count), retryAfter: Math.ceil((entry.reset - now) / 1000) };
}

export async function reset(key) {
  memory.delete(key);
  const cfg = config();
  if (cfg.upstash.url && cfg.upstash.token) {
    try {
      await upstash([["DEL", `rl:${key}`]]);
    } catch {
      /* ignore */
    }
  }
}
