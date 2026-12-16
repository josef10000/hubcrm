import { it, expect } from "vitest";
import { starterAgents } from "../officeModel";
import { heading, manner } from "./characterMotion";
import { paidSales } from "../officeSales";
import type { Transaction } from "@/types";

it("chooses a distinct heading for every neighbour and ignores rounding noise", () => {
  const headings = [-12, 0, 12].flatMap((dx) =>
    [-12, 0, 12].filter((dy) => dx || dy).map((dy) => heading(dx, dy)),
  );
  expect(new Set(headings).size).toBe(8);
  expect(heading(-0.001, -12)).toBe("up");
  expect(heading(3, -3)).toBe("up-right");
});
it("keeps expressions meaningful without idle gestures when paused", () => {
  const agent = { ...starterAgents[0], status: "working" as const };
  expect(manner(agent, "type", 0, true, false, false)).toEqual({ expression: "focused", gesture: undefined });
  expect(manner(agent, "stand", 0, true, false, false).gesture).toBeUndefined();
  expect(manner({ ...agent, status: "offline" }, "stand", 0, true, false, true).expression).toBe("sleepy");
});
it("celebrates paid sales and ignores expenses, pending orders and unrelated income", () => {
  const sale = {
    id: "one",
    type: "INCOME",
    amount: 50,
    status: "PAID",
    description: "Pedido",
    categoryId: "sales",
    date: new Date(2026, 10, 30, 12).getTime(),
  } satisfies Transaction;
  expect(
    paidSales(
      [
        sale,
        { ...sale, id: "two", status: "PENDING" },
        { ...sale, id: "three", categoryId: "interest" },
        { ...sale, id: "four", type: "EXPENSE" },
        { ...sale, id: "five", categoryId: "online", offerId: "product" },
      ],
      "2026-11-30",
    ),
  ).toEqual(["one", "five"]);
  expect(paidSales([sale], "2026-12-01")).toEqual([]);
});
