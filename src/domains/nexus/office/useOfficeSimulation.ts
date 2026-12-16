import { venueOf } from './lifeFloors';
import { useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import { isGamesFloor } from './gamesFloor';
import { isCommonsFloor } from './commonsFloor';
import { activityStamp } from './officeModel';
import type { AgentStatus, OfficeActivity, OfficeAgent, OfficeFloor, OfficeRoomKind } from './officeModel';
import type { OfficeRuntimeSnapshot } from './useOfficeRuntime';

type AgentPreview = Pick<OfficeAgent, 'floorId' | 'areaId' | 'status' | 'update' | 'activity' | 'walking'>;

export function simulationStep(agent: OfficeAgent, floors: OfficeFloor[], step: number, index: number) {
  const currentFloor = floors.find(floor => floor.id === agent.floorId);
  const buildingFloors = floors.filter(floor => !venueOf(floor.areas[0]) && floor.operationId === currentFloor?.operationId);

  // Dedicated destinations belong to previews only. No payments or changes to runtime tasks.
  const meal = step % 11 === 2 || step % 9 === 0;
  // Stagger optional visits by agent and cycle, and never send a busy agent to the gym.
  const free = agent.status === 'idle' || agent.status === 'break';
  const prefersWorkout = (Math.abs(agent.look) + Math.floor(step / 4) + index) % 4 !== 0;
  const workout = free && !meal && (step % 11 === 4 || (step % 4 === 0 && prefersWorkout));
  const commons = buildingFloors.find(floor => isCommonsFloor(floor.areas) && floor.areas.some(a=>a.kind===(workout?"gym":"shop")));
  const stop = commons?.areas.find(area => area.kind === (workout ? 'gym' : 'shop'));
  if (free && commons && stop && (meal || workout) && currentFloor !== commons && step % 5 !== 0) {
    const update = workout ? 'Pausa para treinar' : 'Lanche na lojinha e no refeitório';
    const preview: AgentPreview = {
      floorId: commons.id, areaId: stop.id, status: 'break', walking: true,
      activity: meal ? 'meal' : undefined, update,
    };
    return { preview, action: `foi para ${commons.name} · ${update}` };
  }
  const activity: OfficeActivity | undefined = step % 9 === 0 ? 'meal' : step % 7 === 0 ? 'pool' : step % 4 === 0 ? 'rest' : undefined;
  const preferredKinds: OfficeRoomKind[] = activity === 'meal' ? ['kitchen', 'lounge'] : activity === 'pool' ? ['game'] : ['lounge', 'game'];
  const leisureSpots = buildingFloors.flatMap(floor =>
    floor.areas.filter(area => preferredKinds.includes(area.kind ?? 'bay')).map(area => ({ floor, area })),
  );
  const games=buildingFloors.find(floor=>isGamesFloor(floor.areas));
  const visit=games && !activity && step%6===1 && step%5!==0;
  const status: AgentStatus = visit?'idle': step % 5 === 0 ? 'review'
    : activity && leisureSpots.length ? 'break' : step % 2 === 0 ? 'idle' : 'working';
  const leisureSpot = status === 'break' ? leisureSpots[(step + index) % leisureSpots.length] : undefined;
  const otherFloors = buildingFloors.filter(floor => floor.id !== agent.floorId && !floor.areas[0]?.openPlan);
  const targetFloor = visit?games:leisureSpot?.floor ?? (otherFloors.length && (step % 3 === 0 || currentFloor?.areas[0]?.openPlan)
    ? otherFloors[(step + index) % otherFloors.length] : currentFloor);
  const destinations = targetFloor?.areas.filter(area => targetFloor.id !== agent.floorId || area.id !== agent.areaId) ?? [];
  const destination = leisureSpot?.area ?? (destinations.length
    ? destinations[(step + index) % destinations.length] : targetFloor?.areas[0]);
  const walking = Boolean(destination && targetFloor && (targetFloor.id !== agent.floorId || destination.id !== agent.areaId));
  const destinationLabel = destination && targetFloor ? `${targetFloor.name} · ${destination.name}` : undefined;
  const currentActivity = status === 'break' ? (leisureSpot?.area.kind === 'lounge' ? 'rest' : activity) : undefined;
  const breakAction: Record<OfficeActivity, string> = {
    pool: 'Jogando sinuca com a equipe',
    meal: 'Fazendo uma pausa para comer',
    rest: 'Descansando no lounge',
  };
  const activityLabel = currentActivity ? breakAction[currentActivity] : undefined;

  let update = 'Disponível para nova tarefa';
  if (visit) update = 'Pausa no salão de jogos';
  else if (activityLabel) update = `${activityLabel} · ${destination?.name ?? 'área de convivência'}`;
  else if (status === 'review') update = 'Etapa demonstrativa pronta para revisão';
  else if (walking) update = `Caminhando para ${destinationLabel}`;
  else if (status === 'working') update = `Demonstração: ${agent.task}`;

  const preview: AgentPreview = {
    floorId: targetFloor?.id ?? agent.floorId, areaId: destination?.id ?? agent.areaId,
    status, activity: currentActivity, walking, update,
  };
  const action = activityLabel ? `foi para ${destination?.name ?? 'a área comum'}: ${activityLabel.toLowerCase()}`
    : status === 'working' ? `iniciou: ${agent.task}`
      : status === 'review' ? 'preparou uma etapa demonstrativa para revisão'
        : walking ? `caminhou para ${destinationLabel}` : 'ficou disponível';
  return { preview, action };
}

export function useOfficeSimulation(
  agents: OfficeAgent[],
  floors: OfficeFloor[],
  setEventLog: Dispatch<SetStateAction<string[]>>,
  runtime?: OfficeRuntimeSnapshot | null,
) {
  const [simulation, setSimulation] = useState(true);
  const liveAgents = useMemo(() => runtime?.agents.map((incoming, index) => {
    const configured = agents.find(agent => agent.id === incoming.id);
    const preferredFloor = floors.find(floor => floor.id === incoming.floorId);
    const floor = preferredFloor ?? floors.find(item => item.id === configured?.floorId) ?? floors[0];
    const area = floor?.areas.find(item => item.id === incoming.areaId) ?? floor?.areas[0];
    return { ...configured, ...incoming, look: configured?.look ?? incoming.look, color: configured?.color ?? incoming.color, id: incoming.id || configured?.id || `live-${index}`, floorId: floor?.id ?? incoming.floorId, areaId: area?.id ?? incoming.areaId } as OfficeAgent;
  }) ?? [], [agents, floors, runtime]);

  function toggleSimulation() {
    if (runtime) return;
    const message = simulation ? 'demonstração local pausada.' : 'rotinas locais retomadas.';
    setEventLog(current => [activityStamp() + ' · ' + message, ...current].slice(0,40));
    setSimulation(!simulation);
  }
  const reviewIds = useMemo(() => new Set(liveAgents.filter(a => a.status === 'review').map(a => a.id)), [liveAgents]);
  return {displayAgents: runtime ? liveAgents : agents, simulation: !runtime && simulation, toggleSimulation, reviewIds};
}
