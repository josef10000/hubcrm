import { describe, it, expect, vi, beforeEach } from "vitest";
const { job } = vi.hoisted(() => ({
  job: { value: {} as Record<string, unknown> },
}));
vi.mock("../_utils/firebase.js", () => {
  const ref = (path: string): unknown => ({
    id: path.split("/").at(-1),
    path,
    doc: (id: string) => ref(path + "/" + id),
    collection: (name: string) => ref(path + "/" + name),
  });
  return {
    db: {
      collection: (name: string) => ref(name),
      runTransaction: async (callback: (tx: unknown) => Promise<unknown>) =>
        callback({
          get: async () => ({ data: () => job.value }),
          update: vi.fn(),
        }),
    },
  };
});
import { queuePublication, publicationResult } from "./publishing";
const publication = {
  requestId: "attempt",
  connectionId: "account",
  productId: "p",
  title: "Teste",
  text: "Conteúdo",
  mediaUrl: "https://media.test/video.mp4",
  destination: "https://site.test/product",
  scheduledAt: Date.now() + 600000,
  mode: "paid",
  format: "campaign",
  dailyBudgetCents: 0,
  objective: "sales",
};
beforeEach(() => {
  job.value = {};
});
describe("publishing boundaries", () => {
  it("requires an explicit positive budget before a paid campaign can enter the queue", async () => {
    await expect(queuePublication("org", publication)).rejects.toMatchObject({
      code: "paid_budget",
    });
  });
  it("requires a provider receipt for a successful publication", async () => {
    await expect(
      publicationResult("org", {
        id: "a".repeat(64),
        leaseToken: "lease-token-at-least-16",
        status: "published",
        remoteId: "",
        remoteUrl: "",
      }),
    ).rejects.toMatchObject({ code: "missing_receipt" });
  });
  it("rejects results from expired leases", async () => {
    job.value = {
      status: "running",
      leaseToken: "lease-token-at-least-16",
      leaseUntil: Date.now() - 1,
    };
    await expect(
      publicationResult("org", {
        id: "a".repeat(64),
        leaseToken: "lease-token-at-least-16",
        status: "published",
        remoteId: "remote-1",
        remoteUrl: "https://platform.test/post",
      }),
    ).rejects.toMatchObject({ status: 409 });
  });
});
