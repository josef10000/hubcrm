import { TourAudio } from '../tourSound';
import { RenderQuality } from '../renderQuality';
import { defaultView, restore, persist, limit, magnify } from './camera';
import { useContext, useEffect, useRef } from 'react';
import { Volume2, VolumeX, Crosshair, Minus, Plus, Minimize2, Building2 } from 'lucide-react';
import { OfficeWeather, useOfficeWeather, defaultCity } from '../officeWeather';
import { createScene, type Scene } from './scene';
import { containsTower, lots, parks } from './layout';
import './city.css';

type Props = Omit<Scene, 'weather'> & { watchOnly?:boolean; flyover?:boolean; onExit: () => void; onOffice: () => void };
export default function HubCity(props: Props) {
  const audio = useContext(TourAudio);
  const mixer = audio?.mixer;
  const quality = useContext(RenderQuality);
  const office = useContext(OfficeWeather);
  const same =
    office?.city.latitude === defaultCity.latitude && office.city.longitude === defaultCity.longitude;
  const local = useOfficeWeather(true, !same);
  const climate = same ? office : local;
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef({ ...props, weather: climate.conditions });
  useEffect(() => {
    state.current = { ...props, weather: climate.conditions };
  }, [props, climate.conditions]);
  const view = useRef(defaultView());
  const wake = useRef(() => {});
  function zoom(factor: number) {
    view.current = magnify(view.current, factor);
    wake.current();
  }
  useEffect(() => {
    const el = canvas.current!;
    const c = el.getContext('2d', { alpha: false })!;
    const draw = createScene();
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0,
      last = -Infinity,
      dirty = true;
    view.current = state.current.watchOnly ? { ...defaultView(), zoom: 1.19 } : restore();
    const shown = { ...view.current };
    const started = performance.now();
    let save = 0;
    wake.current = () => {
      dirty = true;
      window.clearTimeout(save);
      save = window.setTimeout(() => persist(view.current), 400);
    };
    function resize() {
      const ratio = Math.min(devicePixelRatio || 1, quality.width / el.clientWidth, quality.height / el.clientHeight);
      el.width = Math.round(el.clientWidth * ratio);
      el.height = Math.round(el.clientHeight * ratio);
      dirty = true;
    }
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(el);
    resize();
    function frame(t: number) {
      raf = requestAnimationFrame(frame);
      if (document.hidden || !el.width || !el.height || (!dirty && t - last < (motion.matches ? 1000 : 1000 / quality.fps - .5)))
        return;
      dirty = false;
      last = t;
      const w = el.width,
        h = el.height,
        fit = Math.min(w / 1920, h / 1080);
      // Slowly approach the tower only in the automatic programme. The fixed view never moves.
      if (state.current.flyover && !motion.matches) {
        const phase = Math.min(1, (t-started)/16000);
        const sweep = Math.sin(Math.PI * phase);
        view.current = { zoom: 1.19 + .64 * phase * phase, x: 105 * sweep, y: -50 * sweep };
      }
      const target = limit(view.current, w, h);
      for (const key of ['zoom', 'x', 'y'] as const) {
        const gap = target[key] - shown[key];
        shown[key] += motion.matches || Math.abs(gap) < 0.0001 ? gap : gap * 0.34;
      }
      const v = limit(shown, w, h);
      if (mixer?.current) {
        // Invert the same translation and scale used by the canvas.
        const x = -v.x / v.zoom, y = -v.y / v.zoom - 18;
        const distance = (lot: typeof lots[number]) => (lot.x-x)**2 + (lot.y-y)**2;
        const source = lots.reduce((a,b) => distance(a) < distance(b) ? a : b);
        mixer.current.listen({ x, y, zoom:v.zoom, venue:source.kind, source,
          throughWall:!parks.has(source.kind), rain:!!state.current.weather?.rain, outside:true });
      }
      const scale = fit * v.zoom;
      const zoomLabel = v.zoom.toFixed(2);
      if (el.dataset.zoom !== zoomLabel) el.dataset.zoom = zoomLabel;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = '#091d32';
      c.fillRect(0, 0, w, h);
      c.setTransform(scale, 0, 0, scale, w / 2 + v.x * fit, h / 2 + v.y * fit + 18 * scale);
      c.imageSmoothingEnabled = false;
      draw(
        c,
        state.current,
        Date.now() + (state.current.visual.offset ?? 0),
        motion.matches ? 0 : t / 1000,
        motion.matches,
      );
    }
    const unit = () => Math.min(el.clientWidth / 1920, el.clientHeight / 1080);
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      view.current = magnify(
        view.current,
        Math.exp(-Math.sign(event.deltaY) * 0.155),
        (event.offsetX - el.clientWidth / 2) / unit(),
        (event.offsetY - el.clientHeight / 2) / unit(),
      );
      wake.current();
    };
    el.ondblclick = (e) => {
      const zoom = Math.min(5, Math.max(2.6, shown.zoom * 1.55));
      view.current = {
        zoom,
        x: ((shown.x - (e.offsetX - el.clientWidth / 2) / unit()) * zoom) / shown.zoom,
        y: ((shown.y - (e.offsetY - el.clientHeight / 2) / unit()) * zoom) / shown.zoom,
      };
      wake.current();
    };
    let drag: { x: number; y: number; moved: boolean } | undefined;
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, moved: false };
    };
    el.onpointermove = (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      view.current.x += dx / unit();
      view.current.y += dy / unit();
      drag = { x: e.clientX, y: e.clientY, moved: true };
      wake.current();
    };
    el.onpointercancel = () => {
      drag = undefined;
    };
    el.onpointerup = (e) => {
      if (drag && !drag.moved) {
        const p = new DOMPoint(
          (e.offsetX * el.width) / el.clientWidth,
          (e.offsetY * el.height) / el.clientHeight,
        ).matrixTransform(c.getTransform().inverse());
        if (containsTower(p.x, p.y, state.current.visual.level)) state.current.onOffice();
      }
      drag = undefined;
    };
    el.addEventListener('wheel', wheel, { passive: false });
    function visibility() {
      cancelAnimationFrame(raf);
      if (!document.hidden) {
        dirty = true;
        raf = requestAnimationFrame(frame);
      }
    }
    document.addEventListener('visibilitychange',visibility);
    visibility();
    return () => {
      document.removeEventListener('visibilitychange',visibility);
      window.clearTimeout(save);
      if (!state.current.watchOnly) persist(view.current);
      el.ondblclick = null;
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      el.removeEventListener('wheel', wheel);
      el.onpointerup = el.onpointermove = el.onpointerdown = el.onpointercancel = null;
    };
  }, [mixer, quality]);
  return (
    <div className="hub-city90">
      <canvas
        ref={canvas}
        aria-label="Hub City · Panorama fixo de Carapicuíba"
        data-weather={
          climate.failed
            ? 'offline'
            : climate.conditions?.rain
              ? 'rain'
              : climate.conditions
                ? 'current'
                : 'loading'
        }
      />
      {!props.watchOnly && <nav aria-label="Controles da Hub City" className="office-tour-dock">
        <button type="button" aria-label="Afastar" onClick={() => zoom(0.8)}>
          <Minus size={18} />
        </button>
        <button type="button" aria-label="Aproximar" onClick={() => zoom(1.25)}>
          <Plus size={18} />
        </button>
        <button
          type="button"
          aria-label="Centralizar cidade"
          onClick={() => {
            view.current = defaultView();
            wake.current();
          }}
        >
          <Crosshair size={18} />
        </button>
        {audio && <button type="button" aria-label="Som" aria-pressed={audio.sound} onClick={audio.toggle}>
          {audio.sound ? <Volume2 size={18}/> : <VolumeX size={18}/>}
        </button>}
        <button type="button" aria-label="Entrar no Office" onClick={props.onOffice}>
          <Building2 size={18} />
        </button>
        <button type="button" aria-label="Sair da Hub City" onClick={props.onExit}>
          <Minimize2 size={18} />
        </button>
      </nav>}
    </div>
  );
}
