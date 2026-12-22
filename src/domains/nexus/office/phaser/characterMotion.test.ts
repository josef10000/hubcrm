import { it, expect } from "vitest";
import { starterAgents } from "../officeModel";
import { heading, manner, storyBeat } from "./characterMotion";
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

it("alternates turns after greeting only when both residents have arrived", () => {
  expect(storyBeat("greet",true,false,300)).toEqual({});
  expect(storyBeat("greet",true,true,300).pose).toBe("raise_hand");
  expect(storyBeat("chat",true,true,2000).pose).toBe("talk");
  expect(storyBeat("chat",false,true,2000).pose).toBe("stand");
  expect(storyBeat("chat",false,true,3200).pose).toBe("talk");
  expect(storyBeat("chat",true,true,3200).pose).toBe("stand");
});

it("does not hand over a second parcel or deliver through a wall",()=>{
  for(const action of ["deliver","gift"]){
    expect(storyBeat(action,true,false,8500).item).toBe("box");
    expect(storyBeat(action,false,false,8500).item).toBeUndefined();
    expect(storyBeat(action,true,true,3100).item).toBeUndefined();
    expect(storyBeat(action,false,true,3100).item).toBe("box");
  }
});
it("synchronizes the interview, sketches and coffee after both actors arrive", () => {
  for (const action of ["interview", "brief", "toast"]) {
    expect(storyBeat(action, true, false, 1500)).toEqual({});
  }
  expect(storyBeat("interview", false, true, 600)).toMatchObject({ item: "phone", pose: "read" });
  expect(storyBeat("brief", true, true, 600).item).toBe("papers");
  expect(storyBeat("brief", false, true, 3300).item).toBe("papers");
  for (const lead of [true, false]) expect(storyBeat("toast", lead, true, 2500).pose).toBe("drink");
});
