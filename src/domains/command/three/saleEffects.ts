import * as THREE from 'three';
import type { GlobeSaleRegion } from '../hooks/useGlobeSales';
import { latLonToVector3 } from './earthGeo';

type GlobeMode = 'satellite' | 'operations';
const lifetimeMs = 2400;
const arcSteps = 64;

function createRoutes(directions: THREE.Vector3[], radius: number, color: string) {
  const origin = latLonToVector3(-15.8267, -47.9218, 1);
  const vertices = new Float32Array(directions.length * arcSteps * 6);
  const point = new THREE.Vector3();
  directions.forEach((end, regionIndex) => {
    const axis = new THREE.Vector3().crossVectors(origin, end);
    const angle = origin.angleTo(end);
    // At an antipode the great circle is ambiguous. Pick a stable meridian.
    if (axis.lengthSq() < 1e-12) axis.crossVectors(origin, new THREE.Vector3(0, 1, 0));
    axis.normalize();
    const height = Math.min(0.085, angle * 0.12);
    const previous = origin.clone().multiplyScalar(radius * 1.009);
    for (let i = 0; i < arcSteps; i++) {
      const t = (i + 1) / arcSteps;
      point.copy(origin).applyAxisAngle(axis, angle * t);
      point.multiplyScalar(radius * (1.009 + height * Math.sin(Math.PI * t)));
      // Draw the first segment of every route before the second segment.
      const offset = (i * directions.length + regionIndex) * 6;
      previous.toArray(vertices, offset);
      point.toArray(vertices, offset + 3);
      previous.copy(point);
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  return new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color, transparent: true, depthWrite: false }));
}

function createRegionPulses(directions: THREE.Vector3[], radius: number, color: string) {
  const geometry = new THREE.PlaneGeometry(radius * 0.085, radius * 0.085);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uPhase: { value: 0 },
      uOpacity: { value: 1 },
    },
    vertexShader: `
      varying vec2 vPulseUv;
      void main() {
        vPulseUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uPhase;
      uniform float uOpacity;
      varying vec2 vPulseUv;
      void main() {
        float distanceToCenter = length(vPulseUv - 0.5) * 2.0;
        float dotAlpha = 1.0 - smoothstep(0.12, 0.24, distanceToCenter);
        float wave = abs(distanceToCenter - mix(0.27, 0.90, uPhase));
        float ringAlpha = (1.0 - smoothstep(0.025, 0.095, wave)) * (1.0 - uPhase * 0.65);
        gl_FragColor = vec4(uColor, max(dotAlpha, ringAlpha) * uOpacity);
        #include <colorspace_fragment>
      }
    `,
  });
  const pulses = new THREE.InstancedMesh(geometry, material, directions.length);
  const transform = new THREE.Object3D();
  const zAxis = new THREE.Vector3(0, 0, 1);
  directions.forEach((direction, index) => {
    transform.position.copy(direction).multiplyScalar(radius * 1.012);
    transform.quaternion.setFromUnitVectors(zAxis, direction);
    transform.updateMatrix();
    pulses.setMatrixAt(index, transform.matrix);
  });
  pulses.instanceMatrix.needsUpdate = true;
  return pulses;
}

export function createSaleEffects(parent: THREE.Group, radius: number) {
  interface Burst {
    createdAt: number;
    directions: THREE.Vector3[];
    routeColor: string;
    pulses: ReturnType<typeof createRegionPulses>;
    routes?: ReturnType<typeof createRoutes>;
  }
  const active = new Set<Burst>();

  function release(burst: Burst) {
    const { pulses, routes } = burst;
    pulses.removeFromParent();
    pulses.dispose();
    pulses.geometry.dispose();
    pulses.material.dispose();
    if (routes) {
      routes.removeFromParent();
      routes.geometry.dispose();
      routes.material.dispose();
    }
    active.delete(burst);
  }

  function updateRoutes(burst: Burst, mode: GlobeMode) {
    if (!burst.routes && mode === 'operations') {
      burst.routes = createRoutes(burst.directions, radius, burst.routeColor);
      burst.routes.geometry.setDrawRange(0, 0);
      parent.add(burst.routes);
    }
    if (burst.routes) burst.routes.visible = mode === 'operations';
  }

  return {
    show(regions: GlobeSaleRegion[], mode: GlobeMode, pulseColor: string, routeColor: string) {
      if (!regions.length) return;
      const directions = regions.map(({ lat, lon }) => latLonToVector3(lat, lon, 1));
      const pulses = createRegionPulses(directions, radius, pulseColor);
      parent.add(pulses);
      const burst = { createdAt: performance.now(), directions, pulses, routeColor };
      active.add(burst);
      updateRoutes(burst, mode);
    },
    update(mode: GlobeMode, reducedMotion: boolean) {
      const now = performance.now();
      for (const burst of active) {
        const progress = (now - burst.createdAt) / lifetimeMs;
        if (progress >= 1) {
          release(burst);
          continue;
        }
        const opacity = reducedMotion ? 1 : Math.min(1, (1 - progress) * 2.5);
        burst.pulses.material.uniforms.uPhase.value = reducedMotion ? 0.5 : progress;
        burst.pulses.material.uniforms.uOpacity.value = opacity;
        updateRoutes(burst, mode);
        if (burst.routes?.visible) {
          const drawnSteps = reducedMotion ? arcSteps : Math.ceil(Math.min(1, progress * 1.8) * arcSteps);
          burst.routes.geometry.setDrawRange(0, drawnSteps * burst.directions.length * 2);
          burst.routes.material.opacity = opacity * 0.78;
        }
      }
    },
    dispose() {
      for (const burst of active) release(burst);
    },
  };
}
