import { describe, expect, it } from 'vitest';
import type { Appearance, CharacterFrameRequest, Expression, Facing } from '../api';
import { HAIR } from './hair';
import { renderCharacter } from './render';

const appearance: Appearance = {
  hair: '#2e1922',
  skin: '#dba67a',
  top: '#2e5784',
  topAccent: '#f79813',
  eyes: '#57321e',
  bottom: '#374560',
  shoes: '#282334',
  topStyle: 'jacket',
  hairStyle: 'wavy',
  accessory: 'none',
  accessoryColor: '#d4b157',
  lanyard: null,
  look: 'm',
};
function draw(req: Partial<CharacterFrameRequest>) {
  return renderCharacter({ appearance, dir: 'down', pose: 'stand', frame: 0, ...req });
}
function pixels(req: Partial<CharacterFrameRequest>) {
  return draw(req).buf.data.join(',');
}

describe('Office character art', () => {
  it('renders distinct directions and walk frames with the same footprint', () => {
    const directions: Facing[] = [
      'down',
      'up',
      'left',
      'right',
      'up-left',
      'up-right',
      'down-left',
      'down-right',
    ];
    expect(new Set(directions.map((dir) => pixels({ dir, pose: 'walk' }))).size).toBe(8);
    for (const dir of directions) {
      const frames = Array.from({ length: 8 }, (_, frame) => pixels({ dir, pose: 'walk', frame }));
      expect(new Set(frames).size, dir).toBe(8);
    }
    const sprite = draw({});
    expect([sprite.ax, sprite.ay, sprite.buf.w, sprite.buf.h]).toEqual([16, 44, 32, 48]);
  });

  it('keeps twelve facial expressions distinct', () => {
    const expressions: Expression[] = [
      'neutral',
      'happy',
      'sleepy',
      'focused',
      'surprised',
      'curious',
      'worried',
      'angry',
      'laughing',
      'proud',
      'sad',
      'blink',
    ];
    expect(new Set(expressions.map((expression) => pixels({ expression }))).size).toBe(12);
  });

  it('provides visible combinations of clothing and hair', () => {
    const cuts = Object.keys(HAIR) as Appearance['hairStyle'][];
    const tops: Appearance['topStyle'][] = [
      'tshirt',
      'hoodie',
      'shirt_tie',
      'sweater',
      'jacket',
      'blouse',
      'polo',
    ];
    const hairstyles = cuts.flatMap((hairStyle) =>
      (['classic', 'streak', 'fade'] as const).map((hairVariant) =>
        pixels({ appearance: { ...appearance, hairStyle, hairVariant } }),
      ),
    );
    const outfits = tops.flatMap((topStyle) =>
      (['plain', 'stripe', 'dots', 'check', 'sports'] as const).map((pattern) =>
        pixels({ appearance: { ...appearance, topStyle, pattern } }),
      ),
    );
    expect(new Set(hairstyles).size).toBeGreaterThanOrEqual(25);
    expect(new Set(outfits).size).toBeGreaterThanOrEqual(30);
  });

  it('keeps costume and body sizes in frame', () => {
    for (const height of ['short', 'regular', 'tall'] as const) {
      for (const costume of ['witch', 'santa', 'pumpkin', 'vampire'] as const) {
        const { buf } = draw({ costume, appearance: { ...appearance, height, build: 'broad' } });
        expect(buf.countOpaque()).toBeGreaterThan(180);
        for (let x = 0; x < buf.w; x++) expect(buf.alpha(x, 0)).toBeLessThan(255);
      }
    }
  });
});

it('keeps portable props anchored across all directions and walk frames',()=>{
  for(const dir of ['left','right','up','down'] as const){
    for(const held of ['tray','shopping','dumbbell','book'] as const){
      for(const frame of [0,2,4,6]){
        const req={dir,pose:'walk' as const,frame};
        expect(pixels({...req,held}),[dir,held,frame].join('-')).not.toBe(pixels(req));
      }
    }
  }
});
it('alternates the hands at the drum kit and raises the ball before release',()=>{
  for(const held of ['sticks','bowling'] as const){
    const req={dir:'up' as const,pose:'use' as const,held};
    expect(pixels({...req,frame:0})).not.toBe(pixels({...req,frame:1}));
  }
});
