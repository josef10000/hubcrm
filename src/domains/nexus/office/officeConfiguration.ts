import {upgradeVenue} from './lifeFloors';
import {readAppearance} from '../officeArt/wardrobe';
import { commonsFloor,isCommonsFloor,gymFloor,isGym } from "./commonsFloor";
import { gamesFloor,isGamesFloor } from "./gamesFloor";
import {
  defaultEventSettings, ensureOperationAgents, LEGACY_STORAGE_VERSION, MAIN_FLOOR_ID, MAIN_OPERATION_ID,
  upgradeOfficeAnnex, migrateFloorFurniture, migrateLegacyOperations, normalizeOfficeEvents, normalizeOfficeFloor,
  OLDER_STORAGE_VERSION, OLDER_SUPPORTED_STORAGE_VERSION, PREVIOUS_STORAGE_VERSION,
  starterAgents, starterFloors, starterOperations, STORAGE_VERSION,
} from './officeModel';
import type { OfficeAgent, OfficeEventSettings, OfficeFloor, OfficeOperation } from './officeModel';

interface OfficeConfiguration {
  operations: OfficeOperation[];
  floors: OfficeFloor[];
  agents: OfficeAgent[];
  eventSettings: OfficeEventSettings;
}

export const initialOfficeConfiguration = {
  operations: starterOperations.map<OfficeOperation>(op=>({...op,gamesAdded:true,commonsAdded:true})),
  floors: [...starterFloors,gamesFloor(MAIN_OPERATION_ID),gymFloor(MAIN_OPERATION_ID),commonsFloor(MAIN_OPERATION_ID)],
  agents: starterAgents,
  eventSettings: defaultEventSettings,
  activeOperationId: MAIN_OPERATION_ID,
  activeFloorId: MAIN_FLOOR_ID,
  activityLog: ['O escritório está pronto para configurar os agentes.'],
};

