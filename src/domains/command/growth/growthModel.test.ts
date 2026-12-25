import { describe, expect, it } from "vitest";
import { selectGrowth, channelRows } from "./growthModel";
import type { GrowthOverview } from "@/shared/growth/contracts";
const data: GrowthOverview = {
  products: [
    { id: "p", name: "Produto", niche: "Saúde", kind: "own" },
    { id: "q", name: "Outro", niche: "Finanças", kind: "affiliate" },
  ],
  publications: [
    {
      id: "post",
      product: "p",
      niche: "Saúde",
      channel: "instagram",
      profile: "perfil",
      creative: "gancho",
      published: "2027-07-01",
      views: 100,
      clicks: 10,
    },
  ],
  daily: [
    {
      id: "d",
      day: "2027-07-01",
      productId: "p",
      source: "instagram",
      publicationId: "post",
      steps: { session_started: 10, product_view: 8, checkout_started: 3 },
    },
  ],
  orders: [
    {
      id: "o",
      offerId: "p",
      amount: 20,
      status: "paid",
      paidAt: 10000,
      firstTouchAt: 1000,
      attribution: { utmSource: "instagram", utmContent: "post" },
      kind: "own",
    },
    {
      id: "r",
      offerId: "p",
      amount: 20,
      status: "refunded",
      attribution: { utmSource: "instagram", utmContent: "post" },
      kind: "own",
    },
    {
      id: "a",
      offerId: "q",
      amount: 100,
      commissionCents: 4000,
      status: "paid",
      kind: "affiliate",
    },
  ],
  sessions: [],
  connections: [],
  sites: [],
  queue: [],
  partial: false,
  secretsReady: false,
  from: "2027-07-01",
  to: "2027-07-31",
};
const filters = { product: "", niche: "", channel: "", profile: "" };
describe("growth reporting", () => {
  it("separates owned gross revenue, affiliate commission and refunds", () => {
    const report = selectGrowth(data, filters);
    expect(report.gross).toBe(20);
    expect(report.commissions).toBe(40);
    expect(report.refundAmount).toBe(20);
    expect(report.paid).toHaveLength(2);
  });
  it("applies niche, product, profile and channel together", () => {
    const report = selectGrowth(data, {
      product: "p",
      niche: "Saúde",
      channel: "instagram",
      profile: "perfil",
    });
    expect(report.paid).toHaveLength(1);
    expect(report.count("session_started")).toBe(10);
    expect(report.commissions).toBe(0);
  });
  it("computes the observed delay from stored first touch without requiring a recent session", () => {
    const report = selectGrowth(data, filters);
    expect(report.median).toBe(9000);
    expect(report.medianSamples).toBe(1);
  });
  it("groups affiliate revenue by commission instead of the full sale value", () => {
    const rows = channelRows(data.daily, data.orders);
    expect(rows.find((row) => row.channel === "unknown")?.revenue).toBe(40);
  });
});

import { previousRange, channelCsv } from "./growthModel";
describe("Growth Intelligence", () => {
  it("compares equal, adjacent intervals including leap days", () => {
    expect(previousRange("2028-03-01", "2028-03-03")).toEqual({
      from: "2028-02-27",
      to: "2028-02-29",
    });
  });
  it("deduplicates within source and never assigns global traffic to an order-only dimension", () => {
    const order = {
      ...data.orders[0],
      attribution: {
        utmSource: "Instagram",
        utmContent: "post",
        utmCampaign: "inverno",
        partnerId: "p1",
      },
    };
    const report = selectGrowth(
      { ...data, orders: [order, order, ...data.orders.slice(1)] },
      { ...filters, campaign: "inverno", partner: "p1", publication: "post" },
    );
    expect(report.paid).toHaveLength(1);
    expect(report.duplicates).toBe(1);
    expect(report.gross).toBe(20);
    expect(report.daily).toHaveLength(0);
    expect(report.orderOnly).toBe(true);
  });
  it("matches ad revenue by channel, product, publication and paid medium", () => {
    const ad = {
      id: "a",
      day: "2027-07-01",
      productId: "p",
      channel: "instagram",
      publicationId: "post",
      profile: "perfil",
      connectionId: "x",
      impressions: 400,
      clicks: 10,
      mode: "paid" as const,
      spendCents: 1000,
      updatedAt: 2,
    };
    const row = channelRows(
      data.daily,
      [
        ...data.orders,
        {
          ...data.orders[0],
          id: "extra",
          attribution: { ...data.orders[0].attribution, utmMedium: "cpc" },
        },
      ],
      [ad],
    ).find((r) => r.channel === "instagram");
    expect(row).toMatchObject({
      roas: 2,
      refunds: 20,
      revenue: 40,
      visits: 10,
      clicks: 10,
    });
    expect(
      channelRows([], data.orders, [ad]).every((r) => r.roas === null),
    ).toBe(true);
  });
  it("preserves missing values and neutralizes formulas in CSV", () => {
    const rows = channelRows(
      [],
      [{ ...data.orders[0], attribution: { utmSource: " =SUM(10)" } }],
    );
    expect(rows[0]).toMatchObject({ visits: null, impressions: null });
    expect(channelCsv(rows, data.from, data.to, true)).toContain(
      '"\'=sum(10)";;;;1',
    );
  });
  it("uses the midpoint of the central observations for even sample sizes", () => {
    const orders = [
      data.orders[0],
      { ...data.orders[0], id: "another", firstTouchAt: 5000 },
    ];
    expect(selectGrowth({ ...data, orders }, filters).median).toBe(7000);
  });
});
