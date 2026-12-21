import { expect,it,vi } from "vitest";
import { type FurnitureShadow, paintFurnitureShadow } from "./furnitureShadow";

it("projects the silhouette away from the sun, reusing unchanged geometry",()=>{
  const layer={
    clear:vi.fn().mockReturnThis(),fillStyle:vi.fn().mockReturnThis(),
    fillPoints:vi.fn().mockReturnThis(),fillEllipse:vi.fn().mockReturnThis(),
  };
  const furniture:FurnitureShadow={graphic:layer as unknown as FurnitureShadow['graphic'],width:90,height:70,round:false};
  paintFurnitureShadow(furniture,1,.8);
  const morning=layer.fillPoints.mock.calls[0][0];
  expect(morning[2].x).toBeGreaterThan(morning[1].x);
  paintFurnitureShadow(furniture,1,.8);
  expect(layer.clear).toHaveBeenCalledTimes(1);
  paintFurnitureShadow(furniture,-1,.8);
  const evening=layer.fillPoints.mock.calls[1][0];
  expect(evening[2].x).toBeLessThan(evening[1].x);
  paintFurnitureShadow(furniture,-1,0);
  const night=layer.fillPoints.mock.calls[2][0];
  expect(night[2].x).toBe(night[1].x);
});

it("casts a glazed wall's shadow from its projected footprint and leaves the doorway clear",()=>{
  const layer={
    clear:vi.fn().mockReturnThis(),fillStyle:vi.fn().mockReturnThis(),
    fillPoints:vi.fn().mockReturnThis(),fillRect:vi.fn().mockReturnThis(),
  };
  const wall:FurnitureShadow={
    graphic:layer as unknown as FurnitureShadow['graphic'],
    walls:[{x:80,y:100,w:40,h:14}],stretch:2,glazed:true,
  };
  paintFurnitureShadow(wall,1,1);
  const morning=layer.fillPoints.mock.calls[0][0];
  expect(morning.slice(0,2)).toEqual([{x:120,y:107},{x:200,y:107}]);
  expect(morning[2].x).toBeGreaterThan(200);
  paintFurnitureShadow(wall,1,1);
  expect(layer.clear).toHaveBeenCalledTimes(1);
  layer.fillPoints.mockClear();
  paintFurnitureShadow(wall,-1,1);
  expect(layer.fillPoints.mock.calls[0][0][2].x).toBeLessThan(200);
});
