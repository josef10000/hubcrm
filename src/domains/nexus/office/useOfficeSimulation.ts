import { venueOf } from './lifeFloors';
import { useHybridOffice } from './useHybridOffice';
import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { isGamesFloor } from './gamesFloor';
import { isCommonsFloor } from './commonsFloor';
import { activityStamp } from './officeModel';
import type { AgentStatus, OfficeActivity, OfficeAgent, OfficeArea, OfficeFloor, OfficeMeeting, OfficeRoomKind } from './officeModel';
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
  ready: boolean,
  setEventLog: Dispatch<SetStateAction<string[]>>,
  runtime?: OfficeRuntimeSnapshot | null,
  lifeMode = false,
) {
  const [simulation, setSimulation] = useState(true);
  const [previews, setPreviews] = useState<Record<string, AgentPreview>>({});
  const [reviewIds, setReviewIds] = useState<Set<string>>(new Set());
  const [meeting, setMeeting] = useState<OfficeMeeting | null>(null);
  const [movingAgent, setMovingAgent] = useState<string | null>(null);
  const step = useRef(0);
  const pauseUntil = useRef(new Map<string, number>());
  const arrivalTimer = useRef<number>(undefined);
  const endTimer = useRef<number>(undefined);
  const walkTimer = useRef<number>(undefined);

  function log(message: string) {
    setEventLog(current => [`${activityStamp()} · ${message}`, ...current].slice(0, 40));
  }

  const liveAgents = useMemo(() => runtime?.agents.map((incoming, index) => {
    const configured = agents.find(agent => agent.id === incoming.id);
    const preferredFloor = floors.find(floor => floor.id === incoming.floorId);
    const floor = preferredFloor ?? floors.find(item => item.id === configured?.floorId) ?? floors[0];
    const area = floor?.areas.find(item => item.id === incoming.areaId) ?? floor?.areas[0];
    return { ...configured, ...incoming, look: configured?.look ?? incoming.look, color: configured?.color ?? incoming.color, id: incoming.id || configured?.id || `live-${index}`, floorId: floor?.id ?? incoming.floorId, areaId: area?.id ?? incoming.areaId } as OfficeAgent;
  }) ?? [], [agents, floors, runtime]);

  const hybridAgents = useHybridOffice(liveAgents, floors);
  const positionedAgents = useMemo(() => lifeMode ? (runtime ? liveAgents : agents) : runtime ? hybridAgents : agents.map(agent => {
    const preview = previews[agent.id];
    if (!preview) return agent;
    const validLocation = floors.some(floor => floor.id === preview.floorId && floor.areas.some(area => area.id === preview.areaId));
    return {
      ...agent,
      ...preview,
      ...(validLocation ? {} : { floorId: agent.floorId, areaId: agent.areaId }),
      walking: simulation && movingAgent === agent.id && preview.walking,
    };
  }), [agents, floors, hybridAgents, movingAgent, previews, simulation, runtime, lifeMode, liveAgents]);

  // Read the latest agent positions without resetting the clock on every animation.
  const current = useRef({ positionedAgents, floors });
  useEffect(() => { current.current = { positionedAgents, floors }; }, [positionedAgents, floors]);
  useEffect(() => {
    if (lifeMode || !simulation || runtime || !ready || meeting) {
      pauseUntil.current.clear();
      return;
    }
    const interval = window.setInterval(() => {
      if (document.hidden) return;
      const { positionedAgents: available, floors: currentFloors } = current.current;
      if (!available.length) return;
      const index = step.current % available.length;
      const agent = available[index];
      // Allow time to walk from the lift, pay and reach a seat even in small teams.
      const tick = ++step.current;
      if ((pauseUntil.current.get(agent.id) ?? 0) > tick) return;
      pauseUntil.current.delete(agent.id);
      const { preview, action } = simulationStep(agent, currentFloors, tick, index);
      const destination = currentFloors.find(floor => floor.id === preview.floorId);
      if (destination && isCommonsFloor(destination.areas) && preview.status === 'break') {
        pauseUntil.current.set(agent.id, tick + (preview.activity === 'meal' ? 10 : 8));
      }
      setPreviews(previous => ({ ...previous, [agent.id]: preview }));
      if (preview.status === 'review') setReviewIds(previous => new Set(previous).add(agent.id));
      setMovingAgent(preview.walking ? agent.id : null);
      window.clearTimeout(walkTimer.current);
      if (preview.walking) {
        walkTimer.current = window.setTimeout(() => setMovingAgent(null), 5200);
      }
      setEventLog(previous => [`${activityStamp()} · ${agent.name} ${action}.`, ...previous].slice(0, 40));
    }, 7200);
    return () => window.clearInterval(interval);
  }, [simulation, runtime, ready, meeting, setEventLog, lifeMode]);

  useEffect(() => () => {
    window.clearTimeout(arrivalTimer.current);
    window.clearTimeout(endTimer.current);
    window.clearTimeout(walkTimer.current);
  }, []);

  function toggleSimulation() {
    if (runtime) return;
    if (simulation) {
      window.clearTimeout(arrivalTimer.current);
      window.clearTimeout(endTimer.current);
      window.clearTimeout(walkTimer.current);
      setMeeting(null);
      setMovingAgent(null);
      setPreviews({});
      log('simulação local pausada.');
    } else {
      log('simulação local iniciada. Movimentos e tarefas são demonstrativos.');
    }
    setSimulation(!simulation);
  }

  function startMeeting(floorId: string, room: OfficeArea, participants: OfficeAgent[], agenda: string) {
    if (runtime) return;
    setMeeting({ floorId, areaId: room.id, participants: participants.map(agent => agent.id), arrived: false, agenda });
    log(`Reunião demonstrativa iniciada: “${agenda}” · ${participants.length} personagens na sala ${room.name}.`);
    arrivalTimer.current = window.setTimeout(() => {
      setMeeting(previous => previous ? { ...previous, arrived: true } : previous);
    }, 2200);
    endTimer.current = window.setTimeout(() => {
      setMeeting(null);
      log(`resumo demonstrativo da reunião: “${agenda}”. ${participants.length} personagens participaram; nenhuma decisão foi registrada por agentes reais.`);
    }, 22000);
  }

  function completeReview(agentId: string) {
    setReviewIds(previous => {
      const next = new Set(previous);
      next.delete(agentId);
      return next;
    });
    const agent = positionedAgents.find(item => item.id === agentId);
    if (!agent) return;
    setPreviews(previous => ({
      ...previous,
      [agentId]: { floorId: agent.floorId, areaId: agent.areaId, status: 'idle', update: 'Revisão demonstrativa concluída' },
    }));
    log(`etapa simulada de ${agent.name} aprovada na revisão.`);
  }

  const displayAgents = useMemo(() => positionedAgents.map(agent =>
    !runtime && meeting?.participants.includes(agent.id)
      ? { ...agent, status: 'working' as const, walking: false, update: 'Participando de uma reunião demonstrativa com DaVinci' }
      : agent,
  ), [meeting, positionedAgents, runtime]);

  const effectiveSimulation = !runtime && simulation;
  return { displayAgents, simulation: effectiveSimulation, toggleSimulation, reviewIds: runtime ? new Set(runtime.agents.filter(agent => agent.status === 'review').map(agent => agent.id)) : lifeMode ? new Set<string>() : reviewIds, completeReview, meeting: runtime ? null : meeting, startMeeting };
}
