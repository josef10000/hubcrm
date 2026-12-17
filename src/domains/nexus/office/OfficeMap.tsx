import {projectTeam} from './team60';
import {outdoorKey} from './outside45';
import {OfficeWeather} from "./officeWeather";
import {useContext} from "react";
import { LiftRegistry, reserveLobby, isAccess } from "./phaser/liftTraffic";
import { fitFurniture } from "./furnitureLayout";
import { FloorInterval } from './FloorPresentation';
import {LocalFurniturePicker,useLocalFurniture} from './phaser/LocalFurniture';
import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useReducedMotion } from "framer-motion";
import { MapPin, ArrowUpDown, Minimize2, Play, Trash2 } from "lucide-react";
import type { Dir } from "../officeArt/art/api";
import { agentPose, HabblaudCharacter } from "../officeArt/HabblaudCharacter";
import { getFloorAgents, statusLabel } from "./officeModel";
import type {
  OfficeAgent,
  OfficeArea,
  OfficeCelebration,
  OfficeFloor,
  OfficeFloorStyle,
  OfficeMeeting,
  OfficeProp,
} from "./officeModel";
import { PhaserOffice } from "./phaser/PhaserOffice";
export function Sprite({
  agent,
  working,
  poseOverride,
  facing,
}: {
  agent: OfficeAgent;
  working: boolean;
  facing?: Dir;
  poseOverride?: "walk" | "sit";
}) {
  const climate = useContext(OfficeWeather);
  const visualStatus =
    agent.status === "break" || agent.status === "offline"
      ? "idle"
      : agent.status === "blocked"
        ? "review"
        : agent.status;
  const pose = poseOverride ?? (working ? "type" : agentPose(visualStatus));
  return (
    <HabblaudCharacter
      seed={agent.look}
      name={agent.name}
      custom={agent.appearance}
      temperature={climate?.conditions?.temperature}
      outfit={agent.color}
      pose={pose}
      facing={facing}
      className={working ? "office-sprite-working" : ""}
    />
  );
}

