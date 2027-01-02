import { vi, it, expect, afterEach } from "vitest";
import handler from "../_handlers/evolution";
const docs = vi.hoisted(() => new Map<string, any>());
vi.mock("../_utils/firebase.js", () => {
  const collection = (path: string) => ({
    where: (field: string, _op: string, value: string) => ({
      get: async () => ({
        docs: [...docs]
          .filter(([k, v]) => k.startsWith(path + "/") && v[field] === value)
          .map(([k, v]) => ({
            id: k.slice(path.length + 1),
            data: () => v,
            ref: { delete: async () => docs.delete(k) },
          })),
      }),
    }),
    doc: (id: string) => {
      const key = path + "/" + id;
      return {
        key,
        get: async () => ({ exists: docs.has(key), data: () => docs.get(key) }),
        set: (data: any) => docs.set(key, data),
        delete: () => docs.delete(key),
        collection: (c: string) => collection(key + "/" + c),
      };
    },
  });
  return {
    db: {
      collection,
      runTransaction: async (fn: any) =>
        fn({
          set: (ref: any, data: any) => ref.set(data),
          get: (ref: any) => ref.get(),
          delete: (ref: any) => ref.delete(),
        }),
    },
  };
});
const call = async (
  body: object,
  token = "",
  origin = "https://hubsymples-central.vercel.app",
) => {
  const out: any = {
    code: 200,
    status(c: number) {
      this.code = c;
      return this;
    },
    json(data: any) {
      this.data = data;
      return this;
    },
    setHeader(k: string, v: string) {
      this[k] = v;
    },
  };
  await handler(
    {
      body,
      method: "POST",
      headers: {
        origin,
        "x-evolution": "1",
        "content-type": "application/json",
      },
      cookies: { "__Host-evolution": token },
    } as any,
    out,
  );
  return out;
};
afterEach(() => {
  docs.clear();
  vi.unstubAllGlobals();
});
it("rejects foreign origins and unauthenticated calls", async () => {
  expect((await call({ op: "load" }, "", "https://example.org")).code).toBe(
    403,
  );
  expect((await call({ op: "load" })).code).toBe(401);
});
it("binds the cloud space to the verified profile and rejects stale updates and revoked devices", async () => {
  const token = "a".repeat(64);
  let profile = "user1";
  vi.stubGlobal("fetch", async (url: string) =>
    url.endsWith("music")
      ? Response.json(
          { profile },
          {
            headers: {
              "set-cookie": "__Host-play=" + token + "; Secure; HttpOnly",
            },
          },
        )
      : Response.json({ owner: 0, profiles: [{ id: profile }] }),
  );
  const logged = await call({
    op: "login",
    login: "user1",
    proof: "a".repeat(48),
  });
  expect(logged["Set-Cookie"]).toContain("HttpOnly");
  const { space, rev } = (await call({ op: "check" }, token)).data;
  docs.set("evolutionSessions/other", {
    key: space,
    until: Date.now() + 60000,
  });
  docs.set("evolutionSessions/foreign", {
    key: "foreign",
    until: Date.now() + 60000,
  });
  const devices = (await call({ op: "devices", space }, token)).data.devices;
  expect(devices).toHaveLength(2);
  for (const d of devices)
    expect(
      (await call({ op: "revokeDevice", id: d.id, space }, token)).code,
    ).toBe(d.current ? 404 : 200);
  expect(docs.has("evolutionSessions/other")).toBe(false);
  expect(docs.has("evolutionSessions/foreign")).toBe(true);
  const op = {
    op: "save",
    space,
    rev,
    row: {
      type: "diario",
      id: "one",
      date: "2026-12-13",
      time: "12:00",
      title: "test",
    },
  };
  expect((await call({ ...op, space: "elsewhere" }, token)).code).toBe(409);
  expect((await call(op, token)).data.rev).toBe(1);
  expect((await call(op, token)).code).toBe(409);
  profile = "user2";
  expect((await call({ op: "check" }, token)).code).toBe(401);
  await call({ op: "logout" }, token);
  profile = "user1";
  expect((await call({ op: "check" }, token)).code).toBe(401);
});
it("requires consent and browser proof, consumes once, denies writing and expires", async () => {
  const token = "a".repeat(64);
  const profile = "individual";
  vi.stubGlobal("fetch", async (url: string) =>
    url.endsWith("music")
      ? Response.json(
          { profile },
          {
            headers: {
              "set-cookie": "__Host-play=" + token + "; Secure; HttpOnly",
            },
          },
        )
      : Response.json({ owner: 0, profiles: [{ id: profile }] }),
  );
  await call({ op: "login", login: "user1", proof: "a".repeat(48) });
  const { space } = (await call({ op: "check" }, token)).data;
  const { code, secret } = (await call({ op: "pairStart" })).data;
  const approve = {
    op: "pairApprove",
    code,
    space,
    mark: "1234 ABCD 1234 ABCD",
  };
  const claim = { op: "pairClaim", code, secret };
  expect((await call(approve)).code).toBe(401);
  expect((await call(claim)).data.waiting).toBe(true);
  expect((await call(approve, token)).code).toBe(200);
  expect((await call(approve, token)).code).toBe(410);
  expect((await call({ ...claim, secret: "0".repeat(64) })).code).toBe(410);
  const response = await call(claim);
  expect(response.data.mark).toEqual(approve.mark);
  const paired = response["Set-Cookie"].split(";")[0].split("=")[1];
  expect((await call(claim)).code).toBe(410);
  expect((await call({ op: "check" }, paired)).data.space).toBe(space);
  expect((await call({ op: "save" }, paired)).code).toBe(403);
  expect((await call(approve, paired)).code).toBe(403);
  const another = (await call({ op: "pairStart" })).data;
  const now = Date.now();
  const clock = vi.spyOn(Date, "now").mockReturnValue(now + 300001);
  try {
    expect((await call({ ...approve, code: another.code }, token)).code).toBe(
      410,
    );
    expect((await call({ op: "check" }, paired)).code).toBe(401);
  } finally {
    clock.mockRestore();
  }
});
it("requires a Play-verified owner on login and on subsequent requests", async () => {
  const token = "e".repeat(64);
  let owner = 0;
  vi.stubGlobal("fetch", async (url: string) =>
    url.endsWith("/login")
      ? Response.json(
          { ok: true },
          {
            headers: {
              "set-cookie": "__Host-play=" + token + "; Secure; HttpOnly",
            },
          },
        )
      : Response.json({ owner, profiles: [] }),
  );
  const login = { op: "adminLogin", password: "fixture" };
  expect((await call(login)).code).toBe(403);
  owner = 1;
  expect((await call(login)).code).toBe(200);
  expect((await call({ op: "check" }, token)).code).toBe(200);
  owner = 0;
  expect((await call({ op: "check" }, token)).code).toBe(401);
});
it("does not blame the password for upstream failures", async () => {
  for (const status of [401, 403, 429, 503]) {
    vi.stubGlobal("fetch", async () =>
      Response.json(
        {
          error:
            status === 401
              ? "Confira a senha de administração."
              : "indisponível",
        },
        { status },
      ),
    );
    const r = await call({ op: "adminLogin", password: "fixture" });
    expect(r.data.error.includes("recusou a senha")).toBe(status === 401);
    expect(r["Set-Cookie"]).toBeUndefined();
  }
});
