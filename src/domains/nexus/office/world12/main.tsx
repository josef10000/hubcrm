import { useEffect, useState, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Clapperboard,
  Building2,
  Layers,
  Briefcase,
  Leaf,
  Maximize,
  SkipForward,
  Volume2,
  VolumeX,
  Map,
  Gauge,
} from 'lucide-react';
import { initialOfficeConfiguration } from '../officeConfiguration';
import { MAIN_OPERATION_ID as op } from '../officeModel';
import { installLifeFloors } from '../lifeFloors';
import { installCampus } from '../installCampus';
import { installClubs } from '../floorKit';
import { openSpaces } from '../outside45';
import { OfficeWeather, useOfficeWeather } from '../officeWeather';
import { TourAudio, useTourAudio } from '../tourSound';
import { RenderQuality, useRenderQuality } from '../renderQuality';
import { PhaserOffice } from '../phaser/PhaserOffice';
import { LiftRegistry } from '../phaser/liftTraffic';
import HubCity from '../panorama90/HubCity';
import Tower from './Tower';
import { extraFloors } from './venues';
import { createSimulation } from './simulation';
import { choose, modes, type Mode } from './director';
import './world.css';

const starter = initialOfficeConfiguration.floors.filter((f) => f.operationId === op);
const floors = [
  ...openSpaces(installClubs(installCampus(installLifeFloors(starter, op), op), op), op),
  ...extraFloors(op),
];
const registry = new LiftRegistry();
const simulation = createSimulation(floors);
const noop = () => {};
const icons = {
  cinema: Clapperboard,
  city: Map,
  tower: Layers,
  office: Building2,
  work: Briefcase,
  relax: Leaf,
};
const storage = 'hub.city.tv.mode';
function loadMode(): Mode {
  try {
    const key = localStorage.getItem(storage);
    if (key && Object.hasOwn(modes, key)) return key as Mode;
  } catch {
    /* sessão privada */
  }
  return 'cinema';
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const visual = { level: 4, signs: [[], [], [], []], crowd: 10, events: {} };
function Viewer() {
  const climate = useOfficeWeather(true);
  const audio = useTourAudio();
  const quality = useRenderQuality();
  const [mode, setMode] = useState(loadMode);
  const [agents, setAgents] = useState(() => simulation.tick(Date.now()));
  const [shot, setShot] = useState(() => choose(mode, 0, floors, agents, [], simulation.event()));
  const [show, setShow] = useState(true);
  const [notice, notify] = useState('');
  const index = useRef(0);
  const recent = useRef<string[]>([]);
  const timer = useRef(0);
  const [motion, setMotion] = useState(reduced.matches);
  function wake() {
    setShow(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setShow(false);
      notify('');
    }, 3500);
  }
  function advance(next: Mode = mode) {
    const current = simulation.tick(Date.now());
    if (floor)
      recent.current = [shot.id, ...recent.current.filter((id) => id !== shot.id)].slice(0, floors.length - 1);
    const i = next === mode ? ++index.current : (index.current = 0);
    setShot(choose(next, i, floors, current, recent.current, simulation.event()));
    setAgents(current);
    setMode(next);
    try {
      localStorage.setItem(storage, next);
    } catch {
      /* sessão privada */
    }
  }
  useEffect(() => {
    wake();
    const refresh = () => {
      if (!document.hidden) setAgents(simulation.tick(Date.now()));
      else simulation.save();
    };
    const change = () => setMotion(reduced.matches);
    const interval = setInterval(() => {
      if (!document.hidden) setAgents(simulation.tick(Date.now()));
    }, 1500);
    window.addEventListener('pagehide', simulation.save);
    document.addEventListener('visibilitychange', refresh);
    reduced.addEventListener('change', change);
    return () => {
      clearInterval(interval);
      clearTimeout(timer.current);
      window.removeEventListener('pagehide', simulation.save);
      document.removeEventListener('visibilitychange', refresh);
      reduced.removeEventListener('change', change);
    };
  }, []);
  const floor = floors.find((f) => f.id === shot.id);
  const locals = agents.filter((a) => a.floorId === shot.id);
  const automatic = mode !== 'city' && mode !== 'tower';
  useEffect(() => {
    if (!automatic) return;
    const ms = motion ? 55000 : floor ? (locals.length ? 26000 : 3000) : 16000;
    let id = 0;
    const schedule = () => {
      clearTimeout(id);
      if (!document.hidden) id = window.setTimeout(() => advance(), ms);
    };
    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      clearTimeout(id);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [shot, mode, motion, !!locals.length]);
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      notify('Tela cheia indisponível neste navegador');
    }
  }
  const caption =
    shot.title && locals.some((a) => a.id === shot.follow)
      ? shot.title
      : (floor?.name ?? (shot.id === 'tower' ? 'Hub Symples' : 'Carapicuíba'));
  const levels = { economy: 'Econômico', balanced: 'Equilibrado', high: 'Alto' };
  return (
    <OfficeWeather.Provider value={climate}>
      <TourAudio.Provider value={audio}>
        <RenderQuality.Provider value={quality.preset}>
          <main
            onPointerMove={wake}
            onPointerDown={wake}
            onKeyDown={wake}
            className={show ? '' : 'quiet'}
            data-view={shot.id}
          >
            <section aria-label={caption} inert>
              {shot.id === 'city' ? (
                <HubCity
                  key={mode}
                  flyover={mode === 'cinema'}
                  watchOnly
                  onOffice={noop}
                  onExit={noop}
                  visual={visual}
                  working={0}
                  agents={agents.length}
                  sales={0}
                  niches={0}
                  products={0}
                />
              ) : floor ? (
                <PhaserOffice
                  state={{
                    watchOnly: true,
                    cameraKey: 'tour:tv-' + floor.id,
                    floorId: floor.id,
                    agents: locals,
                    areas: floor.areas,
                    props: floor.props ?? [],
                    floorColor: floor.floorColor,
                    floorStyle: floor.floorStyle,
                    animated: true,
                    editing: false,
                    reducedMotion: motion,
                    selectedId: '',
                    select: noop,
                    move: noop,
                    autoCamera: true,
                    followId: shot.follow,
                    registry,
                    lighting: 'auto',
                  }}
                />
              ) : (
                <Tower agents={agents} floors={floors} rain={climate.conditions?.rain} />
              )}
            </section>
            <div key={shot.id} className="fade" />
            <aside>
              <p>{notice || (audio.failed ? 'Áudio indisponível' : caption + ' · ' + modes[mode])}</p>
              <nav aria-label="Exibição da Hub City">
                {(Object.keys(modes) as Mode[]).map((key) => {
                  const Icon = icons[key];
                  return (
                    <button
                      key={key}
                      title={modes[key]}
                      aria-label={modes[key]}
                      aria-pressed={mode === key}
                      onClick={() => advance(key)}
                    >
                      <Icon />
                    </button>
                  );
                })}
                {automatic && (
                  <button title="Próxima cena" aria-label="Próxima cena" onClick={() => advance()}>
                    <SkipForward />
                  </button>
                )}
                <button
                  title={'Qualidade · ' + levels[quality.mode]}
                  aria-label="Qualidade"
                  onClick={() => {
                    const next = ({ economy: 'balanced', balanced: 'high', high: 'economy' } as const)[
                      quality.mode
                    ];
                    quality.select(next);
                    notify(levels[next]);
                  }}
                >
                  <Gauge />
                </button>
                <button title="Som" aria-label="Som" aria-pressed={audio.sound} onClick={audio.toggle}>
                  {audio.sound ? <Volume2 /> : <VolumeX />}
                </button>
                <button title="Tela cheia" aria-label="Tela cheia" onClick={fullscreen}>
                  <Maximize />
                </button>
              </nav>
            </aside>
          </main>
        </RenderQuality.Provider>
      </TourAudio.Provider>
    </OfficeWeather.Provider>
  );
}
createRoot(document.getElementById('world')!).render(<Viewer />);
