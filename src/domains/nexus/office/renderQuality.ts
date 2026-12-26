import type Phaser from "phaser";
import { createContext, useState } from 'react';

export const presets = {
  economy: { fps: 20, width: 1440, height: 900 },
  balanced: { fps: 30, width: 2560, height: 1600 },
  high: { fps: 60, width: 3840, height: 2160 },
};
export type Quality = keyof typeof presets;
export const RenderQuality = createContext(presets.balanced);
export function quality(value: string | null): Quality {
  return value === 'economy' || value === 'high' ? value : 'balanced';
}

const key = 'hub-office-render-quality';
export function useRenderQuality() {
  const [mode, setMode] = useState<Quality>(() => {
    try {
      const saved=localStorage.getItem(key);
      if(!saved && (navigator.hardwareConcurrency<=4 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)) return 'economy';
      return quality(saved);
    }
    catch { return 'balanced'; }
  });
  function select(value: string) {
    setMode(quality(value));
    try { localStorage.setItem(key, quality(value)); } catch { /* Session only */ }
  }
  return { mode, select, preset: presets[mode] };
}

// Phaser's default onHidden resets the clock but can still render in throttled tabs.
export function pauseHiddenGame(game: Pick<Phaser.Game,'pause'|'resume'>, suspended=()=>false) {
  const change = () => document.hidden || suspended() ? game.pause() : game.resume();
  if (document.hidden) game.pause();
  document.addEventListener('visibilitychange', change);
  return () => document.removeEventListener('visibilitychange', change);
}
