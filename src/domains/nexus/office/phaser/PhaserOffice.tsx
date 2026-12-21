import {TourAudio} from '../tourSound';
import {pauseHiddenGame, RenderQuality} from '../renderQuality';
import { OfficeSale, OfficeSignal } from "../officeSales";
import { OfficeWeather } from "../officeWeather";
import { officeViewport } from "./panorama";
import { Ambience } from "./Ambience";
import { useContext, useEffect, useRef, useState } from "react";
import type { OfficeSceneState } from "./sceneTypes";

export function PhaserOffice({ state }: { state: OfficeSceneState }) {
  const {fps} = useContext(RenderQuality);
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(state);
  const sceneRef = useRef<{
    state: OfficeSceneState;
    resetCamera: () => void;

    zoomBy: (amount: number) => void;
  } | null>(null);
  const tourAudio=useContext(TourAudio);
  const touring=state.cameraKey?.startsWith("tour:");
  const climate = useContext(OfficeWeather);
  state = {
    ...state,
    cue: tourAudio?.sound ? (kind,point)=>tourAudio.mixer.current?.cue(kind,point) : undefined,
    listen: tourAudio?.sound ? view=>tourAudio.mixer.current?.listen(view) : undefined,
    saleUntil: useContext(OfficeSale),
    signal:useContext(OfficeSignal),
    weather: climate?.conditions,
  };
  const [error, setError] = useState(false);
  latest.current = state;
  useEffect(() => {
    if (sceneRef.current) sceneRef.current.state = state;
  }, [state]);
  useEffect(() => {
    let stopped = false;
    let destroy: (() => void) | undefined;
    void Promise.all([import("phaser"), import("./OfficeScene")])
      .then(([{ default: Phaser }, { OfficeScene }]) => {
        if (stopped || !host.current) return;
        const scene = new OfficeScene(latest.current);
        sceneRef.current = scene;
        const node = host.current;
        const viewport = () => officeViewport(node.clientWidth, node.clientHeight);
        scene.viewport = viewport();
        const game = new Phaser.Game({
          type: Phaser.CANVAS,
          parent: host.current,
          width: scene.viewport.worldWidth,
          height: 640,
          backgroundColor: "#bd9b70",
          pixelArt: true,
          antialias: false,
          scale: {
            mode: Phaser.Scale.FIT,
            autoCenter: Phaser.Scale.CENTER_BOTH,
          },
          scene,
          fps: { target: fps, limit: fps, forceSetTimeOut: false },
          audio: { noAudio: true },
        });
        const observer = new ResizeObserver(() => {
          if (stopped || !game.isBooted || !node.clientHeight || !node.clientWidth) return;
          const next = viewport();
          scene.viewport = next;
          if (game.scale.width !== next.worldWidth) game.scale.setGameSize(next.worldWidth, 640);
          else game.scale.refresh();
        });
        observer.observe(node);
        const release = pauseHiddenGame(game);
        destroy = () => {
          release();
          observer.disconnect();
          game.destroy(true);
        };
      })
      .catch(() => {
        if (!stopped) setError(true);
      });
    return () => {
      stopped = true;
      sceneRef.current = null;
      destroy?.();
    };
  }, [fps]);
  return (
    <div ref={host} className="office-phaser-host" aria-label="Escritório de agentes no Phaser">
      {!touring && <Ambience zoom={(n) => sceneRef.current?.zoomBy(n)} />}
      {!state.watchOnly && <button
        type="button"
        className="office-camera-reset"
        onClick={() => sceneRef.current?.resetCamera()}
        title="Arraste para explorar e use a roda do mouse para zoom"
      >
        Visão geral
      </button>}
      {error && (
        <p role="alert">Não foi possível carregar o escritório. Atualize a página para tentar novamente.</p>
      )}
    </div>
  );
}
