import * as THREE from 'three';
import { CLOUD_RADIUS, cloudSampling } from './cloudShaders';

export function createEarthShaderMaterial(
  dayMap: THREE.Texture,
  nightMap: THREE.Texture,
  bumpMap: THREE.Texture,
  initialCityLights = true,
  initialTheme = 0,
  cloudMap?: THREE.Texture
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      dayTexture: { value: dayMap },
      nightTexture: { value: nightMap },
      bumpTexture: { value: bumpMap },
      cloudTexture: { value: cloudMap ?? null },
      uCloudOffset: { value: 0 },
      uHasClouds: { value: Boolean(cloudMap) },
      sunDirectionLocal: { value: new THREE.Vector3(1, 0, 0) },
      uCityLights: { value: initialCityLights ? 1 : 0 },
      uTheme: { value: initialTheme }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalLocal;
      varying vec3 vViewDirLocal;

      void main() {
        vUv = uv;
        vNormalLocal = normal;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vViewDirLocal = transpose(mat3(modelMatrix)) * (cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform sampler2D dayTexture;
      uniform sampler2D nightTexture;
      uniform sampler2D bumpTexture;
      uniform sampler2D cloudTexture;
      uniform float uCloudOffset;
      uniform bool uHasClouds;
      uniform vec3 sunDirectionLocal;
      uniform float uCityLights;
      uniform float uTheme;

      varying vec2 vUv;
      varying vec3 vNormalLocal;
      varying vec3 vViewDirLocal;

      ${cloudSampling}
      void main() {
        vec3 albedo = texture2D(dayTexture, vUv).rgb;
        vec3 night = texture2D(nightTexture, vUv).rgb;
        vec2 texel = 1.0 / vec2(textureSize(bumpTexture, 0));
        float elevation = texture2D(bumpTexture, vUv).r;
        vec2 slope = vec2(
          texture2D(bumpTexture, vUv + vec2(texel.x, 0.0)).r -
          texture2D(bumpTexture, vUv - vec2(texel.x, 0.0)).r,
          texture2D(bumpTexture, vUv + vec2(0.0, texel.y)).r -
          texture2D(bumpTexture, vUv - vec2(0.0, texel.y)).r
        );

        vec3 N = normalize(vNormalLocal);
        vec3 V = normalize(vViewDirLocal);
        vec3 L = normalize(sunDirectionLocal);
        vec3 axis = abs(N.y) < 0.9999 ? vec3(0, 1, 0) : vec3(1, 0, 0);
        vec3 east = normalize(cross(axis, N));
        vec3 north = cross(N, east);

        float land = max(smoothstep(0.001, 0.025, elevation),
          1.0 - smoothstep(0.0, 0.23, (albedo.b - albedo.g) / max(0.008, albedo.b)));
        vec3 surfaceNormal = normalize(N - (east * slope.x + north * slope.y) * land * 0.7);
        float sunHeight = dot(N, L);
        float day = smoothstep(-0.10, 0.15, sunHeight);
        float sunlight = max(dot(surfaceNormal, L), 0.0);
        float limb = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0);

        vec3 cityLights = night * smoothstep(0.012, 0.09, night.r) * vec3(1.55, 1.14, 0.82) * uCityLights;

        vec3 color;
        if (uTheme < 0.5) {
          vec3 halfDir = (V + L) / max(length(V + L), 0.0001);
          float mu = clamp(dot(N, V), 0.0, 1.0);
          float spec = clamp(dot(N, halfDir), 0.0, 1.0);
          float fresnel = 0.022 + 0.978 * pow(1.0 - clamp(dot(V, halfDir), 0.0, 1.0), 5.0);
          float glint = (0.68 * pow(spec, 175.0) + 0.32 * pow(spec, 38.0))
            * fresnel * 4.0 * smoothstep(0.0, 0.24, sunHeight);
          // Blue Marble includes bathymetry. Suppress deep seafloor contrast from orbit.
          vec3 ocean = vec3(0.005, 0.022, 0.061) + min(albedo, vec3(0.10, 0.28, 0.32))
            * vec3(0.26, 0.40, 0.16);
          vec3 terrain = mix(albedo, vec3(dot(albedo, vec3(0.213, 0.715, 0.072))), 0.07);
          vec3 surface = mix(ocean, terrain * vec3(1.05, 1.16, 1.0), land);
          float sunset = exp(-42.0 * sunHeight * sunHeight);
          vec3 sunlightColor = mix(vec3(1.0, 0.98, 0.95), vec3(1.0, 0.58, 0.31), sunset);
          vec3 lit = surface * (vec3(0.095, 0.125, 0.17) + sunlightColor * 1.16 * sunlight);
          lit += sunlightColor * glint * (1.0 - land);
          float lights = smoothstep(0.002, 0.046, night.r) * pow(max(night.r, 0.0), 0.72);
          vec3 dark = surface * 0.033 + vec3(0.003, 0.006, 0.014)
            + vec3(1.65, 0.86, 0.35) * lights * uCityLights;
          color = mix(dark, lit, day);

          if (uHasClouds) {
            // Trace the light ray from the ground to the elevated cloud shell.
            vec3 cloudHit = N + L * (
              -sunHeight + sqrt(sunHeight * sunHeight + ${CLOUD_RADIUS * CLOUD_RADIUS} - 1.0)
            );
            vec2 cloudUv = vec2(
              atan(cloudHit.z, -cloudHit.x) / 6.28318530718,
              asin(clamp(normalize(cloudHit).y, -1.0, 1.0)) / 3.14159265359 + 0.5
            );
            float shadow = cloudDensity(texture2D(cloudTexture, cloudCoords(cloudUv, uCloudOffset)).r);
            color *= 1.0 - 0.33 * shadow * smoothstep(0.0, 0.2, sunHeight);
          }
          // Approximate the longer optical path at grazing view angles.
          float path = 1.0 / sqrt(0.045 + mu * mu);
          vec3 transmission = exp(-vec3(0.035, 0.083, 0.17) * path);
          vec3 sky = vec3(0.102, 0.220, 0.41) * (0.22 + 0.78 * sunlight);
          color = mix(color, color * transmission + sky * (1.0 - transmission) * (1.0 - 0.52 * mu), day);
          color += sunset * vec3(0.025, 0.009, 0.004) * (0.2 + limb);
        } else {
          float grid = smoothstep(0.45, 0.92, cos(vUv.x * 1100.0)) *
                       smoothstep(0.45, 0.92, cos(vUv.y * 550.0));
          vec3 water = vec3(0.006, 0.014, 0.034) + vec3(0.016, 0.055, 0.12) * limb;
          vec3 terrain = vec3(0.035, 0.070, 0.14) + elevation * vec3(0.03, 0.07, 0.13);
          terrain *= 0.82 + 0.36 * sunlight;
          terrain += vec3(0.02, 0.06, 0.12) * grid;
          color = mix(water, terrain, land) + cityLights * vec3(0.35, 0.58, 0.88);
        }

        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
}

function createAtmosphereMaterial(side: THREE.Side, initialTheme: number, accentHex: string) {
  return new THREE.ShaderMaterial({
    defines: { OUTER_SHELL: side === THREE.BackSide ? 1 : 0 },
    uniforms: {
      sunDirectionLocal: { value: new THREE.Vector3(1, 0, 0) },
      uTheme: { value: initialTheme },
      uAccentColor: { value: new THREE.Color(accentHex) }
    },
    vertexShader: `
      varying vec3 vNormalLocal;
      varying vec3 vNormalView;
      varying vec3 vToCamera;
      void main() {
        vNormalLocal = normal;
        vNormalView = normalMatrix * normal;
        vec4 viewPos = modelViewMatrix * vec4(position, 1.0);
        vToCamera = -viewPos.xyz;
        gl_Position = projectionMatrix * viewPos;
      }
    `,
    fragmentShader: `
      uniform vec3 sunDirectionLocal;
      uniform vec3 uAccentColor;
      uniform float uTheme;
      varying vec3 vNormalLocal;
      varying vec3 vNormalView;
      varying vec3 vToCamera;
      void main() {
        float mu = abs(dot(normalize(vNormalView), normalize(vToCamera)));
        float sun = dot(normalize(vNormalLocal), normalize(sunDirectionLocal));
        float day = smoothstep(-0.18, 0.38, sun);
        float twilight = 1.0 - smoothstep(0.0, 0.16, abs(sun));
        #if OUTER_SHELL == 1
          // Optical path length tends to zero at the very outside of the shell.
          float rim = pow(smoothstep(0.0, 0.207, mu), 2.0) * 0.32;
        #else
          float rim = pow(clamp(1.0 - mu, 0.0, 1.0), 5.0) * 0.22;
        #endif
        vec3 atmosphere = mix(vec3(0.12, 0.32, 0.79), vec3(0.23, 0.56, 1.0), day);
        atmosphere += vec3(0.36, 0.065, 0.013) * twilight;
        float opacity = rim * mix(0.026 + 0.974 * day, 0.65, uTheme);
        gl_FragColor = vec4(mix(atmosphere, uAccentColor, uTheme), opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    side,
    depthWrite: false
  });
}

export function createOuterAtmosphereMaterial(initialTheme = 0, accentHex = '#38bdf8') {
  return createAtmosphereMaterial(THREE.BackSide, initialTheme, accentHex);
}

export function createInnerAtmosphereMaterial(initialTheme = 0, accentHex = '#38bdf8') {
  return createAtmosphereMaterial(THREE.FrontSide, initialTheme, accentHex);
}
