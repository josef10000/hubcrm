import * as THREE from 'three';
import { createEarthFallbackTexture } from './earthGeo';

// Vite emits content-hashed URLs. Only the selected resolution is requested.
const maps = import.meta.glob<string>('./assets/*.webp', { eager: true, import: 'default', query: '?url' });

export async function loadEarthTextures(width: number, height: number, pixelRatio: number, economy = false) {
  const resolution = !economy && (width >= 600 || Math.min(width, height) * pixelRatio >= 750) ? 2048 : 1024;
  const loader = new THREE.TextureLoader();
  const load = (layer: string) => loader.loadAsync(maps[`./assets/${layer}-${resolution}.webp`]);
  const [day, night, relief, clouds] = await Promise.all([
    load('day').catch(() => createEarthFallbackTexture('#1b4965', '#62b6cb', 'day')),
    load('night').catch(() => createEarthFallbackTexture('#03071e', '#370617', 'night')),
    load('relief').catch(() => createEarthFallbackTexture('#101010', '#909090', 'bump')),
    load('clouds').catch(() => undefined),
  ]);
  day.colorSpace = night.colorSpace = THREE.SRGBColorSpace;
  relief.colorSpace = THREE.NoColorSpace;
  for (const texture of [day, night, relief, clouds]) {
    if (texture) texture.wrapS = THREE.RepeatWrapping;
  }
  return [day, night, relief, clouds] as const;
}

// Detail assets stay outside the initial network requests and only load on close inspection.
export async function loadEarthDetailTextures() {
  const loader = new THREE.TextureLoader();
  const [day, clouds] = await Promise.all([
    loader.loadAsync(maps['./assets/day-4096.webp']).catch(() => null),
    loader.loadAsync(maps['./assets/clouds-4096.webp']).catch(() => null),
  ]);
  if (day) day.colorSpace = THREE.SRGBColorSpace;
  for (const texture of [day, clouds]) {
    if (texture) texture.wrapS = THREE.RepeatWrapping;
  }
  return { day, clouds };
}
