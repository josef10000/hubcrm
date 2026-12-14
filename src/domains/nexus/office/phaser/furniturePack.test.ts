import { expect, it } from "vitest";
import { zipSync, strToU8 } from "fflate";
import { openFurniturePack } from "./furniturePack";

it("lists compatible sheets, prioritizes furniture and reads terms as plain text", () => {
  const archive = zipSync({
    "32x32/Characters.png": new Uint8Array(),
    "16x16/Interiors.png": new Uint8Array(),
    "LICENSE.txt": strToU8("Only a test"),
    "../skip.png": new Uint8Array(),
    "other.html": new Uint8Array(),
  });
  const pack = openFurniturePack(archive);
  expect(pack.sheets).toEqual(["16x16/Interiors.png", "32x32/Characters.png"]);
  expect(pack.license).toEqual("Only a test");
  expect(() => pack.read("other.html")).toThrow();
  expect(() => pack.read(pack.sheets[0])).toThrow();
});

it("rejects invalid, oversized and empty archives", () => {
  for (const archive of [new Uint8Array(), new Uint8Array(16_000_001), zipSync({})])
    expect(() => openFurniturePack(archive)).toThrow();
});
