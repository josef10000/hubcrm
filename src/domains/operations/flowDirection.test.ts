import { expect, it } from "vitest";
import { direction } from "./flowDirection";
it("avoids overwriting independent edits and recognizes first sync", () => {
  expect(direction("a", "b", null)).toBe("conflict");
  expect(direction("a", "b", "c")).toBe("conflict");
  expect(direction("a", "b", "a")).toBe("pull");
  expect(direction("a", "b", "b")).toBe("push");
  expect(direction("a", null, null)).toBe("push");
  expect(direction(null, "b", null)).toBe("pull");
  expect(direction("a", "a", null)).toBe("equal");
});
