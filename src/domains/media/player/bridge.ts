import { useEffect } from 'react';

export function useScene(enabled: boolean, kind: string) {
  useEffect(() => {
    if (!enabled || !('BroadcastChannel' in window)) return;
    let bus: BroadcastChannel;
    try {
      bus = new BroadcastChannel('hub-media-scene-16');
    } catch {
      return;
    }
    const send = () => bus.postMessage({ kind: kind === 'video' ? 'video' : 'audio' });
    send();
    const handle = setInterval(send, 10000);
    return () => {
      clearInterval(handle);
      bus.postMessage({ kind: 'off' });
      bus.close();
    };
  }, [enabled, kind]);
}
type Session = {
  title: string;
  artist: string;
  album: string;
  play: () => void;
  pause: () => void;
  next?: () => void;
  previous?: () => void;
  seek: (time: number) => void;
  getElement: () => HTMLMediaElement | null;
};
export function useSession(s: Session) {
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const controller = navigator.mediaSession;
    const actions: [MediaSessionAction, MediaSessionActionHandler | null][] = [
      ['play', s.play],
      ['pause', s.pause],
      ['nexttrack', s.next ?? null],
      ['previoustrack', s.previous ?? null],
      ['seekto', (a) => s.seek(a.seekTime ?? 0)],
      ['seekbackward', (a) => s.seek((s.getElement()?.currentTime || 0) - (a.seekOffset ?? 10))],
      ['seekforward', (a) => s.seek((s.getElement()?.currentTime || 0) + (a.seekOffset ?? 10))],
    ];
    try {
      controller.metadata = new MediaMetadata({ title: s.title, artist: s.artist, album: s.album });
    } catch {
      /* no OS metadata */
    }
    for (const [key, fn] of actions)
      try {
        controller.setActionHandler(key, fn);
      } catch {
        /* unsupported action */
      }
    return () => {
      for (const [key] of actions)
        try {
          controller.setActionHandler(key, null);
        } catch {
          /* unsupported action */
        }
      controller.metadata = null;
      controller.playbackState = 'none';
    };
  }, [s]);
}
