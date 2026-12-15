import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

/**
 * Password hashing with scrypt from Node's built-in crypto module: a memory-hard, salted key-derivation
 * function designed for password storage (same family of protection as bcrypt / Argon2), with no native
 * add-on to compile and no extra dependency.
 *
 * Stored format: scrypt$<N>$<r>$<p>$<salt base64>$<hash base64>
 * The parameters live in the string, so they can be raised later without breaking existing accounts.
 */
const N = 16384; // CPU / memory cost (2^14 -> ~16 MB per hash)
const R = 8;
const P = 1;
const KEY_LENGTH = 64;
const MAX_MEM = 64 * 1024 * 1024;

const derive = (password, salt, { n = N, r = R, p = P, length = KEY_LENGTH } = {}) =>
  new Promise((resolve, reject) => {
    scrypt(password.normalize("NFKC"), salt, length, { N: n, r, p, maxmem: MAX_MEM }, (error, key) => (error ? reject(error) : resolve(key)));
  });

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await derive(password, salt);
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

/** Constant-time check of a password against a stored hash. Returns false for malformed hashes. */
export async function verifyPassword(password, stored) {
  if (typeof stored !== "string") return false;
  const [scheme, n, r, p, saltB64, hashB64] = stored.split("$");
  if (scheme !== "scrypt" || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, "base64");
  const actual = await derive(password, Buffer.from(saltB64, "base64"), { n: Number(n), r: Number(r), p: Number(p), length: expected.length });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

/** Returns an error message for a weak password, or null when it is acceptable. */
export function passwordProblem(password) {
  if (typeof password !== "string" || password.length === 0) return "Enter a password.";
  if (password.length < PASSWORD_MIN) return `Password must be at least ${PASSWORD_MIN} characters.`;
  if (password.length > PASSWORD_MAX) return `Password must be at most ${PASSWORD_MAX} characters.`;
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return "Password must include at least one letter and one number.";
  return null;
}
