import { it, expect, vi, afterEach } from "vitest";
import { hosted, probe, reserve } from "./adaption";
afterEach(() => vi.unstubAllGlobals());
it("reads hosted model ids and strips metadata", async () => {
  const f = vi
    .fn()
    .mockResolvedValue(
      Response.json({ data: [{ id: "a", private: "hidden" }, { id: "a" }] }),
    );
  vi.stubGlobal("fetch", f);
  expect(await hosted("example")).toEqual(["a"]);
  expect(f.mock.calls[0][0]).toMatch(/models\?type=hosted$/);
});
it("caps the fixed prompt, excludes provider content and never retries", async () => {
  const f = vi
    .fn()
    .mockResolvedValue(
      Response.json({
        choices: [{ message: { content: "OK" } }],
        usage: { total_tokens: 17 },
      }),
    );
  vi.stubGlobal("fetch", f);
  expect(await probe("example", "x")).toMatchObject({ ok: true, tokens: 17 });
  expect(JSON.parse(f.mock.calls[0][1].body)).toEqual({
    model: "x",
    max_completion_tokens: 32,
    messages: [{ role: "user", content: "Reply with only the word OK." }],
  });
  expect(f.mock.calls[0][1].redirect).toBe("error");
  expect(f).toHaveBeenCalledTimes(1);
});
it("rejects errors without leaking provider payloads", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response("private", { status: 401 })),
  );
  await expect(hosted("example")).rejects.toThrow("recusou");
});
it("honors pause, duplicate id, pending and UTC daily caps", () => {
  const now = Date.UTC(2026, 10, 5);
  const past = Array.from({ length: 5 }, (_, i) => ({
    id: String(i),
    at: now,
    state: "ok",
  }));
  expect(() => reserve([], "a", now, true)).toThrow();
  expect(() => reserve(past.slice(0, 1), "0", now, false)).toThrow();
  expect(() =>
    reserve([{ id: "x", at: now, state: "pending" }], "a", now, false),
  ).toThrow();
  expect(() => reserve(past, "a", now, false)).toThrow();
  expect(() => reserve(past, "a", now + 86400000, false)).not.toThrow();
});
