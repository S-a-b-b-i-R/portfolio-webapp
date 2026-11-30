import {
  randomBytes,
  scrypt as scryptCb,
  timingSafeEqual,
  type ScryptOptions,
} from "node:crypto";

// scrypt from node:crypto: memory-hard, no native module to build on deploy.
// Stored as scrypt$N$r$p$salt$hash (base64url), so parameters can be raised
// later without breaking existing hashes. OWASP's N=2^15, r=8, p=3 option:
// 32 MiB per hash, which fits Render's 512 MB free instance.
const N = 2 ** 15;
const r = 8;
const p = 3;
const KEY_LEN = 64;

function scrypt(password: string, salt: Buffer, opts: ScryptOptions) {
  return new Promise<Buffer>((resolve, reject) => {
    // maxmem must cover 128 * N * r bytes (32 MiB at these settings).
    const maxmem = 256 * (opts.N ?? N) * (opts.r ?? r);
    scryptCb(password, salt, KEY_LEN, { ...opts, maxmem }, (err, key) =>
      err ? reject(err) : resolve(key),
    );
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, { N, r, p });
  return [
    "scrypt",
    N,
    r,
    p,
    salt.toString("base64url"),
    key.toString("base64url"),
  ].join("$");
}

export async function verifyPassword(password: string, stored: string) {
  const [alg, n, rr, pp, salt, hash] = stored.split("$");
  if (alg !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64url");
  const key = await scrypt(password, Buffer.from(salt, "base64url"), {
    N: Number(n),
    r: Number(rr),
    p: Number(pp),
  });
  return key.length === expected.length && timingSafeEqual(key, expected);
}

// Compared against when the email is unknown, so a wrong email takes as long
// as a wrong password and response times don't reveal the admin's address.
let dummyHash: Promise<string> | undefined;
export function getDummyHash() {
  dummyHash ??= hashPassword(randomBytes(16).toString("hex"));
  return dummyHash;
}

export const MIN_PASSWORD_LENGTH = 12;
