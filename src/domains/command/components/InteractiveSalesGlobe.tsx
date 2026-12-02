import React, { useRef, useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Globe2, Radar } from 'lucide-react';
import { useUI } from '@/contexts/UIContext';
import { getThemePalette } from '@shared/utils/themePalette';
import { useGlobeSales, type GlobeSaleNotice } from '../hooks/useGlobeSales';
import {
  createEarthShaderMaterial,
  createInnerAtmosphereMaterial,
  createOuterAtmosphereMaterial
} from '../three/earthShaders';
import {
  buildCountryBordersGeometry,
  calculateSubsolarPoint,
  createEarthFallbackTexture,
  latLonToVector3
} from '../three/earthGeo';

const TEXTURE_URLS = {
  day: 'https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-blue-marble.jpg',
  night: 'https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-night.jpg',
  bump: 'https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-topology.png'
};

const EARTH_RADIUS = 1;
const OUTER_ATMOSPHERE_RADIUS = 1.034;
const INNER_ATMOSPHERE_RADIUS = 1.005;
const AUTO_ROTATE_SPEED = 0.045;

const _localSunPos = new THREE.Vector3();

export function InteractiveSalesGlobe() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'satellite' | 'operations'>('satellite');
  const { themeColor } = useUI();
  const palette = getThemePalette(themeColor);
  const { sales, notice, loading: salesLoading, unavailable: salesUnavailable } = useGlobeSales();
  const salePulseRef = useRef(0);
  const saleEffectRef = useRef<((sale: GlobeSaleNotice) => void) | null>(null);
  const modeMaterialRef = useRef<THREE.ShaderMaterial | null>(null);
  const operationsOverlayRef = useRef<THREE.Group | null>(null);
  const viewModeRef = useRef(viewMode);

  const dailyTotal = useMemo(() => sales.reduce((sum, sale) => sum + sale.amount, 0), [sales]);
  const lastSale = sales[0];

  useEffect(() => {
    viewModeRef.current = viewMode;
    if (modeMaterialRef.current) modeMaterialRef.current.uniforms.uTheme.value = viewMode === 'operations' ? 1 : 0;
    if (operationsOverlayRef.current) operationsOverlayRef.current.visible = viewMode === 'operations';
  }, [viewMode]);

  useEffect(() => {
    if (!notice) return;
    salePulseRef.current = 1;
    saleEffectRef.current?.(notice);
  }, [notice]);

  // Refs para atualização reativa de cores 3D ao trocar o tema do sistema
  const themeMaterialsRef = useRef<{
    telemetryMat?: THREE.LineBasicMaterial;
    orbitMat?: THREE.LineBasicMaterial;
    gridMat?: THREE.LineBasicMaterial;
    bordersMat?: THREE.LineBasicMaterial;
    markerMat?: THREE.MeshBasicMaterial;
    markerRingMat?: THREE.MeshBasicMaterial;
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
    const initialPalette = getThemePalette(themeColor);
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
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
    } catch {
      setLoading(false);
      return;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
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

    const activeSaleEffects: Array<{
      startedAt: number;
      line: THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial>;
      marker: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
      geometry: THREE.BufferGeometry;
      material: THREE.LineBasicMaterial;
      markerGeometry: THREE.SphereGeometry;
      markerMaterial: THREE.MeshBasicMaterial;
    }> = [];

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
        earthGroup.add(new THREE.LineSegments(bordersGeo, bordersMat));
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
    earthGroup.add(hqMarker);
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
    earthGroup.add(hqRing);
    themeMaterialsRef.current.markerRingMat = markerRingMat;

    disposableGeometries.push(markerGeo, markerRingGeo);
    disposableMaterials.push(markerMat, markerRingMat);

    saleEffectRef.current = sale => {
      salePulseRef.current = 1;
      if (typeof sale.regionLat !== 'number' || typeof sale.regionLon !== 'number') return;
      const regionStart = latLonToVector3(-15.8267, -47.9218, EARTH_RADIUS + 0.009);
      const regionEnd = latLonToVector3(sale.regionLat, sale.regionLon, EARTH_RADIUS + 0.012);
      const control = regionStart.clone().add(regionEnd).normalize().multiplyScalar(EARTH_RADIUS + 0.19);
      const curve = new THREE.QuadraticBezierCurve3(regionStart, control, regionEnd);
      const geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(72));
      geometry.setDrawRange(0, 1);
      const paletteNow = getThemePalette(localStorage.getItem('hubcrm-theme') || themeColor);
      const material = new THREE.LineBasicMaterial({
        color: new THREE.Color(paletteNow.lightHex), transparent: true, opacity: 0.9, depthWrite: false
      });
      const line = new THREE.Line(geometry, material);
      earthGroup.add(line);

      const markerGeometry = new THREE.SphereGeometry(0.016, 18, 18);
      const markerMaterial = new THREE.MeshBasicMaterial({
        color: new THREE.Color(paletteNow.primaryHex), transparent: true, opacity: 1
      });
      const marker = new THREE.Mesh(markerGeometry, markerMaterial);
      marker.position.copy(regionEnd);
      earthGroup.add(marker);
      activeSaleEffects.push({
        startedAt: performance.now(), line, marker, geometry, material, markerGeometry, markerMaterial
      });
    };

    // 8. Load High-Resolution NASA Earth Textures & Custom Shaders
    let earthMat: THREE.ShaderMaterial | null = null;
    let outerAtmMat: THREE.ShaderMaterial | null = null;
    let innerAtmMat: THREE.ShaderMaterial | null = null;

    const textureLoader = new THREE.TextureLoader();
    Promise.all([
      textureLoader
        .loadAsync(TEXTURE_URLS.day)
        .catch(() => createEarthFallbackTexture('#1b4965', '#62b6cb', 'day')),
      textureLoader
        .loadAsync(TEXTURE_URLS.night)
        .catch(() => createEarthFallbackTexture('#03071e', '#370617', 'night')),
      textureLoader
        .loadAsync(TEXTURE_URLS.bump)
        .catch(() => createEarthFallbackTexture('#101010', '#909090', 'bump'))
    ]).then(([dayMap, nightMap, bumpMap]) => {
      if (disposed) {
        dayMap.dispose();
        nightMap.dispose();
        bumpMap.dispose();
        return;
      }

      dayMap.colorSpace = THREE.SRGBColorSpace;
      nightMap.colorSpace = THREE.SRGBColorSpace;
      bumpMap.colorSpace = THREE.NoColorSpace;
      [dayMap, nightMap, bumpMap].forEach(tex => {
        tex.anisotropy = maxAniso;
        disposableTextures.push(tex);
      });

      const currentPalette = getThemePalette(localStorage.getItem('hubcrm-theme') || themeColor);

      const earthGeo = new THREE.SphereGeometry(EARTH_RADIUS, 128, 128);
      earthMat = createEarthShaderMaterial(dayMap, nightMap, bumpMap, true, viewModeRef.current === 'operations' ? 1 : 0);
      modeMaterialRef.current = earthMat;
      const earthMesh = new THREE.Mesh(earthGeo, earthMat);
      earthGroup.add(earthMesh);

      const outerAtmGeo = new THREE.SphereGeometry(OUTER_ATMOSPHERE_RADIUS, 64, 64);
      outerAtmMat = createOuterAtmosphereMaterial(0, currentPalette.lightHex);
      earthGroup.add(new THREE.Mesh(outerAtmGeo, outerAtmMat));
      themeMaterialsRef.current.outerAtmMat = outerAtmMat;

      const innerAtmGeo = new THREE.SphereGeometry(INNER_ATMOSPHERE_RADIUS, 64, 64);
      innerAtmMat = createInnerAtmosphereMaterial(0, currentPalette.primaryHex);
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
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // 10. Animation Loop
    const clock = new THREE.Clock();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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

      const delta = Math.min(clock.getDelta(), 0.05);
      elapsed += delta;
      controls.update(delta);

      if (!isInteracting && !reducedMotion) {
        earthGroup.rotation.y += AUTO_ROTATE_SPEED * delta;
      }

      // Mantém o movimento ambiente discreto; a venda dispara um pulso claro no marcador central.
      salePulseRef.current = Math.max(0, salePulseRef.current - delta * 0.72);
      const ambientPulse = reducedMotion ? 0 : Math.sin(elapsed * 2.1) * 0.035;
      const pulse = 1 + ambientPulse + salePulseRef.current * 0.55;
      hqMarker.scale.setScalar(pulse);

      // A posição solar muda de forma desprezível por quadro; atualize no máximo uma vez por minuto.
      const solarMinute = Math.floor(Date.now() / 60_000);
      if (solarMinute !== lastSolarMinute) {
        const subsolar = calculateSubsolarPoint(new Date());
        latLonToVector3(subsolar.lat, subsolar.lon, 1.0, _localSunPos).normalize();
        lastSolarMinute = solarMinute;
      }

      if (earthMat) {
        earthMat.uniforms.sunDirectionLocal.value.copy(_localSunPos);
      }
      if (outerAtmMat) {
        outerAtmMat.uniforms.sunDirectionLocal.value.copy(_localSunPos);
      }
      if (innerAtmMat) {
        innerAtmMat.uniforms.sunDirectionLocal.value.copy(_localSunPos);
      }

      for (let index = activeSaleEffects.length - 1; index >= 0; index -= 1) {
        const effect = activeSaleEffects[index];
        const age = performance.now() - effect.startedAt;
        const progress = reducedMotion ? 1 : Math.min(age / 2_200, 1);
        effect.geometry.setDrawRange(0, Math.max(2, Math.ceil(73 * progress)));
        effect.material.opacity = reducedMotion ? 0.9 : Math.max(0, 0.9 * (1 - progress));
        effect.marker.scale.setScalar(reducedMotion ? 1 : 0.72 + Math.sin(progress * Math.PI) * 0.72);
        effect.markerMaterial.opacity = reducedMotion ? 1 : Math.max(0, 1 - progress);
        if (age >= 2_200) {
          earthGroup.remove(effect.line, effect.marker);
          effect.geometry.dispose();
          effect.material.dispose();
          effect.markerGeometry.dispose();
          effect.markerMaterial.dispose();
          activeSaleEffects.splice(index, 1);
        }
      }

      renderer.render(scene, camera);
    };

    frameId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      themeMaterialsRef.current = {};
      modeMaterialRef.current = null;
      operationsOverlayRef.current = null;
      saleEffectRef.current = null;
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
      activeSaleEffects.forEach(effect => {
        earthGroup.remove(effect.line, effect.marker);
        effect.geometry.dispose();
        effect.material.dispose();
        effect.markerGeometry.dispose();
        effect.markerMaterial.dispose();
      });

      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-[405px] xl:h-[455px] flex items-center justify-center select-none overflow-hidden group" data-sales-count={sales.length} data-globe-mode={viewMode}>
      {/* Halo ambiente suave na cor do tema ativo */}
      <div
        className="absolute w-72 h-72 rounded-full blur-[90px] opacity-20 pointer-events-none transition-colors duration-700"
        style={{ backgroundColor: palette.primaryHex }}
      />

      {/* Container WebGL Three.js */}
      <div
        ref={mountRef}
        className="w-full h-full flex items-center justify-center cursor-grab active:cursor-grabbing relative z-10"
      />

      <div className="absolute right-3 top-3 z-30 flex rounded-xl border border-white/10 bg-black/55 p-1 shadow-lg backdrop-blur-xl" role="group" aria-label="Modo do globo">
        <button type="button" aria-pressed={viewMode === 'satellite'} onClick={() => setViewMode('satellite')}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[10px] font-semibold transition-colors ${viewMode === 'satellite' ? 'bg-white/15 text-white' : 'text-gray-400 hover:text-white'}`}>
          <Globe2 size={13} aria-hidden="true" /> Satélite
        </button>
        <button type="button" aria-pressed={viewMode === 'operations'} onClick={() => setViewMode('operations')}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[10px] font-semibold transition-colors ${viewMode === 'operations' ? 'bg-white/15 text-white' : 'text-gray-400 hover:text-white'}`}>
          <Radar size={13} aria-hidden="true" /> Operação
        </button>
      </div>

      {/* Spinner suave enquanto carrega as texturas em alta resolução */}
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
          <div className="w-9 h-9 border-2 border-primary-500/20 border-t-primary-500 rounded-full animate-spin" />
        </div>
      )}

      {/* Dica de Interatividade Flutuante */}
      <div className="absolute top-2 left-1/2 -translate-x-1/2 pointer-events-none opacity-65 group-hover:opacity-100 transition-opacity bg-black/40 backdrop-blur-md px-3 py-1 rounded-full border border-white/10 text-[10px] text-primary-300 whitespace-nowrap z-20">
        🖱️ Arraste para girar • Scroll para zoom
      </div>

      {notice && (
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

      {/* Resumo do dia usa pedidos pagos, sem somar contratos/plano ativo como venda. */}
      <div
        className="absolute bottom-2.5 left-1/2 z-20 flex max-w-[calc(100%-1rem)] -translate-x-1/2 items-center gap-3 rounded-2xl border border-white/10 bg-black/55 px-3.5 py-2 shadow-[0_12px_32px_rgba(0,0,0,0.55)] backdrop-blur-xl"
        style={{
          borderColor: `rgba(${palette.rgb}, 0.32)`
        }}
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[.06] text-base" aria-hidden="true">🇧🇷</div>
        <div className="min-w-0 text-left">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-[11px] font-semibold text-gray-300">Brasil · Centro operacional</span>
            <span className="text-sm font-black tracking-wide text-white">
              {salesLoading ? '…' : salesUnavailable ? '—' : `${sales.length.toLocaleString('pt-BR')} ${sales.length === 1 ? 'venda' : 'vendas'} hoje`}
            </span>
            <span className="text-[11px] font-bold text-emerald-300" title="Soma bruta dos pedidos pagos hoje">
              {salesLoading ? 'Sincronizando…' : salesUnavailable ? 'Acesso restrito' : dailyTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </span>
          </div>
          <p className="max-w-[min(21rem,calc(100vw-6rem))] truncate text-[10px] text-gray-400">
            {salesUnavailable ? 'Métricas restritas para esta conta' : salesLoading ? 'Carregando pedidos pagos…' : lastSale
              ? `Última: ${lastSale.productName} · ${lastSale.channel} · ${new Date(lastSale.paidAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
              : 'Nenhuma venda confirmada hoje'}
          </p>
        </div>
      </div>
    </div>
  );
}
