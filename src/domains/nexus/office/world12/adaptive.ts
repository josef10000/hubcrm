import { useEffect, useState } from 'react';
import { presets, type Quality } from '../renderQuality';

// A slow frame during a scene change should not lower the quality of the whole tour.
export function useAdaptive(mode: Quality, still: boolean) {
  const [low, setLow] = useState(false);
  useEffect(() => {
    setLow(false);
    if (mode !== 'balanced' || still) return;
    let raf = 0,
      since = 0,
      frames = 0,
      slow = 0;
    function measure(now: number) {
      if (!since) since = now;
      frames++;
      if (now - since >= 3000) {
        const fps = (frames * 1000) / (now - since);
        slow = fps < 24 ? slow + 1 : 0;
        if (slow >= 3) {
          setLow(true);
          return;
        }
        since = now;
        frames = 0;
      }
      raf = requestAnimationFrame(measure);
    }
    function resume() {
      cancelAnimationFrame(raf);
      since = frames = slow = 0;
      if (!document.hidden) raf = requestAnimationFrame(measure);
    }
    resume();
    document.addEventListener('visibilitychange', resume);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [mode, still]);
  return low && mode === 'balanced' ? presets.economy : presets[mode];
}
