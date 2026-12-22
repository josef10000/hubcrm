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
      slow = 0,
      smooth = 0,
      saving = false;
    function measure(now: number) {
      if (!since) since = now;
      frames++;
      if (now - since >= 3000) {
        const fps = (frames * 1000) / (now - since);
        slow = fps < 24 ? slow + 1 : 0;
        smooth = fps >= 48 ? smooth + 1 : 0;
        if (!saving && slow >= 3) {
          saving = true;
          setLow(true);
        } else if (saving && smooth >= 20) {
          // Require a full uninterrupted minute of headroom before raising resolution.
          saving = false;
          smooth = 0;
          setLow(false);
        }
        since = now;
        frames = 0;
      }
      raf = requestAnimationFrame(measure);
    }
    function resume() {
      cancelAnimationFrame(raf);
      since = frames = slow = smooth = 0;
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
