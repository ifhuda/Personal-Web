// scrypt password hashing (Node built-in, no native deps).
// Format stored in ADMIN_PASSWORD_HASH:  scrypt:N:r:p:<salt base64>:<hash base64>
import { scrypt as _scrypt, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(_scrypt);
const DEFAULTS = { N: 32768, r: 8, p: 1, keylen: 64 };

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const { N, r, p, keylen } = DEFAULTS;
  const hash = await scrypt(password.normalize("NFKC"), salt, keylen, { N, r, p, maxmem: 128 * N * r * 2 });
  return `scrypt:${N}:${r}:${p}:${salt.toString("base64")}:${hash.toString("base64")}`;
}

// Used when the username is wrong so the response time does not reveal it.
const DUMMY = "scrypt:32768:8:1:AAAAAAAAAAAAAAAAAAAAAA==:" + Buffer.alloc(64).toString("base64");

export async function verifyPassword(password, stored) {
  const parts = String(stored || DUMMY).split(":");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, n, r, p, saltB64, hashB64] = parts;
  const N = Number(n), R = Number(r), P = Number(p);
  if (!(N >= 16384 && N <= 1048576 && R >= 1 && R <= 32 && P >= 1 && P <= 16)) return false;
  const expected = Buffer.from(hashB64, "base64");
  const actual = await scrypt(String(password).normalize("NFKC"), Buffer.from(saltB64, "base64"), expected.length, {
    N, r: R, p: P, maxmem: 128 * N * R * 2,
  });
  return expected.length > 0 && timingSafeEqual(actual, expected);
}
