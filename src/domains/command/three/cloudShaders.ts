import * as THREE from 'three';

export const CLOUD_RADIUS = 1.014;
export const CLOUD_DRIFT = 0.003;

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
      void main() {
        vec3 normal = normalize(vNormal);
        float height = dot(normal, normalize(sunDirectionLocal));
        float day = smoothstep(-0.13, 0.18, height);
        float twilight = exp(-pow(height * 7.0, 2.0));
        float coverage = texture2D(cloudTexture, vUv + vec2(uCloudOffset, 0.0)).r;
        float density = pow(clamp(coverage, 0.0, 1.0), 0.82);
        vec3 light = mix(vec3(0.012, 0.023, 0.046),
          vec3(0.32 + 0.64 * max(height, 0.0)), day);
        light += vec3(0.22, 0.095, 0.035) * twilight;
        float rim = pow(1.0 - max(dot(normal, normalize(vView)), 0.0), 3.0);
        light += vec3(0.045, 0.095, 0.15) * rim * day;
        gl_FragColor = vec4(light, density * 0.86 * (1.0 - uTheme));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
