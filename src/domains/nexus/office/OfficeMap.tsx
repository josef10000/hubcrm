import { useEffect, useState, type CSSProperties } from "react";
import { useReducedMotion } from "framer-motion";
import { Minimize2, Trash2 } from "lucide-react";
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
  const visualStatus =
    agent.status === "break" || agent.status === "offline"
      ? "idle"
      : agent.status === "blocked"
        ? "review"
        : agent.status;
  const pose =
    agent.accessibility === "wheelchair"
      ? working
        ? "type"
        : "sit"
      : (poseOverride ?? (working ? "type" : agentPose(visualStatus)));
  return (
    <HabblaudCharacter
      seed={agent.look}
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
  agents,
  stationAgents,
  areas,
  props = [],
  floorId,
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
  onAgentAction?: (
    agent: OfficeAgent,
    action: "chat" | "follow" | "edit" | "station",
  ) => void;
  agents: OfficeAgent[];
  stationAgents: OfficeAgent[];
  areas: OfficeArea[];
  props?: OfficeProp[];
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
  const [menuSnapshot, setMenu] = useState<OfficeAgent | null>(null);
  const menu = agents.find((agent) => agent.id === menuSnapshot?.id) ?? null;
  useEffect(() => {
    setMenu(null);
  }, [floorId]);
  useEffect(() => {
    if (!menu) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu(null);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menu]);
  const [selectedProps, setSelectedProps] = useState<string[]>([]);
  useEffect(() => {
    setSelectedProps([]);
  }, [floorId, editingLayout]);
  const hour = new Date().getHours();
  const effectiveLight =
    lighting === "auto"
      ? hour < 6 || hour >= 20
        ? "night"
        : hour >= 17
          ? "evening"
          : "day"
      : lighting;
  const sceneProps: OfficeProp[] = [
    ...props.filter((p) => !p.hidden),
    ...stationAgents
      .filter(
        (agent) =>
          agent.floorId === floorId &&
          !props.some(
            (p) => p.kind === "workstation" && p.agentId === agent.id,
          ),
      )
      .map((agent) => {
        const area = areas.find((a) => a.id === agent.areaId) ?? {
          x: 50,
          y: 55,
        };
        return {
          id: "workstation:" + agent.id,
          name: "Estação de " + agent.name,
          kind: "workstation" as const,
          agentId: agent.id,
          x: area.x,
          y: area.y,
          size: 74,
          workstationModel: agent.workstationModel,
        };
      }),
  ];
  const select = (agent: OfficeAgent) => {
    onSelect(agent);
    setMenu(agent);
  };
  return (
    <div
      className="office-room office-phaser-room"
      style={{ "--floor-tint": floorColor } as CSSProperties}
      aria-label="Mapa 2D do escritório"
    >
      <PhaserOffice
        state={{
          agents,
          areas,
          props: sceneProps,
          floorColor,
          floorStyle,
          editing: editingLayout,
          animated: simulation || liveAgents,
          reducedMotion,
          selectedId,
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
          lighting: effectiveLight,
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
            {sceneProps.map((prop) => (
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
          {selectedProps.length > 0 && (
            <div className="office-editor-actions">
              <button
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
      {menu && onAgentAction && (
        <div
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
                <OfficeRoom
                  lighting={lighting}
                  nightBrightness={nightBrightness}
                  agents={floorAgents}
                  stationAgents={stationAgents}
                  areas={floor.areas}
                  props={floor.props ?? []}
                  floorId={floor.id}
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
