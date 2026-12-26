import type Phaser from "phaser";
import type { OfficeArea, OfficeProp } from "../officeModel";
import {opening, roomPlan} from "./officePlan";
import { nightIntensity } from "./officePresentation";

export function paintOfficeLamps(
  graphics: Phaser.GameObjects.Graphics,
  areas: OfficeArea[],
  occupied: boolean[],
  brightness: number,
  workingStations: OfficeProp[] = [],
) {
  graphics.clear();
  const intensity = nightIntensity(brightness) / 100;
  const lamp = (x: number, y: number, active: boolean) => {
    if(!active) {
      graphics.fillStyle(0x364250,0.88).fillRoundedRect(x-11,y-4,22,9,3);
      graphics.fillStyle(0x586371).fillRoundedRect(x-9,y-5,18,5,2);
      return;
    }
    const strength = intensity;
    for (let radius = 100; radius >= 12; radius -= 10)
      graphics
        .fillStyle(0xffdc9b, 0.014 * strength)
        .fillEllipse(x, y + 25, radius * 2, radius * 1.25);
    graphics.fillStyle(0x77684e, 0.8).fillRoundedRect(x - 11, y - 4, 22, 9, 3);
    graphics
      .fillStyle(0xffe8b5, 0.55 + 0.4 * strength)
      .fillRoundedRect(x - 9, y - 5, 18, 5, 2);
  };
  if(areas[0]?.openPlan){for(const x of [95,375,625,905])lamp(x,128,occupied.some(Boolean));return;}
  // Shade only the occupied footprint of the suite, preserving bright
  // public corridors in recessed corners and the night lights by the lift.
  areas.forEach((area,i)=>{
    if(occupied[i]||area.openPlan)return;
    const {width,facade}=roomPlan(area,areas);
    const x=Math.round(area.x*10-width/2),y=Math.round(area.y*6.4-102);
    graphics.fillStyle(0x0c1b31,.22).fillRect(x,y,width,204-facade.depth-facade.inset);
    if (facade.inset) {
      const wing = width/2-opening;
      graphics.fillRect(x,y+204-facade.inset,wing,facade.inset)
        .fillRect(x+width-wing,y+204-facade.inset,wing,facade.inset);
    }
    if(facade.depth)graphics.fillRect(x+facade.left,y+204-facade.depth,
      width-facade.left-facade.right,facade.depth);
  });
  for (const x of [55, 330, 670, 945])
    for (const y of [68, 296, 573]) lamp(x, y, true);
  for (const station of workingStations)
    graphics
      .fillStyle(0x83d9e1, 0.12 * intensity)
      .fillEllipse(station.x * 10, station.y * 6.4 - 18, 54, 26);
  areas.forEach((area, index) =>
    lamp(area.x * 10 + (area.y * 6.4 >= 355 ? 94 : 0), area.y * 6.4 - 47, occupied[index]),
  );
}
