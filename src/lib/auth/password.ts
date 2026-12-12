import {
  argon2,
  randomBytes,
  timingSafeEqual,
  type Argon2Parameters,
} from "node:crypto";

// Argon2id with OWASP's recommended minimum: 19 MiB of memory, 2 passes.
const params = { memory: 19456, passes: 2, parallelism: 1, tagLength: 32 };

function derive(
  password: string,
  nonce: Buffer,
  options: Omit<Argon2Parameters, "message" | "nonce">,
) {
  return new Promise<Buffer>((resolve, reject) =>
    argon2(
      "argon2id",
      { ...options, message: password, nonce },
      (error, key) => (error ? reject(error) : resolve(key)),
    ),
  );
}

/** Hashes a password into a PHC string: `$argon2id$v=19$m=…,t=…,p=…$salt$hash`. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await derive(password, salt, params);
  const { memory: m, passes: t, parallelism: p } = params;
  return `$argon2id$v=19$m=${m},t=${t},p=${p}$${salt.toString("base64url")}$${hash.toString("base64url")}`;
}

export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const match =
    /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([\w-]+)\$([\w-]+)$/.exec(
      stored,
    );
  if (!match) return false;
  const [, m, t, p, salt, hash] = match;
  const expected = Buffer.from(hash, "base64url");
  const actual = await derive(password, Buffer.from(salt, "base64url"), {
    memory: Number(m),
    passes: Number(t),
    parallelism: Number(p),
    tagLength: expected.length,
  });
  return timingSafeEqual(actual, expected);
}

// Checked against when no account matches, so a login for an unknown user
// takes as long as one with a wrong password.
let dummyHash: Promise<string> | undefined;
export function hashForTiming() {
  dummyHash ??= hashPassword(randomBytes(16).toString("hex"));
  return dummyHash;
}
