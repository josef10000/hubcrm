// Build with node_modules/.bin/esbuild scripts/body-model.js --bundle --minify --format=esm --outfile=public/evolution/model.js
import {
  WebGLRenderer,
  SphereGeometry,
  BoxGeometry,
  MeshStandardMaterial,
  DoubleSide,
  HemisphereLight,
  DirectionalLight,
  Scene,
  Group,
  OrthographicCamera,
  Mesh,
  ShaderMaterial,
  BufferGeometry,
  Float32BufferAttribute,
  Color,
  Raycaster,
  Vector2,
  Vector4,
} from "three";

const vertexShader = `
attribute vec3 tint;
attribute float zoneId;
uniform vec4 zoneColors[17];
uniform float activeZone;
attribute float lightness;
varying vec3 vNormal,vColor;
varying float vL;
void main(){
 vec4 zoneColor=zoneColors[int(zoneId)];
 vL=lightness*(zoneId==activeZone?1.22:1.);
 vColor=mix(tint,zoneColor.rgb,zoneColor.a);
 vNormal=normalMatrix*normal;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

const fragmentShader = `
varying vec3 vNormal,vColor;
varying float vL;
void main(){
 vec3 n=normalize(vNormal);
 if (!gl_FrontFacing) n=-n;
 float key=max(0.,dot(n,normalize(vec3(-.65,1.,.9))));
 float bounce=max(0.,dot(n,normalize(vec3(.7,-.65,.55))));
 float rim=pow(1.-abs(n.z),2.);
 float spec=pow(max(0.,dot(n,normalize(vec3(-.35,.52,1.)))),20.);
 float edge=max(0.,dot(n,normalize(vec3(.8,.4,-.35))));
 vec3 color=vColor*vL*(.28+.95*key+.25*bounce)+vec3(.38,.9,.82)*rim*.48+vec3(.08,.14,.14)*spec+vec3(.3,.76,.66)*edge*edge*.68;
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
}`;

const { sin, cos, PI, abs, exp } = Math;
const bump = (x, center, width) => exp(-(((x - center) / width) ** 2));
const spline = (a, b, c, d, t) =>
  b +
  0.5 *
    t *
    (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));

export function mount(host, opts = {}) {
  let { female: f, scales = {} } = opts;
  const renderer = new WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  const canvas = renderer.domElement;
  const scene = new Scene(),
    body = new Group();
  const camera = new OrthographicCamera(-65, 65, 96, -96, 1, 500);
  camera.position.set(0, 90, 280);
  scene.add(body);
  body.rotation.y = ((opts.angle || 0) * PI) / 180;
  const palette = Array.from({ length: 17 }, () => new Vector4(0, 0, 0, 0));
  const uniforms = {
    zoneColors: { value: palette },
    activeZone: { value: -1 },
  };
  const cloth = new ShaderMaterial({ vertexShader, fragmentShader, uniforms });
  function paint(next) {
    opts = next;
    uniforms.activeZone.value = Number(next.selected.slice(3));
    const color = new Color();
    for (let i = 3; i <= 16; i++) {
      const hex = next.colors["med" + i];
      if (!hex) {
        palette[i].w = 0;
        continue;
      }
      color.set(hex);
      palette[i].set(color.r, color.g, color.b, 1);
    }
  }
  paint(opts);
  const neutral = new Color("#609090"),
    skin = new Color("#79a5a6"),
    shorts = new Color("#30575b");

  let index = 0,
    layer,
    dirty;
  function tailor() {
    const wardrobe = opts.outfit;
    const fabric = Object.fromEntries(
      Object.entries(wardrobe || {})
        .filter(([, v]) => typeof v === "string" && v.startsWith("#"))
        .map(([k, v]) => [k, new Color(v)]),
    );
    const scale = (k) => clamp(Number(scales["med" + k]) || 1, 0.76, 1.24);
    // Each guide ring is [height, lateral radius, sagittal radius, lateral offset, depth offset].
    // Interpolate dimensions and radii continuously to avoid hard joints between the rings.
    function loft(rings, zone, deform, side = 1, segments = 56) {
      const existing = body.children[index++];
      if (existing && !dirty.has(layer)) return;
      const pos = [],
        idx = [],
        tints = [],
        zones = [],
        brightness = [],
        keys = [];
      const frames = (rings.length - 1) * 5;
      for (let i = 0; i <= frames; i++) {
        const j = Math.min(rings.length - 2, Math.floor(i / 5)),
          t = i / 5 - j;
        const [y, w, d, cx, cz] = [0, 1, 2, 3, 4].map((k) =>
          spline(
            ...[-1, 0, 1, 2].map(
              (m) => rings[clamp(j + m, 0, rings.length - 1)][k] || 0,
            ),
            t,
          ),
        );
        const k = typeof zone === "function" ? zone(y) : zone;
        for (let a = 0; a < segments; a++) {
          const angle = (a * 2 * PI) / segments,
            u = sin(angle),
            v = cos(angle);
          const vertex = {
            x: cx + w * u,
            y,
            z: cz + d * v,
            ao: 1,
            fabric: null,
          };
          deform?.(vertex, y, u, v, k);
          if (wardrobe && vertex.fabric && vertex.fabric !== skin) {
            if (layer === "arm" || (layer === "torso" && y > 102)) {
              vertex.x += u * wardrobe.ease;
              vertex.z += v * wardrobe.ease;
              if (wardrobe.texture === 1) vertex.ao *= 0.95 + 0.05 * cos(y * 4);
              if (wardrobe.texture === 2)
                vertex.ao *= 0.94 + 0.06 * cos(120 * angle);
            }
            if (layer === "leg" && y < 90) {
              vertex.x += u * wardrobe.cut;
              vertex.z += v * wardrobe.cut;
            }
          }
          // Keep the underlying surfaces inside the clothing at bends.
          if (wardrobe) {
            const covered =
              (layer === "leg" &&
                fabric.bottom &&
                y > (wardrobe.short ? 65 : 9)) ||
              (layer === "arm" &&
                (fabric.top || fabric.outer) &&
                y > (fabric.outer || wardrobe.long ? 97 : 128)) ||
              (layer === "foot" && fabric.shoe) ||
              (layer === "torso" &&
                (((fabric.top || fabric.outer) && y >= 101 && y < 150) ||
                  (fabric.bottom && y < 101)));
            if (covered) {
              vertex.x = cx + (vertex.x - cx) * 0.77;
              vertex.z = cz + (vertex.z - cz) * 0.77;
            }
          }
          const color = vertex.fabric || neutral;
          const col = color;
          zones.push(vertex.unlit ? 0 : k);
          pos.push(side * vertex.x, vertex.y, vertex.z);
          tints.push(col.r, col.g, col.b);
          brightness.push(vertex.ao);
          if (i) {
            const q = (i - 1) * segments + a,
              n = (i - 1) * segments + ((a + 1) % segments);
            if (side === 1)
              idx.push(q, n, q + segments, n, n + segments, q + segments);
            else idx.push(q, q + segments, n, n, q + segments, n + segments);
            keys.push("med" + k, "med" + k);
          }
        }
      }
      const geometry = new BufferGeometry();
      geometry.setIndex(idx);
      for (const [key, values, count] of [
        ["position", pos, 3],
        ["tint", tints, 3],
        ["zoneId", zones, 1],
        ["lightness", brightness, 1],
      ])
        geometry.setAttribute(key, new Float32BufferAttribute(values, count));
      geometry.computeVertexNormals();
      const mesh = existing || new Mesh(geometry, cloth);
      if (existing) {
        existing.geometry.dispose();
        existing.geometry = geometry;
      }
      mesh.userData.keys = keys;
      if (!existing) body.add(mesh);
    }
    layer = "torso";
    // Torso, pelvis, trapezius, neck
    const waist = f ? 12.2 : 14.3;
    loft(
      [
        [86, 0.05, 0.05],
        [88, 10, 6],
        [90, 14, 8],
        [95, f ? 17.4 : 16.2, 10.6, 0, -1],
        [101, f ? 18 : 16, 11],
        [107, waist + 1, 10.2],
        [113, waist, 9.5],
        [120, waist + 0.9, 10],
        [127, f ? 15 : 17.3, 11],
        [135, f ? 16 : 19, 11.4],
        [141, f ? 16.7 : 20, 10],
        [145, f ? 17 : 20, 8],
        [148, 13, 7],
        [151, 7, 6.3],
        [155, 5.7, 6],
        [163, 5.5, 5.5],
        [166, 0.05, 0.05],
      ],
      (y) =>
        y < 101 ? 8 : y < 110 ? 7 : y < 119 ? 6 : y < 142 ? 5 : y < 150 ? 4 : 3,
      (p, y, u, v, k) => {
        const x = abs(p.x),
          front = v > 0;
        const coeff =
          1 +
          [3, 4, 5, 6, 7, 8].reduce(
            (n, m, i) =>
              n +
              (scale(m) - 1) *
                bump(
                  y,
                  [155, 145, 134, 115, 106, 96][i],
                  [6, 5, 8, 6, 5, 6][i],
                ),
            0,
          );
        p.x *= coeff;
        p.z *= coeff;
        if (front) {
          p.z +=
            bump(x, 8, 7) * bump(y, 135, 6) * (f ? 4 : 2.7) -
            bump(x, 0, 1.1) * bump(y, 133, 7) * 0.8;
          for (const h of [111, 117, 123])
            p.z += bump(x, 4, 3.5) * bump(y, h, 3.1) * (f ? 0.38 : 0.72);
          p.z +=
            bump(x, 12, 2) * bump(y, 118, 10) * 0.8 +
            bump(y, 144 - 0.025 * x * x, 1) * 0.55 * v;
          p.ao -=
            0.16 * bump(y, 127, 1.7) * bump(x, 7, 6) +
            0.3 * bump(y, 107, 0.8) * bump(x, 0, 1);
        } else {
          p.z +=
            bump(x, 0, 1.8) * bump(y, 128, 23) * 1.25 -
            bump(x, 11, 5) * bump(y, 135, 9) * 2.1;
          p.z -= bump(x, 7, 6) * bump(y, 96, 6) * 1.5;
        }
        if (y < 104) {
          p.fabric = shorts;
          p.ao *= y > 102 ? 0.74 : 1;
        }
        if (y > 149 || (front && y > 142 + x * 0.7)) p.fabric = skin;
        if (y > 141 && front && abs(y - 142 - x * 0.7) < 0.55) p.ao *= 1.6;
        if (y > 151) p.ao *= 0.75;
        if (wardrobe && y < 149) {
          if (y < 104 && fabric.bottom) p.fabric = fabric.bottom;
          if (y >= 101 && (fabric.top || fabric.outer)) {
            const lapel =
              fabric.outer && (!front || x > 2 + Math.max(0, y - 130) * 0.34);
            p.fabric = lapel ? fabric.outer : fabric.top || neutral;
            const ease =
              (lapel ? 1.65 : 0.72) +
              0.6 * bump(y, 108, 9) +
              0.045 * cos(y * 0.73 + u * 4);
            p.x += u * ease;
            p.z += v * ease;
            if (
              lapel &&
              front &&
              abs(x - 2 - Math.max(0, y - 130) * 0.34) < 1.1
            )
              p.ao *= 0.57;
            if (y < 103) p.ao *= 0.75;
          }
          if (fabric.belt && y > 98 && y < 102) p.fabric = fabric.belt;
        }
      },
      1,
      80,
    );
    layer = "skin";
    // Stylised mannequin face
    loft(
      [
        [156, 0.08, 0.08, 0, 5],
        [157, 3.3, 4.6, 0, 4],
        [160, 6, 7, 0, 2],
        [164, 7, 9, 0, 0.9],
        [169, 7.7, 9.8],
        [174, 7.4, 9.2],
        [177, 6, 7.9],
        [179, 3.6, 5],
        [180, 0.08, 0.08],
      ],
      3,
      (p, y, u, v) => {
        const x = abs(p.x);
        p.fabric = skin;
        p.unlit = true;
        if (v > 0) {
          p.z +=
            bump(x, 0, 1.1) * bump(y, 165, 2.7) * 2 -
            bump(x, 3, 2) * bump(y, 167, 1.6) * 1.25 +
            bump(x, 3, 2.8) * bump(y, 169, 1.1) * 0.45;
          p.z += bump(x, 0, 2.2) * bump(y, 161.5, 0.9) * 0.5;
          p.ao -= bump(y, 167, 1.5) * bump(x, 3, 1.8) * 0.22;
        }
      },
      1,
      64,
    );
    for (const s of [-1, 1]) {
      const r = s === 1 ? 0 : 1,
        arm = 9 + r,
        fore = 11 + r,
        thigh = 13 + r,
        calf = 15 + r;
      layer = "skin";
      const a = f ? 16.3 : 19.1;
      loft(
        [
          [163, 0.1, 0.1, 7],
          [166, 1, 1.6, 7.2],
          [169, 0.1, 0.2, 7.3],
        ],
        3,
        (p) => {
          p.fabric = skin;
          p.unlit = true;
        },
        s,
        20,
      );
      layer = "arm";
      loft(
        [
          [90, 2.2, 2.3, a + 14, 4],
          [96, 2.6, 2.8, a + 13, 3],
          [103, 3.9, 4.4, a + 11, 1],
          [109, 4.6, 4.8, a + 9.1, -1],
          [115, 3.8, 4, a + 7.6, -2],
          [119, 4.3, 5.3, a + 6, -1],
          [127, 5, 6.4, a + 4.1],
          [134, 4.8, 6, a + 2.8],
          [140, 5.9, 7, a + 1],
          [145, 5.3, 6, a - 0.5],
          [148, 2.5, 3.3, a - 2],
          [148.6, 0.1, 0.1, a - 2],
        ],
        (y) => (y > 135 ? 4 : y > 114 ? arm : fore),
        (p, y, u, v) => {
          const c =
            1 +
            (scale(arm) - 1) * bump(y, 126, 8) +
            (scale(fore) - 1) * bump(y, 104, 7) +
            (scale(4) - 1) * bump(y, 141, 6) -
            (f ? 0.13 : 0);
          p.x += u * 5 * (c - 1);
          p.z += v * 5 * (c - 1) + bump(y, 125, 5) * bump(v, 1, 0.55) * 0.95;
          if (y < 134 - 2 * u) p.fabric = skin;
          if (
            (fabric.outer || fabric.top) &&
            y > (fabric.outer || wardrobe.long ? 97 : 128)
          ) {
            p.fabric = fabric.outer || fabric.top;
            p.x += u * 0.84;
            p.z += v * 0.84;
          }
          p.ao *= 0.95 + 0.12 * u;
        },
        s,
        40,
      );
      layer = "skin";
      loft(
        [
          [81, 0.5, 1, a + 15, 6],
          [83, 2.3, 3.5, a + 15, 5],
          [88, 2.4, 3.5, a + 14.7, 5],
          [92, 2.3, 2.4, a + 13.6, 4],
        ],
        fore,
        (p) => (p.fabric = skin),
        s,
        28,
      );
      for (let digit = 0; digit < 4; digit++) {
        const base = a + 15,
          z = 7.5 - digit * 1.7,
          y = [76, 75, 75.5, 77][digit];
        loft(
          [
            [y, 0.1, 0.1, base - 0.1, z + 1],
            [y + 0.7, 0.68, 0.75, base + 0.5, z + 0.7],
            [80, 0.9, 0.85, base + 0.8, z + 0.35],
            [84, 0.93, 0.92, base, z],
          ],
          fore,
          (p) => (p.fabric = skin),
          s,
          16,
        );
      }
      loft(
        [
          [81, 0.08, 0.08, a + 12, 9.5],
          [83, 1.1, 1, a + 12.4, 9.3],
          [86, 1.3, 1.3, a + 13, 8],
          [89, 0.3, 0.3, a + 14, 6],
        ],
        fore,
        (p) => (p.fabric = skin),
        s,
        16,
      );
      const hip = f ? 9.2 : 8.5;
      layer = "leg";
      loft(
        [
          [4, 2.9, 3.4, 12, -1],
          [9, 3.2, 3.8, 12, -1.7],
          [15, 3.1, 3.7, 12, -2],
          [23, 4, 5.3, 11.6, -2.9],
          [33, 5.8, 7.4, 11, -3],
          [39, 5.9, 7.2, 10.8, -2.4],
          [46, 4.8, 5.6, 10.4, -0.2],
          [51, 5.5, 6.5, 10, 0.2],
          [56, 5.6, 6.7, 10],
          [64, 6.8, 8.7, 9.8, -0.3],
          [75, 8.35, 10, 9.1, -1],
          [84, 8.6, 10.8, hip, -1],
          [91, f ? 9.25 : 8.8, 10.1, hip, -1],
          [96, f ? 9.25 : 8.45, 8.8, hip, -1],
          [100, 2, 3, hip, -1],
        ],
        (y) => (y > 89 ? 8 : y > 51 ? thigh : calf),
        (p, y, u, v) => {
          const c =
            (scale(thigh) - 1) * bump(y, 73, 13) * 8 +
            (scale(calf) - 1) * bump(y, 35, 10) * 6 +
            (scale(8) - 1) * bump(y, 92, 8) * 7;
          p.x += u * c;
          p.z += v * c;
          p.z +=
            bump(y, 52, 3) * bump(v, 1, 0.45) * 0.96 -
            bump(y, 35, 6) * bump(v, -1, 0.6) * 1.3;
          p.z += bump(y, 69, 9) * bump(u, 0.26, 0.52) * v;
          p.ao *= 0.95 + 0.1 * u;
          p.fabric = y > 71 ? shorts : skin;
          if (abs(y - 71) < 1 && !fabric.bottom) p.ao *= 1.7;
          if (fabric.bottom && y > (wardrobe.short ? 65 : 9)) {
            p.fabric = fabric.bottom;
            const drape =
              0.76 + 0.65 * bump(y, 19, 11) + 0.055 * sin(y * 0.63 + u * 5);
            p.x += drape * u;
            p.z += drape * v;
          }
          if (fabric.shoe && y < (wardrobe.boot ? 23 : 9)) {
            p.fabric = fabric.shoe;
            p.x += u * 1.3;
            p.z += v * 1.3;
          }
        },
        s,
        48,
      );
      layer = "foot";
      loft(
        [
          [0, 0.1, 0.1, 12, 4],
          [0.25, 4.5, 12, 12, 5],
          [2.8, 4.6, 12.1, 12, 5],
          [4.5, 4.1, 9.3, 12, 2.5],
          [6, 3.6, 6.4, 12, 0.8],
          [10, 3, 3.4, 12, -1.3],
        ],
        calf,
        (p, y, u, v) => {
          p.fabric = shorts;
          p.x += v * 1.6;
          if (fabric.shoe) {
            p.fabric = fabric.shoe;
            p.ao *= y < 2 ? 0.4 : 1;
            p.z += v * 1.6;
            p.x += u * 0.7;
          }
        },
        s,
        36,
      );
    }
  }
  tailor();
  const accessories = new Group();
  if (opts.outfit) {
    const light = new DirectionalLight(0xffffff, 2);
    light.position.set(40, 160, 130);
    scene.add(
      accessories,
      light,
      new HemisphereLight(0xffffff, 0x9aaca7, 1.45),
    );
  }
  function resetAccessories() {
    for (const m of accessories.children) {
      m.geometry.dispose();
      m.material.dispose();
    }
    accessories.clear();
  }
  function dressAccessories() {
    resetAccessories();
    const w = opts.outfit;
    if (!w) return;
    function part(c, x, y, z, width, height, depth, round = false) {
      const mesh = new Mesh(
        round ? new SphereGeometry(0.5, 28, 18) : new BoxGeometry(),
        new MeshStandardMaterial({
          color: c,
          roughness: 0.48,
          metalness: 0.14,
        }),
      );
      mesh.scale.set(width, height, depth);
      mesh.position.set(x, y, z);
      accessories.add(mesh);
    }
    // Independent cloth shells, attached to the rotating accessory group.
    function shell(color, rings, offset = 0, texture = 0) {
      const points = [],
        indices = [],
        tones = [],
        segments = 56;
      for (let k = 0; k < rings.length; k++) {
        const [y, width, depth, cx = 0, cz = 0] = rings[k];
        for (let j = 0; j < segments; j++) {
          const theta = (j * 2 * PI) / segments,
            u = sin(theta),
            v = cos(theta);
          const ripple =
            0.14 * sin(11 * theta + y * 0.08) + 0.08 * sin(21 * theta);
          const seam = abs(v) < 0.07 ? 0.78 : 1;
          const shade =
            (0.97 +
              0.03 * cos(11 * theta) +
              texture * 0.024 * sin(27 * theta + k)) *
            seam;
          tones.push(shade, shade, shade);
          points.push(
            offset + cx + u * (width + ripple),
            y,
            cz + v * (depth + ripple),
          );
          if (k) {
            const n = k * segments + j,
              m = k * segments + ((j + 1) % segments);
            indices.push(n - segments, m - segments, n, n, m - segments, m);
          }
        }
      }
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute(points, 3));
      g.setAttribute("color", new Float32BufferAttribute(tones, 3));
      g.setIndex(indices);
      g.computeVertexNormals();
      accessories.add(
        new Mesh(
          g,
          new MeshStandardMaterial({
            color,
            vertexColors: true,
            roughness: 0.91,
            side: DoubleSide,
          }),
        ),
      );
    }
    const trunk = w.outer || w.top;
    if (trunk) {
      const fit = Number(w.ease) || 0;
      const width = (n, i) => n * (scales["med" + i] || 1) + fit;
      const hem = w.outer ? 95 : 100;
      const front =
        16.5 + fit + (f ? 1 : 0) + Math.max(0, scales.med5 - 1 || 0) * 10;
      shell(
        trunk,
        [
          [hem, width(18, 8), 13 + fit],
          [hem + 1, width(18.4, 8), 13.5 + fit],
          [106, width(18, 7), 13.6 + fit],
          [110, width(17.7, 6), 13 + fit],
          [113, width(17.9, 6), 13.4 + fit],
          [118, width(17.5, 6), 13 + fit],
          [126, width(19, 5), 14.7 + fit],
          [135, width(f ? 19 : 21, 5), front],
          [142, width(f ? 19 : 22, 4), 12 + fit],
          [146, width(20, 4), 10 + fit],
          [149, 12, 8.8],
          [150, 7.6, 7.4],
        ],
        0,
        w.texture,
      );
      shell(trunk, [
        [149, 8.8, 8.2],
        [151, 7.2, 7],
        [w.outer || w.collar ? 154 : 151.6, 6.8, 6.9],
      ]);
      for (const side of [-1, 1]) {
        const a = f ? 16.3 : 19.1;
        const rings = [
          [96, 4.5, 4.8, 13, 3],
          [98, 4.7, 5, 13, 3],
          [105, 5.7, 6.3, 10, 1],
          [112, 5.5, 5.9, 8, -1],
          [119, 5.9, 6.5, 6, -1],
          [128, 6.6, 8, 4, 0],
          [129, 6.8, 8, 4, 0],
          [135, 6.4, 7.9, 2.8, 0],
          [140, 7.3, 8.5, 1, 0],
          [145, 6.6, 7.6, -0.5, 0],
          [148, 4.1, 5, -2, 0],
          [149, 0.3, 0.3, -2, 0],
        ];
        shell(
          trunk,
          rings
            .filter(([y]) => y >= (w.outer || w.long ? 96 : 128))
            .map(([y, x, z, c, d]) => [y, x + fit, z + fit, (a + c) * side, d]),
          0,
          w.texture,
        );
      }
      if (w.outer || w.collar) {
        for (const sign of [-1, 1]) {
          part(trunk, sign * 7.4, 146, 11, 5, 10, 1);
          accessories.children.at(-1).rotation.z = sign * 0.42;
          part(trunk, sign * 10.2, 111, 11.7 + fit, 7, 1.2, 1.2);
          accessories.children.at(-1).rotation.y = sign * 0.44;
        }
        for (const [y, z] of [
          [137, front],
          [130, front - 0.6],
          [123, 14.45 + fit],
          [116, 13.35 + fit],
          [109, 13.6 + fit],
        ]) {
          part("#c8b892", 0, y, z + 0.2, 1.25, 1.25, 0.76, true);
        }
      }
    }
    if (w.bottom)
      shell(w.bottom, [
        [84, 12, 7.7],
        [89, 17.5, 11.6],
        [97, 18, 12.4],
        [102, 17.5, 12.3],
      ]);
    if (w.belt)
      shell(w.belt, [
        [97.8, 18.3, 12.7],
        [100, 18.3, 12.7],
      ]);
    for (const side of [-1, 1]) {
      if (w.bottom) {
        const cut = w.cut || 0;
        const leg = [
          [9, 5.7, 6.2, 12, -1.6],
          [11, 5.9, 6.5, 12, -1.5],
          [14, 5.7, 6.2, 12, -1.7],
          [22, 6.3, 7.4, 11.6, -2.6],
          [36, 7.6, 9.3, 11, -2.6],
          [46, 7.5, 8, 10.4, 0],
          [53, 7.6, 9, 10, 0],
          [60, 8.2, 9.6, 9.9, 0],
          [65, 9.1, 10.2, 9.8, -0.5],
          [67, 9, 10.2, 9.7, -0.5],
          [75, 9.65, 11.9, 9.1, -1],
          [86, 9.7, 12.2, 8.8, -1],
          [96, 8, 10, 8.7, -1],
          [98, 4, 6, 8.5, 0],
        ];
        shell(
          w.bottom,
          leg
            .filter(([y]) => y >= (w.short ? 65 : w.boot && w.shoe ? 22 : 9))
            .map(([y, x, z, c, d]) => [y, x + cut, z + cut, c * side, d]),
          0,
          1,
        );
      }
      if (w.shoe) {
        shell(
          w.boot ? "#29221e" : "#dadbd5",
          [
            [0, 5, 12.8, 0, 5],
            [0.9, 5.6, 13.9, 0, 5],
            [2, 5.5, 13.9, 0, 5],
          ],
          12 * side,
        );
        shell(
          w.shoe,
          [
            [2, 5.4, 13.7, 0, 5],
            [3.7, 5.3, 13, 0, 5],
            [5.8, 4.7, 9, 0, 2.8],
            [9, 4.6, 5.4, 0, -1],
            ...(w.boot
              ? [
                  [22, 5.6, 7.4, 0, -2.6],
                  [23, 5.9, 7.6, 0, -2.6],
                ]
              : []),
          ],
          12 * side,
        );
        for (let i = 0; i < 3; i++)
          part(
            w.boot ? "#392d28" : "#eeeeee",
            12 * side,
            5.3 + i,
            13 - i * 2.45,
            6,
            0.45,
            0.6,
          );
      }
    }
    if (w.specs) {
      for (const side of [-1, 1]) {
        part(w.specs, side * 3.65, 168.4, 10.5, 6.7, 4.3, 1.25, true);
        part(w.specs, side * 7.3, 168.8, 5.3, 0.6, 0.55, 10.8);
      }
      part(w.specs, 0, 169, 11, 2.8, 0.65, 0.5);
    }
    if (w.hat) {
      part(w.hat, 0, 175.5, 0, 16.8, 11, 21, true);
      part(w.hat, 0, 172, 10, 16, 1.3, 15, true);
    }
    if (w.watch) {
      const x = (f ? 16.3 : 19.1) + 13.6;
      part(w.watch, x, 93.4, 3.7, 6, 3.8, 6.4, true);
      part("#243644", x, 93.4, 6.8, 3.8, 3.8, 0.9, true);
    }
  }
  dressAccessories();
  host.replaceChildren(canvas);
  canvas.style.cssText =
    "display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab";
  const ray = new Raycaster();
  function draw() {
    accessories.rotation.y = body.rotation.y;
    renderer.render(scene, camera);
  }
  function fit() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    const height = Math.max(192, (90 * h) / w);
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.right = (height * w) / h / 2;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    draw();
  }
  const ro = new ResizeObserver(fit);
  ro.observe(host);
  fit();
  let drag = null;
  canvas.onpointerdown = (ev) => {
    canvas.setPointerCapture(ev.pointerId);
    drag = [ev.clientX, ev.clientY, body.rotation.y];
  };
  canvas.onpointermove = (ev) => {
    if (drag && Math.abs(ev.clientX - drag[0]) > 5) {
      body.rotation.y = drag[2] + (ev.clientX - drag[0]) * 0.017;
      opts.onRotate?.((body.rotation.y * 180) / PI);
      draw();
    }
  };
  canvas.onpointercancel = () => (drag = null);
  canvas.onpointerup = (ev) => {
    const prev = drag;
    drag = null;
    if (!prev || Math.hypot(ev.clientX - prev[0], ev.clientY - prev[1]) > 5)
      return;
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new Vector2(
        ((ev.clientX - b.left) / b.width) * 2 - 1,
        1 - (2 * (ev.clientY - b.top)) / b.height,
      ),
      camera,
    );
    const hit = ray.intersectObjects(body.children, false)[0];
    if (hit) opts.onSelect?.(hit.object.userData.keys[hit.faceIndex]);
  };
  const cleanup = () => {
    ro.disconnect();
    for (const mesh of body.children) mesh.geometry.dispose();
    resetAccessories();
    cloth.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
  cleanup.rotate = (degrees) => {
    body.rotation.y = (degrees * PI) / 180;
    draw();
  };
  cleanup.dress = (next) => {
    const a = opts.outfit,
      b = next.outfit;
    dirty = new Set();
    const changed = (...keys) => keys.some((k) => a[k] !== b[k]);
    if (
      f !== next.female ||
      JSON.stringify(scales) !== JSON.stringify(next.scales)
    )
      dirty = new Set(["skin", "arm", "torso", "leg", "foot"]);
    if (changed("outer", "top", "ease", "long", "texture")) {
      dirty.add("arm");
      dirty.add("torso");
    }
    if (changed("bottom", "belt", "cut")) {
      dirty.add("torso");
      dirty.add("leg");
    }
    if (changed("boot", "shoe")) {
      dirty.add("leg");
      dirty.add("foot");
    }
    if (changed("short")) dirty.add("leg");
    f = next.female;
    scales = next.scales;
    opts = next;
    index = 0;
    if (dirty.size) tailor();
    if (changed("specs", "hat", "watch", "collar") || dirty.size)
      dressAccessories();
    camera.zoom = next.zoom || 1;
    camera.updateProjectionMatrix();
    draw();
  };
  cleanup.update = (next) => {
    paint(next);
    draw();
  };
  return cleanup;
}
