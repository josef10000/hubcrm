import { useEffect } from 'react';
import type Phaser from 'phaser';

type Cue = 'off' | 'audio' | 'video';

// No credentials, DOM metadata, file names, playback URLs, or storage.
export function cueReceiver() {
  let mode: Cue = 'off';
  let until = 0;
  return {
    accept(packet: unknown, now: number) {
      if (
        !packet ||
        typeof packet !== 'object' ||
        Object.keys(packet).length !== 1 ||
        Object.keys(packet)[0] !== 'kind' ||
        !('kind' in packet)
      )
        return;
      if (packet.kind !== 'off' && packet.kind !== 'audio' && packet.kind !== 'video') return;
      mode = packet.kind;
      until = now + 25000;
    },
    read(now: number): Cue {
      return now < until ? mode : 'off';
    },
  };
}
const signal = cueReceiver();
export const currentCue = () => signal.read(Date.now());

export function useMediaScene() {
  useEffect(() => {
    let bus: BroadcastChannel;
    try {
      bus = new BroadcastChannel('hub-media-scene-16');
    } catch {
      return;
    }
    bus.onmessage = ({ data }) => signal.accept(data, Date.now());
    return () => {
      bus.close();
      signal.accept({ kind: 'off' }, Date.now());
    };
  }, []);
}
export function matchesCue(cue: Cue, venue?: string) {
  if (cue === 'video') return venue === 'cinema' || venue === 'openCinema';
  return (
    cue === 'audio' &&
    (venue === 'music' || venue === 'cafe' || venue === 'auditorium' || venue === 'foodcourt')
  );
}

export function venueCue(g: Phaser.GameObjects.Graphics, venue: string | undefined, cue: Cue, ms: number) {
  if (!matchesCue(cue, venue)) return;
  const video = cue === 'video';
  // An illuminated ticket plaque below the screen or a 16-band radio on the wall.
  const y = venue === 'cinema' ? 227 : 49;
  g.fillStyle(0x11172c, 0.92).fillRoundedRect(459, y - 12, 82, 24, 4);
  if (video) {
    g.fillStyle(0xffce68).fillTriangle(494, y - 7, 494, y + 7, 506, y);
    for (let j = 0; j < 5; j++) {
      const lit = (j + Math.floor(ms / 340)) % 5 === 0;
      for (const x of [465 + j * 5, 512 + j * 5])
        g.fillStyle(lit ? 0xffefa5 : 0xba704f).fillRect(x, y - 3, 3, 6);
    }
  } else {
    for (let j = 0; j < 16; j++) {
      const h = 3 + Math.round(13 * Math.abs(Math.sin(ms * 0.004 + j * 0.45) * Math.cos(ms * 0.003 + j)));
      g.fillStyle(j % 3 ? 0x68e4cd : 0xffaa66).fillRect(461 + j * 5, y + 8 - h, 3, h);
    }
  }
}
export function cityCue(c: CanvasRenderingContext2D, kind: string, cue: Cue, t: number) {
  if (!matchesCue(cue, kind)) return;
  c.save();
  c.translate(-23, 11);
  c.transform(1, 0.51, 0, 1, 0, 0);
  c.fillStyle = '#141d33';
  c.fillRect(-12, -11, 24, 12);
  if (cue === 'video') {
    c.fillStyle = '#ffb250';
    c.fillRect(-9, -9, 18, 8);
    c.fillStyle = '#351633';
    c.beginPath();
    c.moveTo(-2, -8);
    c.lineTo(4, -5);
    c.lineTo(-2, -2);
    c.fill();
  } else {
    for (let i = 0; i < 7; i++) {
      c.fillStyle = i % 2 ? '#56ead2' : '#ffd175';
      c.fillRect(-10 + i * 3, -1, 2, -Math.round(2 + 6 * Math.abs(Math.sin(i + t * 5))));
    }
  }
  c.restore();
}
