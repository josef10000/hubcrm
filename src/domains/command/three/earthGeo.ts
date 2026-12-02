import * as THREE from 'three';

export function createEarthFallbackTexture(
  color1: string,
  color2: string,
  variant: 'day' | 'night' | 'bump' = 'day'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Não foi possível criar a textura alternativa do globo.');

  const palette = variant === 'night'
    ? { ocean: '#020817', land: '#12243b', coast: '#213856' }
    : variant === 'bump'
      ? { ocean: '#171717', land: '#b0b0b0', coast: '#d3d3d3' }
      : { ocean: color1, land: '#527e7c', coast: color2 };
  const ocean = ctx.createLinearGradient(0, 0, 0, canvas.height);
  ocean.addColorStop(0, variant === 'day' ? '#193c58' : palette.ocean);
  ocean.addColorStop(0.52, palette.ocean);
  ocean.addColorStop(1, variant === 'day' ? '#0d2b45' : palette.ocean);
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Silhuetas determinísticas: mantêm a esfera reconhecível se o CDN de textura cair.
  const continents: number[][][] = [
    [[0.055,0.20],[0.09,0.13],[0.15,0.12],[0.18,0.16],[0.22,0.15],[0.25,0.20],[0.23,0.27],[0.20,0.30],[0.19,0.38],[0.15,0.42],[0.12,0.37],[0.10,0.31],[0.07,0.28]],
    [[0.20,0.39],[0.24,0.40],[0.27,0.45],[0.27,0.53],[0.25,0.62],[0.24,0.71],[0.21,0.82],[0.19,0.76],[0.18,0.65],[0.17,0.55],[0.18,0.46]],
    [[0.28,0.12],[0.31,0.09],[0.34,0.12],[0.34,0.18],[0.31,0.20],[0.28,0.17]],
    [[0.39,0.22],[0.42,0.18],[0.47,0.19],[0.51,0.16],[0.56,0.18],[0.60,0.17],[0.65,0.20],[0.69,0.23],[0.73,0.22],[0.78,0.27],[0.77,0.33],[0.72,0.34],[0.68,0.31],[0.63,0.33],[0.59,0.29],[0.55,0.32],[0.52,0.30],[0.48,0.33],[0.45,0.31],[0.42,0.34],[0.39,0.30]],
    [[0.45,0.34],[0.49,0.35],[0.52,0.41],[0.52,0.49],[0.49,0.58],[0.47,0.67],[0.44,0.65],[0.42,0.57],[0.41,0.48],[0.42,0.40]],
    [[0.52,0.33],[0.56,0.34],[0.59,0.40],[0.59,0.46],[0.56,0.48],[0.54,0.43]],
    [[0.74,0.58],[0.78,0.56],[0.82,0.59],[0.84,0.64],[0.81,0.69],[0.77,0.68],[0.74,0.64]],
    [[0.85,0.38],[0.87,0.35],[0.90,0.38],[0.92,0.43],[0.90,0.47],[0.87,0.44]],
  ];
  ctx.fillStyle = palette.land;
  ctx.strokeStyle = palette.coast;
  ctx.lineWidth = 3;
  for (const polygon of continents) {
    ctx.beginPath();
    polygon.forEach(([x, y], index) => {
      const px = x * canvas.width;
      const py = y * canvas.height;
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (variant === 'night') {
    ctx.fillStyle = '#ffd78a';
    const cityLights = [[.16,.24],[.18,.28],[.20,.25],[.46,.24],[.48,.25],[.50,.24],[.52,.25],[.58,.25],[.62,.24],[.67,.25],[.70,.26],[.76,.28],[.79,.31],[.51,.43],[.49,.46],[.78,.63],[.20,.53]];
    for (const [x,y] of cityLights) {
      ctx.beginPath();
      ctx.arc(x * canvas.width, y * canvas.height, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Calculate exact subsolar point (zenith of the Sun on Earth) for any UTC date
export function calculateSubsolarPoint(now: Date) {
  const startOfYear = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
  const diffDays = (now.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24);

  const declination = -23.44 * Math.cos(((360 / 365.25) * (diffDays + 10) * Math.PI) / 180);

  const B = ((360 / 365) * (diffDays - 81) * Math.PI) / 180;
  const eqOfTimeMin = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);

  const utcHours = now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600;
  const solarTime = utcHours + eqOfTimeMin / 60;

  let lon = (12 - solarTime) * 15;
  while (lon > 180) lon -= 360;
  while (lon < -180) lon += 360;

  return { lat: declination, lon };
}

// Convert latitude and longitude to 3D Cartesian coordinates on the sphere
export function latLonToVector3(
  lat: number,
  lon: number,
  radius: number,
  out?: THREE.Vector3
): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const y = radius * Math.cos(phi);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  if (out) {
    return out.set(x, y, z);
  }
  return new THREE.Vector3(x, y, z);
}

interface TopoJSONTopology {
  type: 'Topology';
  transform?: {
    scale: [number, number];
    translate: [number, number];
  };
  arcs: number[][][];
}

// Pure TypeScript TopoJSON arc decoder -> single merged THREE.LineSegments geometry
export async function buildCountryBordersGeometry(radius: number): Promise<THREE.BufferGeometry> {
  const url = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to load country topology');
  const topo = (await res.json()) as TopoJSONTopology;

  const scale = topo.transform?.scale ?? [1, 1];
  const translate = topo.transform?.translate ?? [0, 0];

  const positions: number[] = [];
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();

  for (const arc of topo.arcs) {
    let px = 0;
    let py = 0;
    let prevLon = 0;
    let prevLat = 0;

    for (let i = 0; i < arc.length; i++) {
      px += arc[i][0];
      py += arc[i][1];
      const lon = px * scale[0] + translate[0];
      const lat = py * scale[1] + translate[1];

      if (i > 0) {
        if (Math.abs(lon - prevLon) < 90 && Math.abs(lat) < 88 && Math.abs(prevLat) < 88) {
          latLonToVector3(prevLat, prevLon, radius, vA);
          latLonToVector3(lat, lon, radius, vB);
          positions.push(vA.x, vA.y, vA.z, vB.x, vB.y, vB.z);
        }
      }

      prevLon = lon;
      prevLat = lat;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeBoundingSphere();
  return geometry;
}