export function officeStorageKey(uid: string | undefined, version = STORAGE_VERSION) {
  return `hub-agent-office:v${version}:${uid ?? 'local'}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function hasId(value: unknown): boolean {
  return isRecord(value) && typeof value.id === 'string';
}

function hasFloors(value: unknown): value is OfficeFloor[] {
  return Array.isArray(value) && value.length > 0 && value.every(floor =>
    hasId(floor) && Array.isArray(floor.areas) && floor.areas.length > 0 && floor.areas.every(hasId),
  );
}

function hydrate(raw: Record<string, unknown>, legacy: boolean) {
  if (!hasFloors(raw.floors) || !Array.isArray(raw.agents) || !raw.agents.every(hasId)) return null;

  const floors = raw.floors.map(legacy ? migrateFloorFurniture : normalizeOfficeFloor)
    .map(floor=>upgradeOfficeAnnex(upgradeVenue(floor,raw.agents as OfficeAgent[]),raw.agents as OfficeAgent[]));
  const agents = (raw.agents as OfficeAgent[]).map(agent => ({
    ...agent, appearance: readAppearance(agent.appearance), status: 'idle' as const, walking: false,
    activity: undefined, update: 'Disponível para receber uma tarefa',
  }));
  const operations = Array.isArray(raw.operations) && raw.operations.length > 0 && raw.operations.every(hasId)
    ? raw.operations as OfficeOperation[] : null;
  const office = operations
    ? { operations, floors, agents: ensureOperationAgents(operations, floors, agents) }
    : migrateLegacyOperations(floors, agents);

  // Install once for existing offices. Keep the marker if the owner subsequently removes the floor.
  const main = office.operations.find(op=>op.id===MAIN_OPERATION_ID) ?? office.operations[0];
  if(main && !main.gamesAdded){
    office.operations=office.operations.map(op=>op.id===main.id?{...op,gamesAdded:true}:op);
    if(!office.floors.some(f=>f.id==="office-arcade" || (f.operationId===main.id && isGamesFloor(f.areas))))
      office.floors=[...office.floors,gamesFloor(main.id)];
  }
  if(main && !main.commonsAdded){
    office.operations=office.operations.map(op=>op.id===main.id?{...op,commonsAdded:true}:op);
    if(!office.floors.some(f=>f.id==="office-gym" || (f.operationId===main.id && isGym(f.areas))))
      office.floors=[...office.floors,gymFloor(main.id)];
    if(!office.floors.some(f=>f.id==="office-commons" || (f.operationId===main.id && !isGym(f.areas) && isCommonsFloor(f.areas))))
      office.floors=[...office.floors,commonsFloor(main.id)];
  }
  const preferredFloor = office.floors.find(floor => floor.id === raw.activeFloorId) ?? office.floors[0];
  const activeOperation = office.operations.find(operation => operation.id === raw.activeOperationId);
  const activeOperationId = activeOperation?.id ?? preferredFloor?.operationId ?? MAIN_OPERATION_ID;
  const activeFloorId = (preferredFloor?.operationId === activeOperationId
    ? preferredFloor.id : office.floors.find(floor => floor.operationId === activeOperationId)?.id) ?? MAIN_FLOOR_ID;
  const storedEvents = isRecord(raw.eventSettings) ? raw.eventSettings as unknown as OfficeEventSettings : undefined;
  const eventSettings = normalizeOfficeEvents(storedEvents);
  const activityLog = Array.isArray(raw.activityLog)
    ? raw.activityLog.filter((item): item is string => typeof item === 'string').slice(0, 40)
    : initialOfficeConfiguration.activityLog;

  return { ...office, activeOperationId, activeFloorId, eventSettings, activityLog };
}

export function readLocalOfficeConfiguration(storage: Storage, uid: string | undefined) {
  const versions = [STORAGE_VERSION, PREVIOUS_STORAGE_VERSION, OLDER_STORAGE_VERSION, OLDER_SUPPORTED_STORAGE_VERSION, LEGACY_STORAGE_VERSION];
  for (const version of versions) {
    try {
      const text = storage.getItem(officeStorageKey(uid, version));
      if (!text) continue;
      const data: unknown = JSON.parse(text);
      if (version === LEGACY_STORAGE_VERSION && Array.isArray(data) && data.every(hasId)) {
        const agents = (data as Array<OfficeAgent & { zone?: string }>).map(agent => ({
          ...agent, floorId: MAIN_FLOOR_ID, areaId: agent.areaId ?? agent.zone ?? 'ops', status: 'idle' as const,
          activity: undefined, walking: false, update: 'Disponível para receber uma tarefa',
        }));
        return { ...initialOfficeConfiguration, agents };
      }
      if (isRecord(data)) {
        const office = hydrate(data, version < STORAGE_VERSION);
        if (office) return office;
      }
    } catch {
      // Try the previous saved format if this version is unavailable or invalid.
    }
  }
  return initialOfficeConfiguration;
}

export function readSharedOfficeConfiguration(data: unknown) {
  if (!isRecord(data) || typeof data.version !== 'number' || data.version < STORAGE_VERSION ||
      !Array.isArray(data.operations) || !data.operations.length) return null;
  return hydrate(data, false);
}

export function sharedOfficePayload({ operations, floors, agents, eventSettings }: OfficeConfiguration) {
  const { simulatedCompleted: _completed, completedDate: _date, ...events } = eventSettings;
  return {
    version: STORAGE_VERSION,
    operations,
    floors,
    agents: agents.map(({ id, name, role, task, floorId, areaId, color, look, appearance, accessibility, workstationModel, birthday, workStart, workEnd, pace, personality }) =>
      ({ id, name, role, task, floorId, areaId, color, look, appearance, accessibility, workstationModel, birthday, workStart, workEnd, pace, personality }),
    ),
    eventSettings: events,
  };
}

export function officeConfigurationFingerprint(config: ReturnType<typeof sharedOfficePayload>) {
  // Firestore sorts map fields, so compare content independently of key order.
  return JSON.stringify(config, (_key, value: unknown) => isRecord(value)
    ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)))
    : value);
}
