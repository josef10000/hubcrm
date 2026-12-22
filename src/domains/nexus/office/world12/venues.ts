import { placeKeys17 } from './places17';
import { kitFloor } from '../floorKit';
import type { OfficeFloor } from '../officeModel';
import { viewerKits } from './venueArt';

export function extraFloors(operationId = 'world12'): OfficeFloor[] {
  return Object.keys(viewerKits)
    .filter((key) => !placeKeys17.includes(key))
    .map((key) => kitFloor(key, operationId, 'world12-' + key));
}
