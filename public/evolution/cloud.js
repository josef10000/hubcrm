let space, rev;
export async function api(op, data = {}) {
  const response = await fetch("/api/system_handler?action=evolution", {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
    headers: { "Content-Type": "application/json", "X-Evolution": "1" },
    body: JSON.stringify({ op, space, rev, ...data }),
  });
  const value = await response.json();
  if (response.status === 401 && space && op !== "login") {
    location.reload();
    throw Error("Sessão encerrada.");
  }
  if (!response.ok)
    throw Object.assign(Error(value.error || "Falha na conexão."), {
      status: response.status,
    });
  return value;
}
export async function login(user, password) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: enc.encode("SymplesID/login/v1/" + user),
      iterations: 600000,
    },
    key,
    192,
  );
  const proof = Array.from(new Uint8Array(bits), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
  return api("login", { login: user, proof });
}
export async function load(accept = () => true, existing = []) {
  // Only refresh reuses images. Backup and verification always fetch a full snapshot.
  const photos = new Map(
    existing
      .filter((r) => r.photo)
      .slice(0, 500)
      .map((r) => [r.id, r.photo]),
  );
  const known = {};
  const encode = new TextEncoder();
  for (const [id, photo] of photos) {
    const bytes = new Uint8Array(
      await crypto.subtle.digest("SHA-256", encode.encode(photo)),
    );
    known[id] = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
      "",
    );
  }
  const restore = (page) => {
    for (const row of page.rows)
      if (page.reused?.includes(row.id)) {
        if (!photos.has(row.id) || page.space !== space)
          throw Error("Atualize para recarregar as imagens.");
        row.photo = photos.get(row.id);
      }
  };

  const previous = rev;
  const first = await api("load", { known });
  restore(first);
  if (space && space !== first.space) {
    location.reload();
    throw Error("Conta alterada.");
  }

  let after = first.after;
  while (after) {
    const page = await api("load", {
      after,
      known,
      space: first.space,
      rev: first.rev,
    });
    restore(page);
    first.rows.push(...page.rows);
    after = page.after;
  }
  if (previous !== rev || !accept()) return null;
  space = first.space;
  rev = first.rev;
  return { rows: first.rows, history: first.history };
}
export async function write(row, deleting = false) {
  const result = await api("save", { row, deleting });
  rev = result.rev;
}
export async function changed() {
  const check = await api("check");
  if (check.space !== space) location.reload();
  return check.rev !== rev;
}

// Non-authenticating fingerprint of this account's current cloud snapshot.
export async function fingerprint(rows) {
  const encoder = new TextEncoder();
  const digest = async (value) =>
    Array.from(
      new Uint8Array(
        await crypto.subtle.digest(
          "SHA-256",
          encoder.encode(JSON.stringify(value)),
        ),
      ),
      (n) => n.toString(16).padStart(2, "0"),
    ).join("");
  const parts = [space, rev];
  for (const row of [...rows].sort((x, y) =>
    x.id < y.id ? -1 : x.id > y.id ? 1 : 0,
  )) {
    parts.push(await digest(row));
  }
  if ((await changed()) || rev !== parts[1])
    throw Error("Os dados mudaram. Confira novamente.");
  return (await digest(parts))
    .slice(0, 16)
    .toUpperCase()
    .match(/.{4}/g)
    .join(" ");
}
