import { officeViewport } from "./panorama";
import { Ambience } from "./Ambience";
import { useEffect, useRef, useState } from "react";
import type { OfficeSceneState } from "./sceneTypes";

export function PhaserOffice({ state }: { state: OfficeSceneState }) {
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(state);
  const sceneRef = useRef<{
    state: OfficeSceneState;
    resetCamera: () => void;
    rain: boolean;
    zoomBy: (amount: number) => void;
  } | null>(null);
  const [rain, setRain] = useState(false);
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
          fps: { target: 30, forceSetTimeOut: false },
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
        destroy = () => {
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
  }, []);
  return (
    <div ref={host} className="office-phaser-host" aria-label="Escritório de agentes no Phaser">
      <Ambience
        rain={rain}
        toggle={() => {
          if (sceneRef.current) {
            sceneRef.current.rain = !rain;
            setRain(!rain);
          }
        }}
        zoom={(n) => sceneRef.current?.zoomBy(n)}
      />
      <button
        type="button"
        className="office-camera-reset"
        onClick={() => sceneRef.current?.resetCamera()}
        title="Arraste para explorar e use a roda do mouse para zoom"
      >
        Visão geral
      </button>
      {error && (
        <p role="alert">Não foi possível carregar o escritório. Atualize a página para tentar novamente.</p>
      )}
    </div>
  );
}