export function OfficeRoom({
  nightBrightness = 75,
  lighting = "auto",
  cameraAgentId,
  activityCamera = false,
  presenting = false,
  teamSize=0, leaders, realWork=false,
  agents,
  stationAgents,
  areas: rawAreas,
  props = [],
  floors, onRide, floorId, registry, onExhibit,
  floorStyle,
  floorColor,
  meeting,
  selectedId,
  simulation,
  liveAgents = false,
  fullscreen,
  editingLayout,
  onDuplicateProp,
  onMoveProps,
  onDeleteProp,
  onSelect,
  onAgentAction,
  onExitFullscreen,
  reviewIds,
  celebration,
  season,
}: {
  nightBrightness?: number;
  lighting?: string;
  cameraAgentId?: string;
  activityCamera?: boolean;
  presenting?: boolean;
  teamSize?:number;
  leaders?:OfficeAgent[];
  realWork?:boolean;
  onAgentAction?: (
    agent: OfficeAgent,
    action: "chat" | "follow" | "edit" | "station",
  ) => void;
  agents: OfficeAgent[];
  stationAgents: OfficeAgent[];
  areas: OfficeArea[];
  props?: OfficeProp[];
  registry?: LiftRegistry;
  floors?: OfficeFloor[];
  onRide?: (id:string)=>void;
  onExhibit?: (index:number)=>void;
  floorId: string;
  floorStyle: OfficeFloorStyle;
  floorColor: string;
  meeting?: OfficeMeeting | null;
  selectedId: string;
  simulation: boolean;
  liveAgents?: boolean;
  fullscreen: boolean;
  editingLayout: boolean;
  onDuplicateProp?: (prop: OfficeProp) => void;
  onMoveProps: (
    positions: Array<{ id: string; x: number; y: number; rotation?: number }>,
  ) => void;
  onDeleteProp: (id: string) => void;
  onSelect: (agent: OfficeAgent) => void;
  onExitFullscreen: () => void;
  reviewIds: Set<string>;
  celebration?: OfficeCelebration;
  season?: string;
}) {
  const reducedMotion = Boolean(useReducedMotion());
  const art=useLocalFurniture();
  const [liftOpen,setLiftOpen]=useState(false);
  const liftRef=useRef<HTMLDivElement>(null);
  const outdoor=!!outdoorKey(rawAreas);
  const hasLift=Boolean(onRide && floors && floors.length>1 && !editingLayout && !presenting);
  useOutsideDismiss(liftOpen,()=>setLiftOpen(false),liftRef);
  const [menuSnapshot, setMenu] = useState<OfficeAgent | null>(null);
  const menu = agents.find((agent) => agent.id === menuSnapshot?.id) ?? null;
  useEffect(() => {
    setLiftOpen(false);
    setMenu(null);
  }, [floorId, fullscreen]);
  const menuRef = useRef<HTMLDivElement>(null);
  useOutsideDismiss(Boolean(menu), () => setMenu(null), menuRef);
  const [selectedProps, setSelectedProps] = useState<string[]>([]);
  useEffect(() => {
    setSelectedProps([]);
  }, [floorId, editingLayout]);
  const areas=reserveLobby(rawAreas);
  const sceneProps = fitFurniture(areas, [
    ...props.filter(p=>!p.hidden),
    ...stationAgents
      .filter(
        (agent) =>
          agent.floorId === floorId && !areas.some(a=>a.openPlan) &&
          !areas.some(area=>area.id===agent.areaId && ['meeting','lounge','game','kitchen'].includes(area.kind||'')) &&
          !props.some(
            (p) => p.kind === "workstation" && p.agentId === agent.id,
          ),
      )
      .map((agent) => {
        const area = areas.find((a) => a.id === agent.areaId);
        if (!area) return null;
        const team=stationAgents.filter(a=>a.floorId===floorId && a.areaId===agent.areaId);
        const slot=team.indexOf(agent);
        const count=Math.min(3,team.length);
        if(slot>=count)return null;
        return {
          id: "workstation:" + agent.id,
          name: "Estação de " + agent.name,
          kind: "workstation" as const,
          agentId: agent.id,
          x: area.x + ((slot-(count-1)/2)*(count===3?8:11)),
          y: area.y+1,
          size: 94,
          workstationModel: agent.workstationModel,
        };
      }).filter(item=>item!==null),
  ]);
  const [clock,tick]=useState(Date.now);
  const running=teamSize>0&&!editingLayout&&(simulation||liveAgents);
  useEffect(()=>{
    if(!running)return;
    const timer=setInterval(()=>{if(!document.hidden)tick(Date.now());},5000);
    return ()=>clearInterval(timer);
  },[running]);
  const managers=leaders??stationAgents;
  const {crew,desks}=projectTeam({
    leaders:managers,size:running?teamSize:0,realWork,
    floors:floors??[],current:floorId,areas,props:sceneProps,visible:agents,now:clock,
  });
  const select = (agent: OfficeAgent) => {
    onSelect(agent);
    if(fullscreen && onAgentAction)setMenu(agent);
  };
  return (
    <div
      className="office-room office-phaser-room"
      style={{ "--floor-tint": floorColor } as CSSProperties}
      aria-label="Mapa 2D do escritório"
    >
      <PhaserOffice
        state={{
          stationAgents:crew.length?[...stationAgents,...crew]:stationAgents,
          crew, leaderIds:teamSize?new Set(managers.map(a=>a.id)):undefined,
          floorId, registry, onExhibit,
          cameraKey: (presenting ? "tour:" : "floor:") + floorId,
          agents,
          areas,
          props: desks.length?[...sceneProps,...desks]:sceneProps,
          furnitureArt:art.images,
          floorColor,
          floorStyle,
          editing: editingLayout,
          animated: simulation || liveAgents,
          reducedMotion,
          selectedId:menu?.id ?? selectedId,
          openLift:hasLift?()=>setLiftOpen(true):undefined,
          selectedProps,
          selectProp: (id, multiple) =>
            setSelectedProps((current) =>
              multiple
                ? current.includes(id)
                  ? current.filter((item) => item !== id)
                  : [...current, id]
                : current.includes(id)
                  ? current
                  : [id],
            ),
          autoCamera: activityCamera,
          followId:
            cameraAgentId ||
            (activityCamera && meeting ? meeting.participants[0] : undefined),
          lighting,
          nightBrightness,
          meeting,
          season,
          celebration: celebration?.title,
          select,
          move: onMoveProps,
        }}
      />
      {(celebration || season) && (
        <div className="office-event-banner">
          <strong>{celebration?.title ?? season}</strong>
        </div>
      )}
      {editingLayout && (
        <div className="office-layout-hint office-editor-tools">
          <span>Arraste para mover · Shift para selecionar vários</span>
          <details>
            <summary>Móveis · {selectedProps.length} selecionados</summary>
            {sceneProps.filter(p=>!isAccess(p)).map((prop) => (
              <label key={prop.id}>
                <input
                  type="checkbox"
                  checked={selectedProps.includes(prop.id)}
                  onChange={() =>
                    setSelectedProps((current) =>
                      current.includes(prop.id)
                        ? current.filter((id) => id !== prop.id)
                        : [...current, prop.id],
                    )
                  }
                />
                {prop.name}
              </label>
            ))}
          </details>
          {selectedProps.length===1&&sceneProps.filter(prop=>prop.id===selectedProps[0]).map(prop=><LocalFurniturePicker key={prop.id} prop={prop} art={art}/>)}
          {selectedProps.length > 0 && (
            <div className="office-editor-actions">
              <button
                disabled={sceneProps.some(p=>selectedProps.includes(p.id) && (p.kind==="shop"||p.kind==="kitchen"))}
                onClick={() =>
                  onMoveProps(
                    sceneProps
                      .filter((p) => selectedProps.includes(p.id))
                      .map((p) => ({
                        id: p.id,
                        x: p.x,
                        y: p.y,
                        rotation: ((p.rotation ?? 0) + 90) % 360,
                      })),
                  )
                }
              >
                Girar 90°
              </button>
              {onDuplicateProp && (
                <button
                  onClick={() =>
                    sceneProps
                      .filter((p) => selectedProps.includes(p.id))
                      .forEach(onDuplicateProp)
                  }
                >
                  Duplicar
                </button>
              )}
              <button
                onClick={() => {
                  selectedProps.forEach(onDeleteProp);
                  setSelectedProps([]);
                }}
              >
                Excluir
              </button>
              {selectedProps.length > 1 && (
                <>
                  <button
                    onClick={() => {
                      const selected = sceneProps.filter((p) =>
                        selectedProps.includes(p.id),
                      );
                      onMoveProps(
                        selected.map((p) => ({
                          id: p.id,
                          x: selected[0].x,
                          y: p.y,
                        })),
                      );
                    }}
                  >
                    Alinhar coluna
                  </button>
                  <button
                    onClick={() => {
                      const selected = sceneProps.filter((p) =>
                        selectedProps.includes(p.id),
                      );
                      onMoveProps(
                        selected.map((p) => ({
                          id: p.id,
                          x: p.x,
                          y: selected[0].y,
                        })),
                      );
                    }}
                  >
                    Alinhar linha
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}
      {hasLift && <div className="office-lift" ref={liftRef}>
        <button type="button" aria-label={outdoor?"Destinos":"Elevador"} aria-expanded={liftOpen} onClick={()=>setLiftOpen(v=>!v)}>
          {outdoor?<MapPin size={16}/>:<ArrowUpDown size={16}/>}<span>{outdoor?'Destinos':'Elevador'}</span>
        </button>
        {liftOpen && <div role="group" aria-label={outdoor?"Escolha o destino":"Escolha o andar"} className="hub-panel" data-hub-popup="">
          {floors?.map((floor,index)=><button type="button" key={floor.id} disabled={floor.id===floorId}
            onClick={()=>{setLiftOpen(false);onRide?.(floor.id);}}>
            <b>{String(index+1).padStart(2,"0")}</b>{floor.name}
          </button>)}
        </div>}
      </div>}
      {menu && onAgentAction && (
        <div
          ref={menuRef}
          className="office-agent-context"
          role="dialog"
          aria-label={"Ações de " + menu.name}
        >
          <strong>{menu.name}</strong>
          <span>
            {menu.role} · {statusLabel[menu.status]}
          </span>
          <p>{menu.task}</p>
          <small>{menu.update}</small>
          {menu.taskPath &&
            /^\/(?!\/)[a-z]/i.test(menu.taskPath) &&
            !menu.taskPath.includes("\\") && (
              <a href={menu.taskPath}>Abrir tarefa</a>
            )}
          {menu.artifactPath &&
            /^\/(?!\/)[a-z]/i.test(menu.artifactPath) &&
            !menu.artifactPath.includes("\\") && (
              <a href={menu.artifactPath}>Ver entrega</a>
            )}
          {(
            [
              ["chat", "Conversar no Hub"],
              ["follow", "Acompanhar"],
              ["station", "Localizar estação"],
              ["edit", "Editar personagem"],
            ] as const
          ).map(([action, label]) => (
            <button
              key={action}
              onClick={() => {
                onAgentAction(menu, action);
                setMenu(null);
              }}
            >
              {label}
            </button>
          ))}
          <button onClick={() => setMenu(null)}>Fechar</button>
        </div>
      )}
      <div className="sr-only">
        {agents.map((agent) => (
          <button key={agent.id} onClick={() => select(agent)}>
            {agent.name}, {agent.role}
            {reviewIds.has(agent.id) ? ", revisão pendente" : ""}
          </button>
        ))}
      </div>
      {fullscreen && (
        <button
          className="office-exit-fullscreen"
          onClick={onExitFullscreen}
          aria-label="Sair da tela cheia"
        >
          <Minimize2 size={18} />
        </button>
      )}
    </div>
  );
}

export function FullscreenFloorBoard({
  presentation,
  nightBrightness,
  lighting,
  floors,
  agents,
  stationAgents,
  activeFloorId,
  simulation,
  liveAgents = false,
  meeting,
  selectedId,
  reviewIds,
  celebration,
  season,
  onSelectFloor,
  onSelectAgent,
}: {
  nightBrightness?: number;
  lighting?: string;
  presentation?: { start: () => void; seconds: number; onSeconds: (value: number) => void };
  floors: OfficeFloor[];
  agents: OfficeAgent[];
  stationAgents: OfficeAgent[];
  activeFloorId: string;
  simulation: boolean;
  liveAgents?: boolean;
  meeting?: OfficeMeeting | null;
  selectedId: string;
  reviewIds: Set<string>;
  celebration?: OfficeCelebration;
  season?: string;
  onSelectFloor: (id: string) => void;
  onSelectAgent: (agent: OfficeAgent) => void;
}) {
  const [registry]=useState(()=>new LiftRegistry());
  return (
    <section
      className="office-floor-board"
      aria-label="Todos os andares desta operação"
    >
      <header>
        <div>
          <span className="office-kicker">VISÃO DA OPERAÇÃO</span>
          <h2>Todos os andares</h2>
        </div>
        <span>
          {floors.length} {floors.length === 1 ? "andar" : "andares"} ·{" "}
          {agents.length} personagens
        </span>
        {presentation && (floors.length > 1 ? <div className="office-tour-start">
          <FloorInterval seconds={presentation.seconds} onChange={presentation.onSeconds}/>
          <button type="button" onClick={presentation.start}><Play size={15}/>Iniciar apresentação</button>
        </div> : <small>Adicione outro andar para iniciar a apresentação.</small>)}
      </header>
      <div className="office-floor-board-grid">
        {floors.map((floor, index) => {
          const floorAgents = getFloorAgents(agents, floor.id, meeting);
          return (
            <article
              key={floor.id}
              className={`office-floor-tile ${activeFloorId === floor.id ? "is-active" : ""}`}
            >
              <button
                type="button"
                className="office-floor-tile-heading"
                onClick={() => onSelectFloor(floor.id)}
              >
                <span>
                  <i>{String(index + 1).padStart(2, "0")}</i>
                  <strong>
                    {floor.name}
                    <small>{floor.purpose ?? "Operação geral"}</small>
                  </strong>
                </span>
                <small>
                  {
                    floorAgents.filter((agent) => agent.status === "working")
                      .length
                  }{" "}
                  trabalhando ·{" "}
                  {
                    floorAgents.filter((agent) => agent.status === "review")
                      .length
                  }{" "}
                  revisões
                </small>
              </button>
              <div className="office-floor-preview">
                <FloorThumbnail
                  lighting={lighting}
                  nightBrightness={nightBrightness}
                  agents={floorAgents}
                  stationAgents={stationAgents}
                  areas={floor.areas}
                  props={floor.props ?? []}
                  floorId={floor.id}
                  registry={registry}
                  floorStyle={floor.floorStyle}
                  floorColor={floor.floorColor}
                  meeting={meeting}
                  selectedId={selectedId}
                  simulation={simulation}
                  liveAgents={liveAgents}
                  fullscreen={false}
                  editingLayout={false}
                  onMoveProps={() => undefined}
                  onDeleteProp={() => undefined}
                  onSelect={onSelectAgent}
                  onExitFullscreen={() => undefined}
                  reviewIds={reviewIds}
                  celebration={celebration}
                  season={season}
                />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}


// Keep the grid dimensions stable while releasing offscreen Phaser worlds.
function FloorThumbnail(props: React.ComponentProps<typeof OfficeRoom>) {
  const host=useRef<HTMLDivElement>(null);
  const [visible,setVisible]=useState(typeof IntersectionObserver==='undefined');
  useEffect(()=>{
    if(!host.current || typeof IntersectionObserver==='undefined')return;
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{rootMargin:'180px'});
    observer.observe(host.current);
    return ()=>observer.disconnect();
  },[]);
  return <div ref={host}>{visible?<OfficeRoom {...props}/>:<div className="office-room" aria-hidden="true"/>}</div>;
}
