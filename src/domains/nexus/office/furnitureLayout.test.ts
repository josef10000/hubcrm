import { campusKeys, campusWalls, campusOf } from './campus';
import { museumWalls,exhibits } from './museumFloor';
import { landing } from './phaser/liftTraffic';
import { expect, it } from "vitest";
import { fitFurniture } from "./furnitureLayout";
import { upgradeOfficeAnnex, createTemplateFloor, floorTemplates, normalizeOfficeFloor, starterFloors } from "./officeModel";
import { officeSpot, officeRoute } from "./officeNavigation";
import { roomPlan } from "./phaser/officePlan";

it.each(floorTemplates.filter(template=>template.id!=="arcade" && template.id!=="commons" && template.id!=="gym" && template.id!=="museum" && !campusKeys.some(k=>k===template.id)))("keeps $name corridors clear and only furnishes matching rooms", ({ id }) => {
  const floor = createTemplateFloor("operation", 2, id, "oak");
  const props = floor.props!;
  for (const [room, kind] of [
    ["meeting", "meeting-table"],
    ["lounge", "sofa"],
    ["lounge", "coffee-table"],
    ["game", "pool-table"],
    ["kitchen", "fridge"],
  ]) {
    expect(props.filter((p) => p.kind === kind)).toHaveLength(
      floor.areas.filter((a) => a.kind === room).length,
    );
  }
  for (const item of props.filter((p) => p.kind !== "stairs" && p.kind !== "elevator")) {
    expect(
      floor.areas.some(
        (a) =>
          Math.abs(item.x - a.x) * 10 < roomPlan(a, floor.areas).width / 2 - 12 &&
          (item.y - a.y) * 6.4 >= -44 &&
          (item.y - a.y) * 6.4 < 80,
      ),
      item.kind,
    ).toBe(true);
  }
  expect(normalizeOfficeFloor(floor).props).toEqual(props);
});

it("repairs saved locations and omits orphan furniture on reload", () => {
  const base = starterFloors[0];
  const props = base
    .props!.filter((p) => p.kind === "sofa" || p.kind === "meeting-table")
    .map((p) => ({ ...p, x: 50, y: 50 }));
  const floor = normalizeOfficeFloor({ ...base, props });
  expect(floor.props?.find((p) => p.kind === "sofa")?.y).toBeLessThan(35);
  expect(floor.props?.find((p) => p.kind === "meeting-table")?.y).toBeGreaterThan(70);
  expect(
    normalizeOfficeFloor({
      ...base,
      props,
      areas: base.areas.filter((a) => !["meeting", "lounge"].includes(a.kind!)),
    }).props,
  ).toEqual([]);
  expect(
    fitFurniture(
      base.areas,
      props.map((p) => ({ ...p, kind: "sofa", size: 900 })),
    ),
  ).toEqual([]);
});

it.each(floorTemplates.filter(template=>template.id!=="arcade" && template.id!=="commons" && template.id!=="gym" && template.id!=="museum" && !campusKeys.some(k=>k===template.id)))("routes between the lobby and each room of $name", ({ id }) => {
  const { areas, props } = createTemplateFloor("operation", 2, id, "oak");
  const obstacles = areas.flatMap((a) => roomPlan(a, areas).walls);
  for (const p of props ?? [])
    obstacles.push({
      x: p.x * 10,
      y: p.y * 6.4 + 5,
      w: p.size * 0.75 * 0.85,
      h: Math.min(42, p.size * 0.36),
    });
  for (const room of areas) {
    const goal = officeSpot({ x: room.x * 10, y: room.y * 6.4 + 40 }, obstacles, [])!;
    expect(Math.abs(goal.y - room.y * 6.4)).toBeLessThan(80);
    expect(officeRoute({ x: 888, y: 600 }, goal, obstacles).at(-1)).toEqual(goal);
  }
});

it("uses different widths and respects recessed walls in the main floor", () => {
  const { areas } = starterFloors[0];
  const plans = areas.map((area) => roomPlan(area, areas));
  expect(new Set(plans.map((plan) => plan.width)).size).toBeGreaterThan(2);
  const cafe = plans.find((plan) => plan.kind === "lounge")!;
  expect(cafe.facade.left).toBeGreaterThan(0);
  expect(cafe.facade.right).toBeGreaterThan(0);
  const content = plans.find((plan) => plan.kind === "content")!;
  expect(content.facade.left).toBeGreaterThan(content.facade.right);
  const corner = { id: "plant", name: "Planta", kind: "plant" as const, x: 5, y: 79, size: 34 };
  expect(fitFurniture(areas, [corner])).not.toEqual([corner]);
});

it.each([...campusKeys,'museum'] as const)('keeps the open floor %s connected to its lift',id=>{
  const floor=createTemplateFloor("operation",2,id,"oak");
  const key=campusOf(floor.areas);
  const obstacles=key?campusWalls(key):[...museumWalls];
  const furniture=floor.props!.filter(p=>p.kind!=='elevator');
  for(const p of furniture)obstacles.push({x:p.x*10,y:p.y*6.4+5,w:p.size*.64,h:Math.min(42,p.size*.36)});
  const lift=landing(floor.props!,obstacles,floor.areas)!;
  expect(lift).toBeTruthy();
  const targets=key?floor.areas.map(a=>({x:a.x*10,y:a.y*6.4})):exhibits.map(([x,y])=>({x,y:y+56}));
  for(const point of targets){
    const goal=officeSpot(point,obstacles,[])!;
    expect(Math.hypot(goal.x-point.x,goal.y-point.y)).toBeLessThan(72);
    expect(officeRoute(lift,goal,obstacles).at(-1)).toEqual(goal);
  }
  expect(normalizeOfficeFloor(floor).props).toEqual(floor.props);
});

it('retires the duplicate waiting room only in a stock meeting floor',()=>{
  const floor=createTemplateFloor('main',2,'meeting','oak');
  floor.areas[1]={...floor.areas[1],x:73};
  floor.areas.push({id:'annex',name:'Descanso',x:24,y:72,kind:'lounge',color:'#c38fbd'});
  delete floor.props;
  const legacy=normalizeOfficeFloor(floor);
  expect(upgradeOfficeAnnex(legacy,[]).areas.map(a=>a.name)).toEqual(['Sala principal','Apresentação']);
  legacy.props![0].name='Minha mesa';
  expect(upgradeOfficeAnnex(legacy,[])).toBe(legacy);
});
