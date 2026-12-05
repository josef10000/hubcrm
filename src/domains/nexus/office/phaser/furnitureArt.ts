import type Phaser from "phaser";
import type { OfficePropKind } from "../officeModel";

export function drawOfficeFurniture(
  art: Phaser.GameObjects.Graphics,
  kind: OfficePropKind,
) {
  art.fillStyle(0x352b26, 0.3).fillRoundedRect(3, 6, 76, 41, 5);
  if (kind === "pouf") {
    art.fillStyle(0x775961).fillEllipse(40, 29, 65, 35);
    art.fillStyle(0xbb8990).fillEllipse(40, 21, 65, 32);
    art.lineStyle(2, 0xd6a6aa).strokeEllipse(40, 21, 56, 26);
    return;
  }
  if (kind === "fridge" || kind === "elevator") {
    art.fillStyle(0x657e84).fillRect(10, 2, 60, 45);
    art.fillStyle(0xc2d0ce).fillRect(12, 0, 56, 42);
    art.lineStyle(2, 0x8ea5a8).lineBetween(40, 1, 40, 42);
    art.fillStyle(0x586c71).fillRect(34, 12, 3, 10).fillRect(44, 12, 3, 10);
    if (kind === "elevator") {
      art.fillStyle(0x324d58).fillRect(60, 15, 4, 9);
      art.fillStyle(0xf0ca7b).fillCircle(62, 18, 1);
    }
    return;
  }
  if (kind === "kitchen-counter") {
    art.fillStyle(0x8a7863).fillRect(2, 11, 76, 34);
    art.fillStyle(0xe6dcc3).fillRect(0, 0, 80, 23);
    art
      .lineStyle(1, 0x5c5146)
      .lineBetween(26, 24, 26, 44)
      .lineBetween(53, 24, 53, 44);
    art.fillStyle(0x718990).fillRoundedRect(6, 3, 25, 15, 3);
    art
      .lineStyle(2, 0xbdd2cf)
      .lineBetween(20, 6, 20, 1)
      .lineBetween(20, 1, 26, 1);
    art.fillStyle(0x37454d).fillRect(49, 1, 18, 18);
    art.fillStyle(0xc6e1d3).fillRect(52, 4, 12, 4);
    art.fillStyle(0xf4e8ce).fillRect(54, 13, 7, 5);
    return;
  }
  art
    .fillStyle(kind === "pool-table" ? 0x735139 : 0xa6aaa0)
    .fillRoundedRect(0, 0, 80, 40, 5);
  art.lineStyle(3, 0xbe9d72).strokeRoundedRect(2, 2, 76, 34, 4);
  if (kind === "stairs")
    for (let i = 0; i < 5; i++)
      art.lineStyle(2, 0x715e4c).lineBetween(4, 6 + i * 6, 76, 6 + i * 6);
  if (kind === "pool-table") {
    art.fillStyle(0x306c55).fillRoundedRect(6, 5, 68, 27, 3);
    for (const x of [7, 40, 73])
      for (const y of [6, 31]) art.fillStyle(0x283730).fillCircle(x, y, 3);
    art.fillStyle(0xf8ebcf).fillCircle(34, 15, 2);
    art.fillStyle(0xe7bb55).fillCircle(48, 22, 2);
    art.fillStyle(0xbc6355).fillCircle(51, 18, 2);
    art.lineStyle(1, 0xd4b991).lineBetween(10, 12, 32, 17);
  }
}
