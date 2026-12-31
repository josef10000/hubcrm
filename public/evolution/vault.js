const enc = new TextEncoder(),
  random = (n) => crypto.getRandomValues(new Uint8Array(n));
let key,
  rev = 0,
  salt;
const db = () =>
  new Promise((resolve, reject) => {
    const r = indexedDB.open("evolution-v1", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("vault");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
async function transaction(next) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction("vault", next ? "readwrite" : "readonly"),
      s = tx.objectStore("vault"),
      r = s.get(1);
    r.onsuccess = () => {
      if (next) {
        if ((r.result?.rev || 0) !== rev) tx.abort();
        else s.put(next, 1);
      }
    };
    tx.oncomplete = () => resolve(r.result);
    tx.onabort = () =>
      reject(
        Error(
          "Confira o espaço livre e recarregue a página se editou em outra aba.",
        ),
      );
    d.close();
  });
}
export const current = () => transaction();
const b64 = (a) =>
  Array.from(
    new Uint8Array(a).reduce((v, x, i) => {
      if (i % 8190 === 0) v.push("");
      v[v.length - 1] += String.fromCharCode(x);
      return v;
    }, []),
  )
    .map(btoa.bind(window))
    .join("");
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export async function unlock(password, file) {
  const local = await current(),
    source = file || local;
  rev = local?.rev || 0;
  salt = source ? bytes(source.salt) : random(16);
  const base = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  const data = source
    ? JSON.parse(
        new TextDecoder().decode(
          await crypto.subtle.decrypt(
            { name: "AES-GCM", iv: bytes(source.iv) },
            key,
            bytes(source.data),
          ),
        ),
      )
    : { rows: [], history: [] };
  if (!Array.isArray(data.rows) || !Array.isArray(data.history)) throw Error();
  if (file || !local) await write(data);
  return data;
}
export async function write(data) {
  const iv = random(12),
    cipher = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      enc.encode(JSON.stringify(data)),
    );
  await transaction({
    rev: rev + 1,
    salt: b64(salt),
    iv: b64(iv),
    data: b64(cipher),
  });
  rev++;
}
