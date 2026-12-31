import { hubMotion } from '@shared/motion/hubMotion';
import { useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useUI } from '@/contexts/UIContext';
import { visit, type Trail } from './workspaceSession';

/** Keep local filters in memory only, and never navigate beyond this Hub session. */
export function WorkspaceHistory({ visible }: {visible: boolean}) {
  const { key, pathname } = useLocation();
  const action = useNavigationType();
  const navigate = useNavigate();
  const { globalSearch, setGlobalSearch } = useUI();
  const trail = useRef<Trail>({ keys: [], index: -1 });
  const records = useRef(new Map<string, { scroll: number; filter: string }>());
  const [buttons, setButtons] = useState({ back: false, forward: false });
  useLayoutEffect(() => {
    const entry = records.current.get(key);
    if (entry && trail.current.keys[trail.current.index] === key) entry.filter = globalSearch;
  }, [globalSearch, key]);
  useLayoutEffect(() => {
    const current = visit(trail.current, key, action);
    trail.current = current;
    setButtons({ back: current.index > 0, forward: current.index + 1 < current.keys.length });
    const history = records.current;
    for (const id of history.keys()) if (!current.keys.includes(id)) history.delete(id);
    const area = document.querySelector<HTMLElement>('[data-hub-scroll-area]');
    if (!area) return;
    const entry = history.get(key) || { scroll: 0, filter: '' };
    history.set(key, entry);
    setGlobalSearch(entry.filter);
    const target = entry.scroll;
    const restore = () => {
      area.scrollTop = target;
      if (area.scrollTop >= target - 1) stop();
    };
    const observer = new MutationObserver(restore);
    const delay = window.setTimeout(stop, 2500);
    function stop() {
      observer.disconnect();
      window.clearTimeout(delay);
      area?.removeEventListener('wheel', stop);
      area?.removeEventListener('touchstart', stop);
    }
    if (target) {
      observer.observe(area, { childList: true, subtree: true });
      area.addEventListener('wheel', stop, { passive: true });
      area.addEventListener('touchstart', stop, { passive: true });
    }
    restore();
    const motion = hubMotion();
    const transition = action !== 'POP' ? motion?.play(area, 'fade') : undefined;
    const indicator = document.querySelector('main nav [aria-current="page"]');
    if (indicator) motion?.play(indicator, 'enter');
    const saveScroll = () => { entry.scroll = area.scrollTop; };
    area.addEventListener('scroll', saveScroll);
    return () => {
      stop();
      transition?.cancel();
      area.removeEventListener('scroll', saveScroll);
    };
  }, [action, key, pathname, setGlobalSearch]);
  if (!visible) return null;
  return <div className="flex shrink-0">
    <button type="button" disabled={!buttons.back} aria-label="Voltar no Hub" title="Voltar" className="rounded-lg p-1.5 hover:bg-white/5 disabled:opacity-30" onClick={() => navigate(-1)}><ArrowLeft size={14}/></button>
    <button type="button" disabled={!buttons.forward} aria-label="Avançar no Hub" title="Avançar" className="rounded-lg p-1.5 hover:bg-white/5 disabled:opacity-30" onClick={() => navigate(1)}><ArrowRight size={14}/></button>
  </div>;
}
