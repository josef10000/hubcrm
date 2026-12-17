import { useEffect, useRef, useState } from 'react';
import type { OfficeFloor, OfficeViewMode } from './officeModel';

type RotationOrder = 'random' | 'sequence';

export function useOfficeFullscreen(floors: OfficeFloor[], activeFloorId?: string) {
  const pageRef = useRef<HTMLDivElement>(null);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [fallbackFullscreen, setFallbackFullscreen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [mode, setMode] = useState<OfficeViewMode>('floor');
  const [rotationSeconds, setRotationSeconds] = useState(12);
  const [rotationOrder, setRotationOrder] = useState<RotationOrder>('sequence');
  const [paused, setPaused] = useState(false);
  const [focusedFloorId, setFocusedFloorId] = useState('');
  const fullscreen = nativeFullscreen || fallbackFullscreen;

  useEffect(() => {
    const page = pageRef.current;
    if (!page || !fullscreen || controlsOpen || mode === 'all-floors') return;
    let timer: number;
    function wake() {
      page?.removeAttribute('data-immersive');
      window.clearTimeout(timer);
      timer = window.setTimeout(() => page?.setAttribute('data-immersive', ''), 2600);
    }
    wake();
    const events = ['pointermove', 'pointerdown', 'keydown', 'focusin', 'wheel'];
    events.forEach(name => page.addEventListener(name, wake));
    return () => {
      window.clearTimeout(timer);
      page.removeAttribute('data-immersive');
      events.forEach(name => page.removeEventListener(name, wake));
    };
  }, [fullscreen, controlsOpen, mode]);

  useEffect(() => {
    function handleFullscreenChange() {
      setNativeFullscreen(document.fullscreenElement === pageRef.current);
      setControlsOpen(false);
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    if (!fallbackFullscreen) return;
    function closeWithEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('dialog[open]')) return;
      setFallbackFullscreen(false);
      setControlsOpen(false);
    }
    document.addEventListener('keydown', closeWithEscape);
    return () => document.removeEventListener('keydown', closeWithEscape);
  }, [fallbackFullscreen]);

  // Live updates can replace floor objects without changing their order.
  const floorIds = JSON.stringify(floors.map(floor => floor.id));
  const currentIndex = Math.max(0, floors.findIndex(floor => floor.id === focusedFloorId));
  function stepFloor(step: number) {
    if (floors.length) setFocusedFloorId(floors[(currentIndex + step + floors.length) % floors.length].id);
  }
  useEffect(() => {
    const ids: string[] = JSON.parse(floorIds);
    if (!fullscreen || mode !== 'rotate-floors' || paused || ids.length < 2) return;
    const timer = window.setTimeout(() => {
      const step = rotationOrder === 'sequence' ? 1 : 1 + Math.floor(Math.random() * (ids.length - 1));
      setFocusedFloorId(ids[(currentIndex + step) % ids.length]);
    }, rotationSeconds * 1000);
    return () => window.clearTimeout(timer);
  }, [fullscreen, mode, floorIds, currentIndex, paused, rotationOrder, rotationSeconds]);

  async function toggleFullscreen() {
    if (fallbackFullscreen) {
      setFallbackFullscreen(false);
      setControlsOpen(false);
      return;
    }
    const page = pageRef.current;
    if (!page) return;
    if (document.fullscreenElement === page) {
      await document.exitFullscreen();
      return;
    }
    if (activeFloorId) setFocusedFloorId(activeFloorId);
    if (!page.requestFullscreen || document.fullscreenElement) {
      setFallbackFullscreen(true);
      return;
    }
    try {
      await page.requestFullscreen();
    } catch {
      setFallbackFullscreen(true);
    }
  }

  function changeMode(next: OfficeViewMode) {
    if (next === 'rotate-floors' && mode !== next) {
      setPaused(false);
      setFocusedFloorId(activeFloorId ?? floors[0]?.id ?? '');
    }
    setMode(next);
  }

  return {
    pageRef, fullscreen, controlsOpen, setControlsOpen, mode, changeMode, toggleFullscreen,
    paused, setPaused, stepFloor, rotationSeconds, setRotationSeconds, rotationOrder, setRotationOrder, focusedFloorId, setFocusedFloorId,
  };
}
