import { vi, it, expect, afterEach } from "vitest";
import handler from "../_handlers/evolution";
const docs = vi.hoisted(() => new Map<string, any>());
vi.mock("../_utils/firebase.js", () => {
  const collection = (path: string) => ({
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
