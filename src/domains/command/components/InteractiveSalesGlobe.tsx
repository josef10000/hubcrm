import React, { useRef, useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { saleCamera } from './saleCamera';
import { Globe2, Radar, ChartNoAxesCombined } from 'lucide-react';
import { useUI } from '@/contexts/UIContext';
import { getThemePalette } from '@shared/utils/themePalette';
import { useGlobeSales, type GlobeSaleRegion } from '../hooks/useGlobeSales';
import { SalesGlobeDailySummary } from './SalesGlobeDailySummary';
import {
  createEarthShaderMaterial,
  createInnerAtmosphereMaterial,
  createOuterAtmosphereMaterial
} from '../three/earthShaders';
import {
  buildCountryBordersGeometry,
  calculateSubsolarPoint,
  latLonToVector3
} from '../three/earthGeo';

import { loadEarthTextures, loadEarthDetailTextures } from '../three/loadEarthTextures';
import { CLOUD_RADIUS, CLOUD_DRIFT, createCloudMaterial } from '../three/cloudShaders';
import { createSaleEffects } from '../three/saleEffects';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { brDay } from '@/shared/intelligence';
import { useGlobeChime } from '../hooks/useGlobeChime';

const RegionInsights = React.lazy(() => import('./GlobeInsights').then(m=>({default:m.RegionInsights})));
const OperationToday = React.lazy(() => import('./GlobeInsights').then(m=>({default:m.OperationToday})));
const Replay = React.lazy(() => import('./ExecutiveReplay'));
const EARTH_RADIUS = 1;
const OUTER_ATMOSPHERE_RADIUS = 1.018;
const INNER_ATMOSPHERE_RADIUS = 1.005;
const AUTO_ROTATE_SPEED = 0.045;

const _localSunPos = new THREE.Vector3();

function globeStyle() {
  const value = localStorage.getItem('hubcrm-globe-style');
  return value === 'operation' || value === 'minimal' ? value : 'realistic';
}

export type GlobeQuality = 'auto' | 'economy' | 'high';

export function InteractiveSalesGlobe({ focus = false, quality = 'auto', replay, ambient, reportOrg }: { focus?: boolean; quality?: GlobeQuality; replay?: boolean; ambient?: boolean; reportOrg?: string }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [style, setStyle] = useState<'operation'|'intelligence'|'minimal'|'realistic'>(globeStyle);
  const [webglFailed, setWebglFailed] = useState(false);
  const viewMode: 'satellite' | 'operations' = (style === 'operation' || style === 'intelligence') && !ambient ? 'operations' : 'satellite';
  useEffect(() => {
    const onChange = () => setStyle(globeStyle());
    window.addEventListener('hub-globe-style', onChange);
    window.addEventListener('storage', onChange);
    return () => {
      window.removeEventListener('hub-globe-style', onChange);
      window.removeEventListener('storage', onChange);
    };
  }, []);
  const { themeColor } = useUI();
  const palette = getThemePalette(themeColor);
  const { dayStart, sales, notice, loading: salesLoading, unavailable: salesUnavailable } = useGlobeSales();
  const privateMode = useHubPrivacy();
  const { sound, toggleSound } = useGlobeChime(notice?.id, privateMode);
  const saleEffectRef = useRef<((regions: GlobeSaleRegion[]) => void) | null>(null);
  const flightAllowed = useRef(true);
  useEffect(()=>{flightAllowed.current=!privateMode && !ambient;},[privateMode,ambient]);
  const show = React.useCallback((region: GlobeSaleRegion) => saleEffectRef.current?.([region]), []);
  const densityLayer = useRef<THREE.Group | null>(null);
  useEffect(() => {
    const parent = densityLayer.current;
    if (!parent || loading || ambient || focus || replay || privateMode || salesUnavailable || style !== 'intelligence') return;
    const groups = new Map<string, {lat:number; lon:number; count:number}>();
    for (const {regionLat: lat, regionLon: lon} of sales) {
      if (lat == null || lon == null) continue;
      const key = lat.toFixed(1) + ',' + lon.toFixed(1);
      const group = groups.get(key) ?? {lat,lon,count:0};
      group.count++;
      groups.set(key,group);
    }
    if (!groups.size) return;
    const points = [...groups.values()].sort((a,b)=>b.count-a.count).slice(0,250);
    const geometry = new THREE.SphereGeometry(1,12,8);
    const material = new THREE.MeshBasicMaterial({color:palette.lightHex,transparent:true,opacity:0.86});
    const markers = new THREE.InstancedMesh(geometry,material,points.length);
    const pin = new THREE.Object3D();
    points.forEach(({lat,lon,count},index)=>{
      latLonToVector3(lat,lon,1.013,pin.position);
      pin.scale.setScalar(.006 + .015*Math.sqrt(count/points[0].count));
      pin.updateMatrix();
      markers.setMatrixAt(index,pin.matrix);
    });
    parent.add(markers);
    return () => {
      markers.removeFromParent();
      markers.dispose();
      material.dispose();
      geometry.dispose();
    };
  }, [style, sales, salesUnavailable, loading, ambient, focus, replay, privateMode, quality, palette.lightHex]);
  const modeMaterialRef = useRef<THREE.ShaderMaterial | null>(null);
  const operationsOverlayRef = useRef<THREE.Group | null>(null);
  const viewModeRef = useRef<'satellite' | 'operations'>(viewMode);

  const dailyTotal = useMemo(() => sales.reduce((sum, sale) => sum + sale.amount, 0), [sales]);

  useEffect(() => {
    viewModeRef.current = viewMode;
    const { outerAtmMat, innerAtmMat } = themeMaterialsRef.current;
    for (const material of [modeMaterialRef.current, outerAtmMat, innerAtmMat, themeMaterialsRef.current.cloudMat]) {
      if (material) material.uniforms.uTheme.value = viewMode === 'operations' ? 1 : 0;
    }
    if (operationsOverlayRef.current) operationsOverlayRef.current.visible = viewMode === 'operations';
  }, [viewMode]);

  useEffect(() => {
    if (notice && !replay && !privateMode) saleEffectRef.current?.(notice.regions);
  }, [notice, replay, privateMode]);

  // Refs para atualização reativa de cores 3D ao trocar o tema do sistema
  const themeMaterialsRef = useRef<{
    telemetryMat?: THREE.LineBasicMaterial;
    orbitMat?: THREE.LineBasicMaterial;
    gridMat?: THREE.LineBasicMaterial;
    bordersMat?: THREE.LineBasicMaterial;
    markerMat?: THREE.MeshBasicMaterial;
    markerRingMat?: THREE.MeshBasicMaterial;
    cloudMat?: THREE.ShaderMaterial;
    outerAtmMat?: THREE.ShaderMaterial;
    innerAtmMat?: THREE.ShaderMaterial;
  }>({});

  // Sincroniza materiais 3D instantaneamente quando o usuário muda o tema do sistema
  useEffect(() => {
    const p = getThemePalette(themeColor);
    const mats = themeMaterialsRef.current;
    if (mats.telemetryMat) mats.telemetryMat.color.set(p.lightHex);
    if (mats.orbitMat) mats.orbitMat.color.set(p.primaryHex);
    if (mats.gridMat) mats.gridMat.color.set(p.primaryHex);
    if (mats.bordersMat) mats.bordersMat.color.set(p.lightHex);
    if (mats.markerMat) mats.markerMat.color.set(p.primaryHex);
    if (mats.markerRingMat) mats.markerRingMat.color.set(p.lightHex);
    if (mats.outerAtmMat) mats.outerAtmMat.uniforms.uAccentColor.value.set(p.lightHex);
    if (mats.innerAtmMat) mats.innerAtmMat.uniforms.uAccentColor.value.set(p.primaryHex);
  }, [themeColor]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    setLoading(true);
    setWebglFailed(false);
    const initialPalette = getThemePalette(themeColor);
    const hardwareLimited = window.matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4;
    const economy = quality === 'economy' || (quality === 'auto' && hardwareLimited);
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 430;

    // 1. Scene & Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 0.14, 3.22);

    // 2. Renderer (transparent background to blend seamlessly into active system theme)
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !economy,
        alpha: true,
        powerPreference: economy ? 'low-power' : 'default'
      });
    } catch {
      setWebglFailed(true);
      setLoading(false);
      return;
    }

    renderer.setClearColor(0x000000, 0);
    const limited = economy || (quality === 'auto' && renderer.capabilities.maxTextureSize < 4096);
    const pixelRatio = () => {
      const area = Math.max(1, container.clientWidth * container.clientHeight);
      const cap = quality === 'economy' ? 1 : limited ? 1.35 : 2;
      return Math.min(window.devicePixelRatio, cap, Math.sqrt((limited ? 1_500_000 : 4_000_000) / area));
    };
    renderer.setSize(width, height);
    renderer.setPixelRatio(pixelRatio());
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.dataset.privacyMotion = 'keep';
    container.appendChild(renderer.domElement);

    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 16);

    // 3. OrbitControls (smooth damping, drag & zoom)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, -0.05, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 1.65;
    controls.maxDistance = 4.6;
    controls.rotateSpeed = 0.55;
    controls.zoomSpeed = 0.85;
    controls.update();

    let isInteracting = false;
    let resumeTimer: number | null = null;

    const onControlStart = () => {
      flight.cancel();
      isInteracting = true;
      if (resumeTimer !== null) {
        window.clearTimeout(resumeTimer);
        resumeTimer = null;
      }
    };

    const onControlEnd = () => {
      resumeTimer = window.setTimeout(() => {
        isInteracting = false;
      }, 2500);
    };

    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    // 4. Earth Group (oriented initially toward Brazil / South America)
    const earthGroup = new THREE.Group();
    earthGroup.rotation.y = -0.7;
    scene.add(earthGroup);
    densityLayer.current = earthGroup;
    const flight = saleCamera(camera,controls.target,earthGroup);

    // 5. Subtle Sci-Fi Orbital Rings & Tactical Grid (synced with system theme)
    const futuristicGroup = new THREE.Group();
    futuristicGroup.visible = viewModeRef.current === 'operations';
    operationsOverlayRef.current = futuristicGroup;
    earthGroup.add(futuristicGroup);

    const disposableGeometries: THREE.BufferGeometry[] = [];
    const disposableMaterials: THREE.Material[] = [];
    const disposableTextures: THREE.Texture[] = [];

    const telemetryMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(initialPalette.lightHex),
      transparent: true,
      opacity: 0.16
    });
    disposableMaterials.push(telemetryMat);
    themeMaterialsRef.current.telemetryMat = telemetryMat;

    // Equator ring
    const eqPts: THREE.Vector3[] = [];
    const eqR = EARTH_RADIUS * 1.018;
    for (let deg = 0; deg <= 360; deg += 3) {
      const rad = (deg * Math.PI) / 180;
      eqPts.push(new THREE.Vector3(Math.cos(rad) * eqR, 0, Math.sin(rad) * eqR));
    }
    const eqGeo = new THREE.BufferGeometry().setFromPoints(eqPts);
    disposableGeometries.push(eqGeo);
    futuristicGroup.add(new THREE.Line(eqGeo, telemetryMat));

    // Inclined orbital ring
    const orbitPts: THREE.Vector3[] = [];
    const orbR = EARTH_RADIUS * 1.12;
    for (let deg = 0; deg <= 360; deg += 3) {
      const rad = (deg * Math.PI) / 180;
      orbitPts.push(
        new THREE.Vector3(
          Math.cos(rad) * orbR,
          Math.sin(rad) * orbR * 0.45,
          Math.sin(rad) * orbR * 0.89
        )
      );
    }
    const orbitGeo = new THREE.BufferGeometry().setFromPoints(orbitPts);
    const orbitMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(initialPalette.primaryHex),
      transparent: true,
      opacity: 0.22
    });
    disposableGeometries.push(orbitGeo);
    disposableMaterials.push(orbitMat);
    themeMaterialsRef.current.orbitMat = orbitMat;
    futuristicGroup.add(new THREE.Line(orbitGeo, orbitMat));

    // Faint coordinate grid
    const gridMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(initialPalette.primaryHex),
      transparent: true,
      opacity: 0.055
    });
    disposableMaterials.push(gridMat);
    themeMaterialsRef.current.gridMat = gridMat;

    for (let lat = -60; lat <= 60; lat += 30) {
      if (lat === 0) continue;
      const pts: THREE.Vector3[] = [];
      const phi = (90 - lat) * (Math.PI / 180);
      const r = EARTH_RADIUS * 1.0015;
      for (let lon = -180; lon <= 180; lon += 6) {
        const theta = (lon + 180) * (Math.PI / 180);
        pts.push(
          new THREE.Vector3(
            -r * Math.sin(phi) * Math.cos(theta),
            r * Math.cos(phi),
            r * Math.sin(phi) * Math.sin(theta)
          )
        );
      }
      const gGeo = new THREE.BufferGeometry().setFromPoints(pts);
      disposableGeometries.push(gGeo);
      futuristicGroup.add(new THREE.Line(gGeo, gridMat));
    }

    for (let lon = -180; lon < 180; lon += 45) {
      const pts: THREE.Vector3[] = [];
      const r = EARTH_RADIUS * 1.0015;
      const theta = (lon + 180) * (Math.PI / 180);
      for (let lat = -80; lat <= 80; lat += 6) {
        const phi = (90 - lat) * (Math.PI / 180);
        pts.push(
          new THREE.Vector3(
            -r * Math.sin(phi) * Math.cos(theta),
            r * Math.cos(phi),
            r * Math.sin(phi) * Math.sin(theta)
          )
        );
      }
      const gGeo = new THREE.BufferGeometry().setFromPoints(pts);
      disposableGeometries.push(gGeo);
      futuristicGroup.add(new THREE.Line(gGeo, gridMat));
    }

    // 6. Subtle Country Borders Vector Layer
    buildCountryBordersGeometry(EARTH_RADIUS * 1.0022)
      .then(bordersGeo => {
        if (disposed) {
          bordersGeo.dispose();
          return;
        }
        const currentPalette = getThemePalette(localStorage.getItem('hubcrm-theme') || themeColor);
        const bordersMat = new THREE.LineBasicMaterial({
          color: new THREE.Color(currentPalette.lightHex),
          transparent: true,
          opacity: 0.16,
          depthWrite: false
        });
        disposableGeometries.push(bordersGeo);
        disposableMaterials.push(bordersMat);
        themeMaterialsRef.current.bordersMat = bordersMat;
        futuristicGroup.add(new THREE.LineSegments(bordersGeo, bordersMat));
      })
      .catch(() => {
        // Graceful skip if offline
      });

    // 7. Sleek HQ Marker on Brazil (Brasília / Centro Operacional)
    const hqPos = latLonToVector3(-15.8267, -47.9218, EARTH_RADIUS + 0.007);
    const markerGeo = new THREE.SphereGeometry(0.009, 16, 16);
    const markerMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialPalette.primaryHex),
      transparent: true,
      opacity: 0.95
    });
    const hqMarker = new THREE.Mesh(markerGeo, markerMat);
    hqMarker.position.copy(hqPos);
    futuristicGroup.add(hqMarker);
    themeMaterialsRef.current.markerMat = markerMat;

    const markerRingGeo = new THREE.RingGeometry(0.013, 0.019, 32);
    const markerRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialPalette.lightHex),
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide
    });
    const hqRing = new THREE.Mesh(markerRingGeo, markerRingMat);
    hqRing.position.copy(hqPos);
    hqRing.lookAt(new THREE.Vector3(0, 0, 0));
    futuristicGroup.add(hqRing);
    themeMaterialsRef.current.markerRingMat = markerRingMat;

    disposableGeometries.push(markerGeo, markerRingGeo);
    disposableMaterials.push(markerMat, markerRingMat);

    const saleEffects = createSaleEffects(earthGroup, EARTH_RADIUS);
    saleEffectRef.current = regions => {
      const colors = getThemePalette(localStorage.getItem('hubcrm-theme') || themeColor);
      if (flightAllowed.current && !isInteracting && regions[0] && !motionPreference.matches && document.documentElement.dataset.hubMotion!=='off') flight.focus(regions[0]);
      saleEffects.show(regions, viewModeRef.current, colors.primaryHex, colors.lightHex);
    };

    // 8. Load High-Resolution NASA Earth Textures & Custom Shaders
    let detailRequested = false;
    const supportsDetail = !limited && renderer.capabilities.maxTextureSize >= 4096;
    const replaceTexture = (material: THREE.ShaderMaterial, uniform: string, next: THREE.Texture) => {
      const previous = material.uniforms[uniform].value as THREE.Texture | null;
      next.anisotropy = maxAniso;
      disposableTextures.push(next);
      material.uniforms[uniform].value = next;
      if (previous) {
        const index = disposableTextures.indexOf(previous);
        if (index !== -1) disposableTextures.splice(index, 1);
        previous.dispose();
      }
    };
    let cloudMat: THREE.ShaderMaterial | null = null;
    let earthMat: THREE.ShaderMaterial | null = null;
    let outerAtmMat: THREE.ShaderMaterial | null = null;
    let innerAtmMat: THREE.ShaderMaterial | null = null;

    loadEarthTextures(width, height, renderer.getPixelRatio(), limited).then(([dayMap, nightMap, bumpMap, cloudMap]) => {
      for (const texture of [dayMap, nightMap, bumpMap, cloudMap]) {
        if (!texture) continue;
        if (disposed) texture.dispose();
        else {
          texture.anisotropy = maxAniso;
          disposableTextures.push(texture);
        }
      }
      if (disposed) return;
      const theme = viewModeRef.current === 'operations' ? 1 : 0;
      const currentPalette = getThemePalette(localStorage.getItem('hubcrm-theme') || themeColor);

      const earthGeo = new THREE.SphereGeometry(EARTH_RADIUS, 128, 128);
      earthMat = createEarthShaderMaterial(dayMap, nightMap, bumpMap, true, theme, cloudMap);
      modeMaterialRef.current = earthMat;
      const earthMesh = new THREE.Mesh(earthGeo, earthMat);
      earthGroup.add(earthMesh);
      if (cloudMap) {
        cloudMat = createCloudMaterial(cloudMap, theme);
        themeMaterialsRef.current.cloudMat = cloudMat;
        const cloudGeometry = new THREE.SphereGeometry(CLOUD_RADIUS, 96, 64);
        earthGroup.add(new THREE.Mesh(cloudGeometry, cloudMat));
        disposableGeometries.push(cloudGeometry);
        disposableMaterials.push(cloudMat);
      }

      const outerAtmGeo = new THREE.SphereGeometry(OUTER_ATMOSPHERE_RADIUS, 64, 64);
      outerAtmMat = createOuterAtmosphereMaterial(theme, currentPalette.lightHex);
      earthGroup.add(new THREE.Mesh(outerAtmGeo, outerAtmMat));
      themeMaterialsRef.current.outerAtmMat = outerAtmMat;

      const innerAtmGeo = new THREE.SphereGeometry(INNER_ATMOSPHERE_RADIUS, 64, 64);
      innerAtmMat = createInnerAtmosphereMaterial(theme, currentPalette.primaryHex);
      earthGroup.add(new THREE.Mesh(innerAtmGeo, innerAtmMat));
      themeMaterialsRef.current.innerAtmMat = innerAtmMat;

      disposableGeometries.push(earthGeo, outerAtmGeo, innerAtmGeo);
      disposableMaterials.push(earthMat, outerAtmMat, innerAtmMat);

      renderer.compile(scene, camera);
      setLoading(false);
    });

    // 9. Responsive Resize Handling
    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 430;
      camera.aspect = w / h;
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(22)) / Math.min(1, camera.aspect)));
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(pixelRatio());
    };

    const resizeObserver = new ResizeObserver(handleResize);
    handleResize();
    resizeObserver.observe(container);

    // 10. Animation Loop
    let lastFrame = performance.now();
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let elapsed = 0;
    let lastSolarMinute = -1;
    let frameId = 0;
    let isVisible = true;
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      if (isVisible && frameId === 0) frameId = requestAnimationFrame(animate);
    }, { threshold: 0.01 });
    visibilityObserver.observe(container);
    const handleDocumentVisibility = () => {
      if (!document.hidden && isVisible && frameId === 0) frameId = requestAnimationFrame(animate);
    };
    document.addEventListener('visibilitychange', handleDocumentVisibility);

    const animate = () => {
      frameId = 0;
      if (disposed) return;
      if (!isVisible || document.hidden) return;
      frameId = requestAnimationFrame(animate);

      const now = performance.now();
      if (limited && (!isInteracting || quality === 'economy') && now - lastFrame < 32) return;
      const delta = Math.min((now - lastFrame) / 1000, 0.05);
      lastFrame = now;
      const motion = document.documentElement.dataset.hubMotion;
      const reducedMotion = motionPreference.matches || motion === 'off';
      const visualDelta = reducedMotion ? 0 : delta * (motion === 'soft' ? .45 : 1);
      elapsed += visualDelta;
      if(reducedMotion || !flightAllowed.current) flight.cancel();
      const flying=flight.update(visualDelta);
      controls.update(delta);
      if (supportsDetail && earthMat && !detailRequested && controls.getDistance() < 2.8) {
        detailRequested = true;
        void loadEarthDetailTextures().then(({ day, clouds }) => {
          if (disposed || !earthMat) {
            day?.dispose();
            clouds?.dispose();
            return;
          }
          if (day) replaceTexture(earthMat, 'dayTexture', day);
          if (clouds && cloudMat) {
            // Both materials sample this same mask so shadow and cloud remain aligned.
            cloudMat.uniforms.cloudTexture.value = clouds;
            replaceTexture(earthMat, 'cloudTexture', clouds);
          } else clouds?.dispose();
        });
      }


      if (!isInteracting && !reducedMotion && !flying) {
        earthGroup.rotation.y += AUTO_ROTATE_SPEED * visualDelta;
      }

      // A posição solar muda de forma desprezível por quadro; atualize no máximo uma vez por minuto.
      const solarMinute = Math.floor(Date.now() / 60_000);
      if (solarMinute !== lastSolarMinute) {
        const subsolar = calculateSubsolarPoint(new Date());
        latLonToVector3(subsolar.lat, subsolar.lon, 1.0, _localSunPos).normalize();
        lastSolarMinute = solarMinute;
      }

      if (earthMat) {
        if (!reducedMotion) earthMat.uniforms.uCloudOffset.value = (elapsed * CLOUD_DRIFT) % 1;
        earthMat.uniforms.sunDirectionLocal.value.copy(_localSunPos);
      }
      if (cloudMat) {
        cloudMat.uniforms.sunDirectionLocal.value.copy(_localSunPos);
        if (!reducedMotion) cloudMat.uniforms.uCloudOffset.value = (elapsed * CLOUD_DRIFT) % 1;
      }
      if (outerAtmMat) {
        outerAtmMat.uniforms.sunDirectionLocal.value.copy(_localSunPos);
      }
      if (innerAtmMat) {
        innerAtmMat.uniforms.sunDirectionLocal.value.copy(_localSunPos);
      }

      saleEffects.update(viewModeRef.current, reducedMotion);
      renderer.render(scene, camera);
    };

    frameId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      themeMaterialsRef.current = {};
      modeMaterialRef.current = null;
      operationsOverlayRef.current = null;
      saleEffectRef.current = null;
      densityLayer.current = null;
      cancelAnimationFrame(frameId);
      if (resumeTimer !== null) {
        window.clearTimeout(resumeTimer);
      }
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener('visibilitychange', handleDocumentVisibility);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      controls.dispose();

      disposableGeometries.forEach(g => g.dispose());
      disposableMaterials.forEach(m => m.dispose());
      disposableTextures.forEach(t => t.dispose());
      saleEffects.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [quality]);

  return (
    <>
    <div className="relative w-full flex items-center justify-center select-none overflow-hidden group" data-sales-count={privateMode ? undefined : sales.length} data-globe-mode={viewMode}>
      <div
        className="absolute w-72 h-72 rounded-full blur-[90px] opacity-20 pointer-events-none transition-colors duration-700"
        style={{ backgroundColor: viewMode === 'operations' ? palette.primaryHex : '#315e86' }}
      />

      <div
        ref={mountRef}
        className="w-full h-full flex items-center justify-center cursor-grab active:cursor-grabbing relative z-10"
        aria-label="Terra interativa. Arraste para girar ou use a roda para aproximar."
        role="img"
      />

      {!focus && !webglFailed && <div className="absolute inset-x-1 top-2 mx-auto w-fit max-w-full z-30 flex flex-wrap justify-center hub-panel p-1" role="group" aria-label="Modo do globo">
        <button type="button" aria-pressed={style === 'realistic'} onClick={() => setStyle('realistic')}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${style === 'realistic' ? 'bg-primary-400/20 text-text-main' : 'text-text-muted hover:text-text-main'}`}>
          <Globe2 size={13} aria-hidden="true" /> Satélite
        </button>
        <button type="button" aria-pressed={style === 'operation'} onClick={() => setStyle('operation')}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${style === 'operation' ? 'bg-primary-400/20 text-text-main' : 'text-text-muted hover:text-text-main'}`}>
          <Radar size={13} aria-hidden="true" /> Operação
        </button>
        {!replay && !privateMode && <button type="button" aria-pressed={style==='intelligence'} onClick={()=>setStyle('intelligence')}
          className="flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold text-text-muted aria-pressed:bg-primary-400/20 aria-pressed:text-text-main">
          <ChartNoAxesCombined size={13} aria-hidden="true"/> Inteligência
        </button>}
      </div>}
      {webglFailed && <p className="absolute z-20" role="status">Este dispositivo não conseguiu abrir o globo 3D.</p>}

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
          <div className="w-9 h-9 border-2 border-primary-500/20 border-t-primary-500 rounded-full animate-spin" />
        </div>
      )}

      {ambient && !privateMode && notice && <span key={notice.id} role="status" className="absolute bottom-10 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-4 py-2 text-emerald-200">Venda confirmada</span>}
      {!focus && !replay && !privateMode && style !== 'minimal' && notice && (
        <div key={notice.id} role="status" aria-live="polite"
          className="absolute left-3 top-12 z-30 max-w-[min(19rem,calc(100%-1.5rem))] animate-in fade-in slide-in-from-top-2 duration-300 rounded-xl border border-emerald-300/25 bg-[#061510]/90 px-3 py-2 shadow-xl backdrop-blur-xl motion-reduce:animate-none">
          <p className="text-[11px] font-bold text-emerald-200">
            {notice.count === 1 ? 'Venda confirmada' : `${notice.count} vendas confirmadas`}
          </p>
          <p className="mt-0.5 truncate text-[10px] text-white">
            {notice.productName} · {notice.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} · {notice.channel}
            {notice.regionName ? ` · ${notice.regionName}` : ''}
          </p>
        </div>
      )}

      {(!focus && !replay && style !== 'minimal' && !ambient) && <SalesGlobeDailySummary privateMode={privateMode} sales={sales} loading={salesLoading} unavailable={salesUnavailable} total={dailyTotal} accentRgb={palette.rgb} />}
    </div>
    {!focus && !replay && !privateMode && !ambient && <React.Suspense fallback={<span role="status">Carregando indicadores…</span>}>
      {style==='intelligence' && <RegionInsights sales={sales} show={show} loading={salesLoading} unavailable={salesUnavailable}/>}
      {style==='operation' && reportOrg && <OperationToday sales={sales} show={show} org={reportOrg} day={brDay(dayStart)}/>}
    </React.Suspense>}
    {replay && !privateMode && <React.Suspense fallback={<p role="status">Preparando retrospectiva…</p>}>
      <Replay sales={sales} key={dayStart} day={brDay(dayStart)} org={reportOrg} show={show} sound={sound} toggleSound={toggleSound}
        loading={salesLoading} unavailable={salesUnavailable}/>
    </React.Suspense>}
    </>
  );
}
