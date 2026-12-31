// Read-only migration of a previous vault. Never create a new local store.
function current() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open("evolution-v1");
    r.onupgradeneeded = () => r.transaction.abort();
    r.onerror = () => reject(Error("Nenhum cofre antigo encontrado."));
    r.onsuccess = () => {
      const d = r.result;
      const get = d.transaction("vault").objectStore("vault").get(1);
      get.onsuccess = () => resolve(get.result);
      get.onerror = () => reject(get.error);
      d.close();
    };
  });
}
const enc = new TextEncoder();
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export async function legacy(password, file) {
  const source = file || (await current());
  if (!source) throw Error("Cofre não encontrado.");
  const salt = bytes(source.salt);
  const base = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  const key = await crypto.subtle.deriveKey(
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
  return data;
}
