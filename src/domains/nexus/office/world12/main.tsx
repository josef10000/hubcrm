import { stampCount } from './pocket17';
import { circles } from '../lifeProfile';
import { useMediaScene } from './media16';
import type { OfficeSceneState } from '../phaser/sceneTypes';
import { furnish, shifts } from './stations';
import { calendar } from './calendar';
import { useAdaptive } from './adaptive';
import { useEffect, useState, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Clapperboard,
  Building2,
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
import { extraFloors } from './venues';
import { createSimulation } from './simulation';
import { choose, modes, type Mode } from './director';
import './world.css';

const starter = initialOfficeConfiguration.floors.filter((f) => f.operationId === op);
const floors = [
  ...openSpaces(installClubs(installCampus(installLifeFloors(starter, op), op), op), op),
  ...extraFloors(op),
].map(furnish);
const registry = new LiftRegistry();
const simulation = createSimulation(floors);
const noop = () => {};
const icons = {
  cinema: Clapperboard,
  city: Map,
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
// Keep one paused Phaser instance between automatic panorama shots. A user
// choosing the fixed city releases the engine and its texture cache entirely.
function Interior({ state }: { state?: OfficeSceneState }) {
  const last = useRef<OfficeSceneState | undefined>(undefined);
  useEffect(() => {
    if (state) last.current = state;
  }, [state]);
  const frame = state ?? last.current;
  return frame ? <PhaserOffice state={frame} suspended={!state} /> : null;
}
function Viewer() {
  useMediaScene();
  const climate = useOfficeWeather(true);
  const audio = useTourAudio();
  const quality = useRenderQuality();
  const [mode, setMode] = useState(loadMode);
  const [agents, setAgents] = useState(() => simulation.tick(Date.now()));
  const [shot, setShot] = useState(() => choose(mode, 0, floors, agents, [], simulation.feature()));
  const [show, setShow] = useState(true);
  const [notice, notify] = useState('');
  const index = useRef(0);
  const recent = useRef<string[]>([]);
  const timer = useRef(0);
  const [motion, setMotion] = useState(reduced.matches);
  const preset = useAdaptive(quality.mode, motion);
  const day = calendar(Date.now());
  const story = simulation.story();
  const skipped = useRef(-1);

  const playing =
    mode === 'cinema' && !motion && story && story.episode !== skipped.current ? story : undefined;
  const visible = playing?.floorId ?? shot.id;
  useEffect(() => {
    simulation.weather(!!climate.conditions?.rain);
  }, [climate.conditions?.rain]);
  function wake() {
    setShow(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setShow(false);
      notify('');
    }, 3500);
  }
  function advance(next: Mode = mode, manual = false) {
    if (manual && story) skipped.current = story.episode;

    const current = simulation.tick(Date.now());
    if (floor)
      recent.current = [visible, ...recent.current.filter((id) => id !== visible)].slice(0, floors.length - 1);
    const i = next === mode ? ++index.current : (index.current = 0);
    setShot(choose(next, i, floors, current, recent.current, simulation.feature(), climate.conditions));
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
    // Align to the resident clock. Do not wake a hidden TV between clock ticks.
    let beat = 0;
    const scheduleTick = () => {
      window.clearTimeout(beat);
      if (!document.hidden) {
        refresh();
        beat = window.setTimeout(scheduleTick, 5000 - (Date.now() % 5000) + 20);
      } else simulation.save();
    };
    scheduleTick();
    window.addEventListener('pagehide', simulation.save);
    document.addEventListener('visibilitychange', scheduleTick);
    reduced.addEventListener('change', change);
    return () => {
      window.clearTimeout(beat);
      clearTimeout(timer.current);
      window.removeEventListener('pagehide', simulation.save);
      document.removeEventListener('visibilitychange', scheduleTick);
      reduced.removeEventListener('change', change);
    };
  }, []);
  const floor = floors.find((f) => f.id === visible);
  const locals = agents.filter((a) => a.floorId === visible);
  const seats = shifts(
    floor,
    locals,
    !day.off && ['arrival', 'morning', 'afternoon'].includes(day.band),
    story,
  );
  const focus = locals.find((a) => a.id === (playing?.lead ?? shot.follow));
  const portrait = focus && show ? simulation.spotlight(focus.id) : undefined;
  const automatic = mode !== 'city';
  // All locations in a sequence count as recent, not only its establishing shot.
  const wasPlaying = useRef(false);
  useEffect(() => {
    if (playing) {
      wasPlaying.current = true;
      recent.current = [visible, ...recent.current.filter((id) => id !== visible)].slice(0, floors.length - 1);
    } else if (wasPlaying.current) {
      wasPlaying.current = false;
      if (mode === 'cinema' && !motion && !story) advance();
    }
  }, [visible, playing?.start, mode, motion]);
  useEffect(() => {
    if (!automatic || playing) return;
    const ms = motion
      ? 55000
      : floor
        ? locals.length
          ? (shot.hold ?? (shot.title ? 32000 : shot.follow ? 27000 : 21000))
          : 3000
        : 16000;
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
  }, [shot, mode, motion, !!locals.length, playing?.start]);
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      notify('Tela cheia indisponível neste navegador');
    }
  }
  const caption =
    (playing?.chapter
      ? 'Capítulo ' + playing.chapter + ' · ' + playing.title + ' · ' + playing.names
      : playing?.title) ??
    (shot.title && (shot.id === 'city' || locals.some((a) => a.id === shot.follow))
      ? (shot.starts && Date.now() < shot.starts ? 'Em breve · ' : '') + shot.title
      : (floor?.name ?? 'Carapicuíba'));
  const [premiere, showPremiere] = useState(false);
  useEffect(() => {
    if (!playing?.chapter) {
      showPremiere(false);
      return;
    }
    showPremiere(true);
    const id = window.setTimeout(() => showPremiere(false), 5200);
    return () => window.clearTimeout(id);
  }, [playing?.episode, playing?.chapter]);
  const levels = { economy: 'Econômico', balanced: 'Equilibrado', high: 'Alto' };
  return (
    <OfficeWeather.Provider value={climate}>
      <TourAudio.Provider value={audio}>
        <RenderQuality.Provider value={preset}>
          <main
            onPointerMove={wake}
            onPointerDown={wake}
            onKeyDown={wake}
            className={show ? '' : 'quiet'}
            data-view={visible}
            data-fps={preset.fps}
          >
            <section aria-label={caption} inert>
              {!floor && (
                <HubCity
                  key={mode}
                  flyover={mode === 'cinema'}
                  watchOnly
                  onOffice={noop}
                  onExit={noop}
                  season={day.season}
                  celebration={day.season === 'Réveillon' || day.season === 'Ano-Novo' ? day.season : undefined}
                  visual={visual}
                  working={0}
                  agents={agents.length}
                  sales={0}
                  niches={0}
                  products={0}
                />
              )}
              {mode !== 'city' && (
                <Interior
                  state={
                    floor
                      ? {
                          watchOnly: true,
                          cameraKey: 'tour:tv-' + floor.id,
                          floorId: floor.id,
                          agents: seats.agents,
                          areas: floor.areas,
                          props: seats.props,
                          floorColor: floor.floorColor,
                          floorStyle: floor.floorStyle,
                          animated: true,
                          editing: false,
                          reducedMotion: motion,
                          selectedId: '',
                          select: noop,
                          move: noop,
                          autoCamera: true,
                          followId: playing?.lead ?? shot.follow,
                          story: story?.floorId === visible ? story : undefined,
                          season: day.season,
                          celebration:
                            story?.floorId === visible && story.action === 'cheer' ? story.title : undefined,
                          registry,
                          lighting: 'auto',
                        }
                      : undefined
                  }
                />
              )}
            </section>
            <div key={visible} className="fade" />
            {premiere && playing?.chapter && !show && (
              <div
                style={{
                  position: 'absolute',
                  bottom: '6vh',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  background: '#061220bc',
                  padding: '.65rem 1.15rem',
                  borderRadius: '1rem',
                  textAlign: 'center',
                  pointerEvents: 'none',
                }}
              >
                <strong>
                  {playing.title} · {playing.chapter}/3
                </strong>
                <br />
                {playing.names}
              </div>
            )}
            {portrait && (
              <div className="tv-resident">
                <strong>{portrait.name}</strong>
                <span>
                  {circles[portrait.profile.circle]} · {portrait.profile.food}
                </span>
                {portrait.goal && <span>Próximo carimbo · {portrait.goal}</span>}
                {portrait.friend && <span>Amizade · {portrait.friend}</span>}
                {portrait.pocket && (
                  <span>
                    {stampCount(portrait.pocket.stamps)} carimbos · {portrait.pocket.balance} créditos virtuais
                  </span>
                )}
              </div>
            )}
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
                      onClick={() => advance(key, true)}
                    >
                      <Icon />
                    </button>
                  );
                })}
                {automatic && (
                  <button title="Próxima cena" aria-label="Próxima cena" onClick={() => advance(mode, true)}>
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
