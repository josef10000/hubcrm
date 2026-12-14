import * as THREE from 'three';

export const CLOUD_RADIUS = 1.0035;
export const CLOUD_DRIFT = 0.00055;

// A periodic perturbation avoids a jump when the longitude offset wraps.
// Both the cloud shell and the ground shadow must sample the same wind field.
export const cloudSampling = `
  vec2 cloudCoords(vec2 uv, float offset) {
    float lat = (uv.y - 0.5) * 3.14159265;
    float phase = offset * 6.28318531;
    float band = sin(7.0 * lat + 0.35 * sin(phase * 5.0));
    float swirl = sin(uv.x * 37.69911184 + phase * 8.0 + 9.0 * lat);
    float shear = 0.012 * band * sin(phase * 12.0 + lat * 4.0);
    return uv + vec2(offset + shear, 0.0025 * swirl * cos(lat));
  }
  float cloudDensity(float sampleValue) {
    return 1.0 - exp(-2.85 * max(sampleValue - 0.018, 0.0));
  }
`;

export function createCloudMaterial(texture: THREE.Texture, theme: number) {
  return new THREE.ShaderMaterial({
    uniforms: {
      cloudTexture: { value: texture },
      uCloudOffset: { value: 0 },
      uTheme: { value: theme },
      sunDirectionLocal: { value: new THREE.Vector3(1, 0, 0) },
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vUv = uv;
        vNormal = normal;
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vView = transpose(mat3(modelMatrix)) * (cameraPosition - worldPosition.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform sampler2D cloudTexture;
      uniform vec3 sunDirectionLocal;
      uniform float uCloudOffset;
      uniform float uTheme;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vView;
      ${cloudSampling}
      void main() {
        vec3 normal = normalize(vNormal);
        vec3 sun = normalize(sunDirectionLocal);
        float height = dot(normal, sun);
        float day = smoothstep(-0.10, 0.20, height);
        float twilight = exp(-65.0 * height * height);
        vec2 uv = cloudCoords(vUv, uCloudOffset);
        float coverage = texture2D(cloudTexture, uv).r;
        float density = cloudDensity(coverage);
        // Sample towards the sun to shade the leeward side of cloud banks.
        vec3 east = normalize(vec3(normal.z, 0.0, -normal.x) + vec3(1e-6, 0.0, 0.0));
        vec2 towardSun = vec2(dot(east, sun), 2.0 * dot(cross(normal, east), sun));
        float neighbor = texture2D(cloudTexture, uv + towardSun * 0.00085).r;
        float relief = clamp(coverage - neighbor, -0.45, 0.45);
        float mu = clamp(dot(normal, normalize(vView)), 0.0, 1.0);
        float rim = pow(1.0 - mu, 3.0);
        vec3 light = mix(vec3(0.009, 0.017, 0.035), vec3(0.86, 0.94, 1.0)
          * (0.18 + 0.90 * max(height, 0.0)) * (0.78 + 0.35 * density + 0.55 * relief), day);
        light += vec3(0.26, 0.10, 0.036) * twilight;
        light = mix(light, vec3(0.27, 0.49, 0.85), rim * day * 0.5);
        gl_FragColor = vec4(light, density * (0.94 - 0.25 * rim) * (1.0 - uTheme));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
