import type { VercelRequest, VercelResponse } from "@vercel/node";
import { afterEach, describe, expect, it, vi } from "vitest";

const { run } = vi.hoisted(() => ({ run: vi.fn() }));
vi.mock("../_cron/daily_cron.js", () => ({ runDailyCron: run }));
vi.mock("../_cron/finance_engine.js", () => ({ runFinanceEngine: run }));
vi.mock("../_cron/process_scheduler.js", () => ({ runProcessScheduler: run }));
vi.mock("../_cron/finance_reconciler.js", () => ({ runFinanceReconciler: run }));
vi.mock("../_cron/media_cleaner.js", () => ({ runMediaCleaner: run }));

import cron from "../cron_handler.js";

async function request(action: string, authorization?: string, secret?: string) {
  const response = { status: vi.fn().mockReturnThis(), json: vi.fn() };
  await cron({ query: { action, secret }, headers: { authorization } } as unknown as VercelRequest,
    response as unknown as VercelResponse);
  return response;
}

afterEach(() => {
  vi.unstubAllEnvs();
  run.mockClear();
});

describe("scheduled maintenance authentication", () => {
  it("rejects absent or incorrect credentials before dispatching jobs", async () => {
    vi.stubEnv("CRON_SECRET", undefined);
    expect((await request("daily")).status).toHaveBeenCalledWith(401);
    expect((await request("reconciler")).status).toHaveBeenCalledWith(401);
    vi.stubEnv("CRON_SECRET", "scheduled-secret");
    expect((await request("daily", "Bearer invalid")).status).toHaveBeenCalledWith(401);
    expect(run).not.toHaveBeenCalled();
  });

  it("accepts the scheduled site check via bearer without credentials in the URL", async () => {
    vi.stubEnv("CRON_SECRET", "scheduled-secret");
    expect((await request("scheduler")).status).toHaveBeenCalledWith(401);
    await request("scheduler", "Bearer scheduled-secret");
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("accepts the Vercel bearer header and keeps authenticated legacy callers working", async () => {
    vi.stubEnv("CRON_SECRET", "scheduled-secret");
    vi.stubEnv("FINANCE_CRON_SECRET", "finance-secret");
    await request("daily", "Bearer scheduled-secret");
    await request("cleaner", undefined, "scheduled-secret");
    expect((await request("finance", undefined, "scheduled-secret")).status).toHaveBeenCalledWith(401);
    await request("finance", undefined, "finance-secret");
    expect(run).toHaveBeenCalledTimes(3);
  });
});
