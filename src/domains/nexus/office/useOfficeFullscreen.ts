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
  const [rotationOrder, setRotationOrder] = useState<RotationOrder>('random');
  const [focusedFloorId, setFocusedFloorId] = useState('');
  const fullscreen = nativeFullscreen || fallbackFullscreen;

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
      if (event.key !== 'Escape') return;
      setFallbackFullscreen(false);
      setControlsOpen(false);
    }
    document.addEventListener('keydown', closeWithEscape);
    return () => document.removeEventListener('keydown', closeWithEscape);
  }, [fallbackFullscreen]);

  useEffect(() => {
    if (!fullscreen || mode !== 'rotate-floors' || floors.length < 2) return;
    const timer = window.setInterval(() => {
      setFocusedFloorId(current => {
        if (rotationOrder === 'sequence') {
          const next = (floors.findIndex(floor => floor.id === current) + 1) % floors.length;
          return floors[next].id;
        }
        const choices = floors.filter(floor => floor.id !== current);
        return choices[Math.floor(Math.random() * choices.length)].id;
      });
    }, rotationSeconds * 1000);
    return () => window.clearInterval(timer);
  }, [fullscreen, mode, floors, rotationOrder, rotationSeconds]);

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
    if (next === 'rotate-floors' && activeFloorId) setFocusedFloorId(activeFloorId);
    setMode(next);
  }

  return {
    pageRef, fullscreen, controlsOpen, setControlsOpen, mode, changeMode, toggleFullscreen,
    rotationSeconds, setRotationSeconds, rotationOrder, setRotationOrder, focusedFloorId, setFocusedFloorId,
  };
}
