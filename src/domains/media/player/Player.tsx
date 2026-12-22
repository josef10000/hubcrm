import { useEffect, useState, useLayoutEffect, useRef, useMemo, type ReactNode } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  PictureInPicture2,
  Captions,
  AudioLines,
  X,
  Settings2,
  Music2,
  Cast,
  ListMusic,
  Moon,
  Repeat1,
} from 'lucide-react';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { useRadioStore } from '@/store/useRadioStore';
import type { MediaItem } from '../types';
import { clock, activeLine, lines, resumeAt } from './timeline';
import { useSession, useScene } from './bridge';
import { attach, bands } from './sound';
import './player.css';

interface Props {
  item: MediaItem;
  src: string;
  resume: number;
  scene: boolean;
  progress: (seconds: number, duration: number) => void;
  next: () => void;
  previous: () => void;
  close: () => void;
  canNext?: boolean;
  canPrevious?: boolean;
  queue?: MediaItem[];
  select?: (item: MediaItem) => void;
}
const init = { volume: 0.8, mute: false, speed: 1, advance: true, episode: false, sleep: 0, repeat: false };
function Icon({
  label,
  action,
  active,
  disabled,
  children,
  primary,
}: {
  label: string;
  action: () => void;
  active?: boolean;
  disabled?: boolean;
  children: ReactNode;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      className={'hm-icon' + (primary ? ' hm-play' : '')}
      aria-label={label}
      title={label}
      disabled={disabled}
      aria-pressed={active}
      onClick={action}
    >
      {children}
    </button>
  );
}
export default function Player(props: Props) {
  const privateMode = useHubPrivacy();
  const [prefs, setPrefs] = useState(init);
  return privateMode ? (
    <p className="hub-panel p-4">
      Reprodução pausada · modo privacidade{' '}
      <button type="button" className="ml-2 text-primary-400" onClick={props.close}>
        Fechar
      </button>
    </p>
  ) : (
    <Deck
      {...props}
      key={props.item.id + '|' + props.src}
      prefs={prefs}
      update={(changes) => setPrefs((p) => ({ ...p, ...changes }))}
    />
  );
}
function Deck({
  item,
  src,
  scene,
  resume,
  next,
  previous,
  canNext = true,
  canPrevious = true,
  close,
  progress,
  prefs,
  update,
  queue,
  select,
}: Props & { prefs: typeof init; update: (changes: Partial<typeof init>) => void }) {
  const video = item.kind === 'video';
  const el = useRef<HTMLVideoElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const graph = useRef<ReturnType<typeof attach> | null>(null);
  const [gains, gain] = useState([0, 0, 0]);
  const [level, compress] = useState(false);
  const [playing, playingNow] = useState(false);
  const [full, fullscreen] = useState(false);
  const [pip, allowPip] = useState(false);
  const [remote, allowRemote] = useState(false);
  const [position, at] = useState(0);
  const [duration, length] = useState(item.duration || 0);
  const [panel, show] = useState('');
  const [cc, captions] = useState(!!item.subtitle);
  const [track, load] = useState('');
  const [error, warn] = useState('');
  const [sleepLeft, left] = useState(0);
  const [languages, audio] = useState<string[]>([]);
  const last = useRef(0);
  const restored = useRef(false);
  const lyric = useMemo(() => lines(item.lyrics || ''), [item.lyrics]);
  const line = activeLine(lyric, position);
  const lyrics = useRef<HTMLDivElement>(null);
  const { volume, mute, speed, sleep, repeat } = prefs;
  const advance = video ? prefs.episode : prefs.advance;
  const latest = useRef({ next, previous, progress });
  useLayoutEffect(() => {
    latest.current = { next, previous, progress };
  });
  useScene(scene && playing, item.kind);
  const media = useMemo(() => {
    const seek = (t: number) => {
      const player = el.current;
      if (player && Number.isFinite(player.duration))
        player.currentTime = Math.min(player.duration, Math.max(0, t));
    };
    const play = () => {
      warn('');
      const player = el.current;
      if (!player) return;
      void graph.current?.wake().catch(() => warn('Não foi possível ativar o áudio.'));
      void player.play().catch((e) => {
        if (el.current === player && e?.name !== 'AbortError')
          warn(
            e?.name === 'NotAllowedError'
              ? 'Pressione reproduzir para iniciar.'
              : 'Não foi possível reproduzir. Confira o formato e o arquivo.',
          );
      });
    };
    return {
      title: item.title,
      artist: item.artist,
      album: item.album,
      seek,
      getElement: () => el.current,
      play,
      pause: () => el.current?.pause(),
      next: canNext ? () => latest.current.next() : undefined,
      previous: canPrevious ? () => latest.current.previous() : undefined,
    };
  }, [canNext, canPrevious, item.title, item.artist, item.album]);
  useSession(media);
  function toggle() {
    if (el.current?.paused) media.play();
    else media.pause();
  }
  function persist(player: HTMLVideoElement) {
    if (!restored.current || !Number.isFinite(player.duration)) return;
    last.current = Date.now();
    latest.current.progress(player.ended ? 0 : player.currentTime, player.duration);
  }
  useLayoutEffect(() => {
    const player = el.current!;
    const parent = shell.current;
    const save = () => persist(player);
    function measure() {
      fullscreen(document.fullscreenElement === parent);
    }
    document.addEventListener('fullscreenchange', measure);
    window.addEventListener('pagehide', save);
    allowPip(!!document.pictureInPictureEnabled && !!player.requestPictureInPicture);
    allowRemote(!!player.remote?.prompt);
    // A passive <video> with a local audio URL also supports lock-screen controls.
    return () => {
      document.removeEventListener('fullscreenchange', measure);
      window.removeEventListener('pagehide', save);
      save();
      player.pause();
      void graph.current?.dispose();
      graph.current = null;
    };
  }, []);
  useEffect(() => {
    const player = el.current!;
    player.volume = volume;
    player.muted = mute;
    player.playbackRate = speed;
  }, [volume, mute, speed]);
  useEffect(() => {
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
  }, [playing]);
  useEffect(() => {
    if (!sleep) return;
    const tick = () => {
      const remaining = sleep - Date.now();
      left(Math.max(0, Math.ceil(remaining / 60000)));
      if (remaining <= 0) {
        media.pause();
        update({ sleep: 0 });
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [sleep, media]);
  useEffect(() => {
    if (!item.subtitle || !video) return;
    const url = URL.createObjectURL(new Blob([item.subtitle], { type: 'text/vtt' }));
    load(url);
    return () => URL.revokeObjectURL(url);
  }, [item.subtitle, video]);
  useEffect(() => {
    const text = el.current?.textTracks[0];
    if (text) text.mode = cc ? 'showing' : 'disabled';
  }, [cc, track]);
  useEffect(() => {
    const box = lyrics.current;
    const current = box?.children[line];
    if (box && current instanceof HTMLElement)
      box.scrollTop = current.offsetTop - box.clientHeight / 2 + current.clientHeight / 2;
  }, [panel, line]);
  function openPanel(name: string) {
    show(panel === name ? '' : name);
  }
  function adjust(values: number[], limiter: boolean) {
    const player = el.current;
    if (!player) return;
    try {
      const eq = (graph.current ??= attach(player));
      eq.set(values, limiter);
      void eq.wake().catch(() => warn('Autorize o áudio do navegador.'));
      gain(values);
      compress(limiter);
    } catch {
      warn('Equalizador indisponível neste dispositivo.');
    }
  }
  async function maximize() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (shell.current?.requestFullscreen) await shell.current.requestFullscreen();
      else (el.current as HTMLVideoElement & { webkitEnterFullscreen: () => void }).webkitEnterFullscreen();
    } catch {
      warn('Tela cheia indisponível.');
    }
  }
  async function float() {
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await el.current?.requestPictureInPicture();
    } catch {
      warn('Não foi possível destacar o vídeo.');
    }
  }
  type Tracks = ArrayLike<{ label: string; language: string; enabled: boolean }>;
  const tracks = () => (el.current as (HTMLVideoElement & { audioTracks?: Tracks }) | null)?.audioTracks;
  function ready(player: HTMLVideoElement) {
    if (!Number.isFinite(player.duration)) return;
    length(player.duration);
    if (!restored.current) {
      restored.current = true;
      const start = resumeAt(resume, player.duration);
      if (start > 0) player.currentTime = start;
      player.playbackRate = speed;
      const available = tracks();
      if (available) audio(Array.from(available, (a, i) => a.label || a.language || 'Faixa ' + (i + 1)));
    }
  }
  const picture = item.cover?.startsWith('data:image/') ? item.cover : undefined;
  const local = src.startsWith('blob:') || src.startsWith('data:');
  return (
    <div
      ref={shell}
      className={'hub-panel hm-player ' + (video ? 'hm-cinema' : 'hm-music')}
      role="region"
      aria-label={video ? 'Reprodutor de cinema' : 'Reprodutor de música'}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget && e.target !== el.current) return;
        if (e.altKey || e.metaKey || e.ctrlKey) return;
        if (e.key === ' ' || e.key === 'k') toggle();
        else if (e.key === 'ArrowRight') media.seek(position + 10);
        else if (e.key === 'ArrowLeft') media.seek(position - 10);
        else if (e.key === 'm') update({ mute: !mute });
        else if (e.key === 'f') void maximize();
        else if (e.key === 'Escape') show('');
        else return;
        e.preventDefault();
      }}
    >
      <div className="hm-row hm-heading">
        {!video && <div className="hm-disc">{picture ? <img src={picture} alt="" /> : <Music2 />}</div>}
        <div className="hm-title">
          <small className="text-primary-400">
            {playing ? 'REPRODUZINDO' : 'EM PAUSA'} {sleep > 0 && ' · ' + sleepLeft + ' min'}
          </small>
          <h3>{item.title}</h3>
          <p>{[item.artist, item.album].filter(Boolean).join(' · ')}</p>
        </div>
        {playing && (
          <span aria-hidden className="hm-pulse text-primary-400">
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
        )}
        <Icon action={close} label="Fechar reprodutor">
          <X />
        </Icon>
      </div>
      <video
        ref={el}
        className={video ? 'hm-screen' : 'hidden'}
        src={src}
        autoPlay
        playsInline
        poster={video ? picture : undefined}
        aria-label={item.title}
        onClick={toggle}
        onLoadedMetadata={(e) => ready(e.currentTarget)}
        onDurationChange={(e) => ready(e.currentTarget)}
        onTimeUpdate={(e) => {
          const p = e.currentTarget;
          at(p.currentTime);
          if (Date.now() - last.current >= 5000) persist(p);
        }}
        onSeeked={(e) => persist(e.currentTarget)}
        onPlaying={() => {
          warn('');
          playingNow(true);
          const radio = useRadioStore.getState();
          if (radio.isPlaying) radio.setPlayingState(false);
        }}
        onPause={(e) => {
          playingNow(false);
          persist(e.currentTarget);
        }}
        onError={() => {
          playingNow(false);
          warn('Arquivo indisponível ou formato incompatível com o navegador.');
        }}
        onEnded={(e) => {
          const player = e.currentTarget;
          persist(player);
          if (sleep && sleep <= Date.now()) {
            update({ sleep: 0 });
            return;
          }
          if (repeat) {
            player.currentTime = 0;
            media.play();
          } else if (advance && canNext) next();
        }}
      >
        {track && (
          <track
            src={track}
            kind="subtitles"
            label="Legenda"
            srcLang="pt"
            default={cc}
            onError={() => warn('Falha ao ler a legenda WebVTT.')}
          />
        )}
      </video>
      <div className="hm-controls">
        <div className="hm-row hm-timeline">
          <span>{clock(position)}</span>
          <input
            aria-label="Posição na mídia"
            aria-valuetext={clock(position)}
            type="range"
            min="0"
            step=".1"
            value={Math.min(duration, position)}
            max={duration || 1}
            onChange={(e) => media.seek(+e.target.value)}
          />
          <span>{clock(duration)}</span>
        </div>
        <div className="hm-row hm-wrap">
          <div className="hm-row hm-primary">
            <Icon disabled={!canPrevious} action={previous} label="Anterior">
              <SkipBack />
            </Icon>
            <Icon action={() => media.seek(position - 10)} label="Voltar 10 segundos">
              <RotateCcw />
            </Icon>
            <Icon action={toggle} primary label={playing ? 'Pausar' : 'Reproduzir'}>
              {playing ? <Pause /> : <Play />}
            </Icon>
            <Icon action={() => media.seek(position + 10)} label="Avançar 10 segundos">
              <RotateCw />
            </Icon>
            <Icon disabled={!canNext} action={next} label="Próximo">
              <SkipForward />
            </Icon>
          </div>
          <div className="hm-row hm-volume">
            <Icon action={() => update({ mute: !mute })} label={mute ? 'Ativar som' : 'Silenciar'}>
              {mute || !volume ? <VolumeX /> : <Volume2 />}
            </Icon>
            <input
              aria-label="Volume da mídia"
              type="range"
              value={mute ? 0 : volume}
              min="0"
              max="1"
              step=".01"
              onChange={(e) => update({ volume: +e.target.value, mute: false })}
            />
          </div>
          <div className="hm-row hm-tools">
            {video && track && (
              <Icon action={() => captions(!cc)} active={cc} label="Legendas">
                <Captions />
              </Icon>
            )}
            {!video && item.lyrics && (
              <Icon action={() => openPanel('lyrics')} active={panel === 'lyrics'} label="Letra">
                <AudioLines />
              </Icon>
            )}
            {queue && select && (
              <Icon action={() => openPanel('queue')} active={panel === 'queue'} label="Fila de reprodução">
                <ListMusic />
              </Icon>
            )}
            {remote && (
              <Icon
                action={() =>
                  void el.current?.remote.prompt().catch(() => warn('Nenhum dispositivo conectado.'))
                }
                label="Transmitir para dispositivo"
              >
                <Cast />
              </Icon>
            )}
            {video && pip && (
              <Icon action={float} label="Janela flutuante">
                <PictureInPicture2 />
              </Icon>
            )}
            <Icon
              action={() => openPanel('settings')}
              active={panel === 'settings'}
              label="Ajustes de reprodução"
            >
              <Settings2 />
            </Icon>
            <Icon action={maximize} label={full ? 'Sair da tela cheia' : 'Expandir reprodutor'}>
              {full ? <Minimize /> : <Maximize />}
            </Icon>
          </div>
        </div>
        {error && (
          <p role="status" className="text-sm text-amber-400">
            {error}
          </p>
        )}
        {panel === 'lyrics' && (
          <div className="hm-list" ref={lyrics}>
            {lyric.length ? (
              lyric.map((row, i) => (
                <button key={i} type="button" aria-current={i === line} onClick={() => media.seek(row.time)}>
                  {row.text}
                </button>
              ))
            ) : (
              <p className="whitespace-pre-wrap">{item.lyrics}</p>
            )}
          </div>
        )}
        {panel === 'queue' && queue && select && (
          <QueuePage key={item.id} queue={queue} current={item.id} select={select} />
        )}
        {panel === 'settings' && (
          <div className="hm-settings">
            <div className="hm-row">
              <span>Velocidade</span>
              {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => (
                <button
                  type="button"
                  key={rate}
                  aria-pressed={speed === rate}
                  onClick={() => update({ speed: rate })}
                >
                  {rate}×
                </button>
              ))}
            </div>
            <div className="hm-row">
              <Moon size={16} />
              <span>Pausar em</span>
              {[15, 30, 60, 0].map((m) => (
                <button type="button" key={m} onClick={() => update({ sleep: m ? Date.now() + 60000 * m : 0 })}>
                  {m ? m + ' min' : 'Desligar'}
                </button>
              ))}
            </div>
            <div className="hm-row">
              <button
                type="button"
                aria-pressed={advance}
                onClick={() =>
                  update(video ? { episode: !advance, repeat: false } : { advance: !advance, repeat: false })
                }
              >
                Avanço automático
              </button>
              <button type="button" aria-pressed={repeat} onClick={() => update({ repeat: !repeat })}>
                <Repeat1 size={15} /> Repetir item
              </button>
              <button type="button" onClick={() => media.seek(0)}>
                Recomeçar
              </button>
            </div>
            {languages.length > 1 && (
              <div className="hm-row">
                <span>Áudio</span>
                {languages.map((name, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => Array.from(tracks() ?? []).forEach((t, j) => (t.enabled = j === i))}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
            {local && typeof AudioContext !== 'undefined' && (
              <>
                <div className="hm-row">
                  <strong>Equalizador</strong>
                  <button type="button" aria-pressed={level} onClick={() => adjust(gains, !level)}>
                    Suavizar picos
                  </button>
                  <button type="button" onClick={() => adjust([0, 0, 0], false)}>
                    Neutro
                  </button>
                </div>
                <div className="hm-bands">
                  {bands.map(([label], i) => (
                    <label key={label}>
                      {label} · {gains[i]} dB
                      <input
                        type="range"
                        min="-9"
                        max="9"
                        value={gains[i]}
                        onChange={(e) =>
                          adjust(
                            gains.map((v, j) => (i === j ? +e.target.value : v)),
                            level,
                          )
                        }
                      />
                    </label>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function QueuePage({
  queue,
  current,
  select,
}: {
  queue: MediaItem[];
  current: string;
  select: (entry: MediaItem) => void;
}) {
  const size = 50;
  const [page, turn] = useState(() =>
    Math.floor(
      Math.max(
        0,
        queue.findIndex((e) => e.id === current),
      ) / size,
    ),
  );
  const end = Math.max(0, Math.ceil(queue.length / size) - 1);
  const index = Math.min(end, page);
  const start = index * size;
  return (
    <>
      {end > 0 && (
        <div className="hm-row">
          <button type="button" disabled={!index} onClick={() => turn(index - 1)}>
            Anterior
          </button>
          <span>
            {index + 1} de {end + 1}
          </span>
          <button type="button" disabled={index === end} onClick={() => turn(index + 1)}>
            Próxima
          </button>
        </div>
      )}
      <div key={index} className="hm-list">
        {queue.slice(start, start + size).map((entry, i) => (
          <button
            type="button"
            key={entry.id}
            aria-current={entry.id === current}
            onClick={() => select(entry)}
          >
            {start + i + 1} · {entry.title}
          </button>
        ))}
      </div>
    </>
  );
}
