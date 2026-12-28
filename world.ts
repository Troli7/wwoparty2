import { reactor,rings, boxes } from "./space";
import { isEvent } from "./events";
import * as T from "three";
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(44, 1, 0.1, 150);
export const renderer = new T.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance",
});
document.body.append(renderer.domElement);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
camera.position.set(0, 23, 24);
camera.lookAt(0, 0, 0);
export function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(
    Math.min(
      ({ low: 0.8, medium: 1.15, high: 1.6 } as Record<string, number>)[
        localStorage.getItem("quality") || "medium"
      ] || 1.15,
      devicePixelRatio,
    ),
  );
  renderer.setSize(innerWidth, innerHeight);
}
resize();
window.onresize = resize;
export const sky = new T.HemisphereLight(0xb6cffc, 0xcf998c, 0.76);
scene.add(sky);
export const sun = new T.DirectionalLight(0xffce98, 3.65);
sun.position.set(-16, 10, -8);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, {
  left: -14,
  right: 14,
  top: 14,
  bottom: -14,
});
sun.shadow.normalBias = 0.025;
sun.shadow.radius = 3;
scene.add(sun);
export function group(p: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  p.add(g);
  g.position.set(x, y, z);
  return g;
}
export function mesh(
  p: T.Object3D,
  geo: T.BufferGeometry,
  c: number,
  x = 0,
  y = 0,
  z = 0,
) {
  const m = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      color: c,
      roughness: 0.92,
      flatShading: true,
    }),
  );
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  p.add(m);
  return m;
}
const sphere = new T.SphereGeometry(1, 20, 14);
export function oval(
  p: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
) {
  const m = mesh(p, sphere, c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
export const tau = Math.PI * 2,
  R = 6.4;

export function box(
  p: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  return mesh(p, new T.BoxGeometry(w, h, d), c, x, y, z);
}
let seed = 342;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
const island = group(scene);
const sand = new T.RingGeometry(0.001, R, 42, 10);
const pos = sand.attributes.position;
for (let i = 0; i < pos.count; i++) {
  const j = i % 43,
    outer = i >= 430;
  if (i >= 43 && !outer && j > 0 && j < 42) {
    const jitter = 0.029 * Math.floor(i / 43);
    pos.setXY(
      i,
      pos.getX(i) + jitter * (rand() - 0.5),
      pos.getY(i) + jitter * (rand() - 0.5),
    );
  }
  pos.setZ(
    i,
    i < 129
      ? -0.01
      : j === 42
        ? pos.getZ(i - 42)
        : outer
          ? -0.03
          : rand() * 0.035 - 0.023,
  );
}
const ground = sand.toNonIndexed(),
  colors = [];
for (let i = 0; i < ground.attributes.position.count; i += 3) {
  const c = new T.Color(0xe4b775).multiplyScalar(0.95 + rand() * 0.06);
  for (let j = 0; j < 3; j++) {
    const p = ground.attributes.position,
      r = Math.hypot(p.getX(i + j), p.getY(i + j));
    const t = c.clone().multiplyScalar(1 - 0.42 * (r / R) ** 7);
    colors.push(t.r, t.g, t.b);
  }
}
ground.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
const floor = mesh(island, ground, 0xffffff);
floor.rotation.x = -Math.PI / 2;
floor.material.vertexColors = true;
floor.castShadow = false;
mesh(
  island,
  new T.CylinderGeometry(R, R + 0.12, 1.65, 42),
  0x935633,
  0,
  -0.856,
);
function rock(
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  s: number,
  c: number,
) {
  const m = mesh(p, new T.DodecahedronGeometry(s), c, x, y, z);
  m.rotation.set(rand(), rand() * 6, rand());
  m.scale.y = 0.5 + rand() * 0.5;
  return m;
}
for (let i = 0; i < 94; i++) {
  const a = (i * tau) / 94;
  rock(
    island,
    6.32 * Math.sin(a),
    -0.69 - rand() * 0.25,
    6.32 * Math.cos(a),
    0.48 + rand() * 0.56,
    [0x905637, 0x684231, 0xb27849][i % 3],
  );
}
for (let i = 0; i < 33; i++) {
  const a = rand() * tau,
    r = 2 + rand() * 4;
  for (let j = 0; j < 7; j++) {
    const s = 0.02 + rand() ** 3 * 0.095;
    rock(
      island,
      r * Math.sin(a) + rand() * 0.65,
      0.005,
      r * Math.cos(a) + rand() * 0.35,
      s,
      [0x946139, 0xbe874b, 0x714931][j % 3],
    );
  }
}
function palm(x: number, z: number, s: number) {
  const p = group(island, x, -1.24, z);
  p.scale.setScalar(s);
  const dir = x > 0 ? 1 : -1;
  for (let i = 0; i < 13; i++)
    rock(
      p,
      rand() * 3 - 1.5,
      0,
      rand() * 2 - 1,
      0.5 + rand(),
      [0x704739, 0xac7653, 0x825342][i % 3],
    );
  for (let i = 0; i < 11; i++) {
    mesh(
      p,
      new T.CylinderGeometry(0.145, 0.21, 0.365, 7),
      i % 2 ? 0x67412a : 0x57321c,
      dir * 0.007 * i * i,
      0.52 + i * 0.31,
      0,
    ).rotation.z = -dir * i * 0.042;
  }
  for (let i = 0; i < 13; i++) {
    const g = group(p, dir * 0.75, 3.72, 0);
    g.rotation.y = i * 2.4;
    g.rotation.z = rand() * 0.78 - 0.32;
    const v = [];
    for (let j = 0; j < 9; j++) {
      const t = j / 8,
        h = 1.6 * t - 2.7 * t * t,
        w = (0.14 + 0.26 * Math.sin(t * 3.14)) * (j === 8 ? 0 : 1);
      v.push(
        t * 2.4,
        h,
        0,
        t * 2.4 - 0.14,
        h - 0.18,
        w,
        t * 2.4 - 0.14,
        h - 0.18,
        -w,
      );
    }
    const geo = new T.BufferGeometry(),
      indices = [];
    for (let k = 0; k < 24; k += 3)
      indices.push(
        k,
        k + 1,
        k + 3,
        k + 3,
        k + 1,
        k + 4,
        k,
        k + 3,
        k + 2,
        k + 2,
        k + 3,
        k + 5,
      );
    geo.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    mesh(
      g,
      geo,
      [0x595c27, 0x777531, 0x454925, 0x898039][i % 4],
    ).material.side = T.DoubleSide;
  }
}
palm(-8.8, -3.3, 1.18);
palm(8.9, -4.6, 0.94);
palm(-9, 6, 0.86);
palm(9.7, 6, 1.1);
function pier(x: number, z: number, turn: number) {
  const p = group(island, x, -0.51, z);
  p.rotation.y = turn;
  for (const k of [-1, 1]) {
    box(p, 0x462d25, k * 0.61, -0.18, 2, 0.19, 0.25, 5);
    for (let i = 0; i < 3; i++) {
      const post = group(p, k * 0.85, 0, i * 1.72);
      mesh(post, new T.CylinderGeometry(0.13, 0.16, 2, 7), 0x543225, 0, -0.58);
      for (let j = 0; j < 3; j++)
        mesh(
          post,
          new T.CylinderGeometry(0.151, 0.151, 0.045, 8),
          0xb28350,
          0,
          0.15 + j * 0.052,
        );
    }
  }
  for (let i = 0; i < 13; i++)
    if (i !== 2) {
      const plank = box(
        p,
        [0x965b32, 0x704328, 0x875032][i % 3],
        rand() * 0.14,
        0,
        i * 0.37,
        1.7 + rand() * 0.21,
        0.13,
        0.33,
      );
      plank.rotation.y = (rand() - 0.5) * 0.11;
      plank.rotation.z = i === 1 ? 0.23 : rand() * 0.05;
    }
}
pier(6.6, 1.4, 1.22);
pier(-6.3, 2.4, -1.03);
pier(2, -6.84, 2.85);
export const water = new T.Mesh(
  new T.PlaneGeometry(160, 160),
  new T.ShaderMaterial({
    uniforms: { night: { value: 0 }, lava: { value: 0 }, t: { value: 0 } },
    vertexShader: `varying vec2 p;
 void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 p;uniform float t,lava,night;
 float hash(vec2 p){return fract(sin(dot(p,vec2(53.3,97.1)))*4123.9);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec2 uv=p*vec2(1.3,3.7);
 float n=noise(uv+t*.22)*.55+noise(uv*2.1-t*.37)*.3+noise(uv*5.+t*.55)*.15;
 float r=length(p)+n*.7;
 vec3 c=mix(vec3(.013,.052,.065),vec3(.055,.20,.185),(1.-smoothstep(7.,10.,r)));
 c*=.43+n;
 c+=vec3(.27,.26,.18)*smoothstep(.72,.86,n);
 c+=vec3(.42,.32,.18)*smoothstep(.58,.85,n)*smoothstep(4.,11.,-p.x+p.y*.6);
 c+=vec3(.25,.33,.32)*(1.-smoothstep(.0,.13,abs(r-7.53-.11*sin(t*1.6))))*n;
 if(night>0.){c*=vec3(.09,.24,.25);c+=vec3(.006,.068,.052)*noise(p*.5);if(night>1.)c*=vec3(.45,.65,1.3);}
 if(lava>0.){float f=noise(p*.74+t*.26)+.32*noise(p*6.-t*.23);
 c=mix(vec3(.041,.006,.003),vec3(.53,.04,.004),smoothstep(.35,.91,f))+vec3(.85,.28,.009)*smoothstep(.78,.97,f);}
 if(lava>0.)c*=.24;gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
  }),
);
water.rotation.x = -Math.PI / 2;
water.position.y = -1.24;
scene.add(water);
export function waves(t: number) {
  if (water.visible) water.material.uniforms.t.value = t;
}

import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
// Bake the static scenery into a single vertex-colored mesh.
island.updateMatrixWorld(true);
const parts: T.BufferGeometry[] = [];
island.traverse((obj) => {
  if (!(obj instanceof T.Mesh) || obj === floor) return;
  const g = obj.geometry.index
    ? obj.geometry.toNonIndexed()
    : obj.geometry.clone();
  g.deleteAttribute("uv");
  g.applyMatrix4(obj.matrixWorld);
  const c = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < c.length; i += 3) obj.material.color.toArray(c, i);
  g.setAttribute("color", new T.BufferAttribute(c, 3));
  parts.push(g);
});
const scenery = mergeGeometries(parts);
const beach = group(scene);
if (scenery) {
  beach.add(floor);
  scene.remove(island);
  const baked = mesh(beach, scenery, 0xffffff);
  baked.material.side = T.DoubleSide;
  baked.material.vertexColors = true;
}

import { gates, track, finish } from "./rules";
import type { arena } from "./arena";
export type Match = ReturnType<ReturnType<typeof arena>["status"]>;
const ice = group(scene),
  floe = group(ice),
  factory = group(scene);
mesh(floe, new T.CylinderGeometry(R, R * 0.95, 1.65, 32), 0x5790be, 0, -0.85);
const lake = mesh(
  floe,
  new T.CylinderGeometry(R, R, 0.16, 32),
  0xc4e4ee,
  0,
  -0.08,
);
for (let i = 0; i < 38; i++) {
  const a = (tau * i) / 38;
  const edge = group(floe, Math.sin(a) * 6.13, -0.45, Math.cos(a) * 6.13);
  edge.rotation.y = a;
  rock(edge, 0, 0, 0, 0.49, 0x93c6ec);
  if (i % 3 === 0) {
    const crack = group(floe, Math.sin(a) * 6.18, 0.007, Math.cos(a) * 6.18);
    crack.rotation.y = a;
    box(crack, 0x77acc4, 0, 0, -0.83, 0.038, 0.006, 1.7).rotation.y = 0.26;
    box(crack, 0x77acc4, -0.115, 0, -1.96, 0.025, 0.006, 0.78).rotation.y =
      -0.3;
  }
}
for (let i = 0; i < 26; i++) {
  const a = (i * tau) / 26,
    r = 8.5 + rand() * 2;
  const b = rock(
    ice,
    Math.sin(a) * r,
    -1.33,
    Math.cos(a) * r,
    0.6 + rand(),
    0x6496b8,
  );
  b.scale.y = 0.35 + rand() * 0.65;
}
// Reusable industrial track sections and glowing obstacles.
const steel = group(factory);
for (let i = -2; i < 56; i++) {
  const x = i * 4;
  for (const k of [-1, 1]) {
    for (let j = 0; j < 12; j++)
      box(
        steel,
        0x211e21,
        x + j * 0.25 - 1.42,
        0.006,
        2.95 * k,
        0.15,
        0.018,
        0.38,
      );
    for (const dz of [2.67, 3.21])
      box(steel, 0x998474, x, 0.018, k * dz, 3.32, 0.018, 0.042);
    for (const z of [1.32, 2.59, 3.44])
      for (const dx of [-1.77, 1.77])
        box(steel, 0x292022, x + dx, 0.015, z * k, 0.096, 0.03, 0.096);
    for (const dx of [-1.6, 0, 1.6])
      box(
        steel,
        0x342c28,
        x + dx,
        -0.31,
        k * 4.05,
        0.26,
        1.62,
        0.35,
      ).rotation.z = 0.42;
  }
  for (let j = 0; j < 2; j++)
    box(steel, 0x453531, x, 0.05 + j * 0.78, -8.7, 4, 0.65, 0.65);
  if (i % 2 === 0) {
    for (const z of [-11, 7.6]) {
      const tower = group(steel, x, -1.7, z);
      const h = z < 0 ? 3 + rand() * 3 : 1.55;
      box(tower, 0x30292b, 0, h / 2, 0, 2.2, h, 2);
      for (let j = 1; j < h; j += 0.66)
        box(tower, 0x584439, 0, j, 0, 2.45, 0.14, 2.27);
    }
  }
}

for (let i = -1; i <= 53; i++) {
  const x = i * 4;
  box(steel, i % 2 ? 0x514b49 : 0x60595a, x, -0.32, 0, 3.98, 0.62, 8);
  for (const k of [-1, 1]) {
    box(steel, 0x353942, x, -0.44, k * 3.93, 4, 1.05, 0.24);
    box(steel, 0xb99867, x, 0.006, k * 1.2, 2.4, 0.02, 0.055);
    for (let j = 0; j < 5; j++)
      box(
        steel,
        0xd59d3b,
        x + j * 0.8 - 1.6,
        0.02,
        k * 3.69,
        0.39,
        0.04,
        0.32,
      ).rotation.y = -0.43;
  }
  if (i % 2 === 0) {
    const chimney = group(steel, x, -1.45, -6.2);
    mesh(
      chimney,
      new T.CylinderGeometry(0.62, 0.85, 3.8, 10),
      0x483435,
      0,
      1.25,
    );
    for (const h of [0.9, 2.7, 3.14])
      mesh(
        chimney,
        new T.CylinderGeometry(0.86, 0.86, 0.16, 10),
        0x2a2022,
        0,
        h,
      );
    box(steel, 0x383540, x, -0.22, -6.4, 8, 0.6, 0.54);
  }
}
for (const { x, lane, kind, second } of track) {
  if (kind === "bar") {
    box(steel, 0x472821, x, 0.38, 0, 0.33, 0.76, 7.8);
    box(
      factory,
      0xff7844,
      x,
      0.81,
      0,
      0.32,
      0.1,
      7.78,
    ).material.emissive.setHex(0xff3d0a);
    for (let j = -4; j <= 4; j++)
      box(
        steel,
        0xf5ae36,
        x - 0.19,
        0.4,
        j * 0.8,
        0.03,
        0.63,
        0.36,
      ).rotation.x = 0.55;
  } else if (kind === "crate") {
    const primary = lane;
    for (const lane of second === null ? [primary] : [primary, second]) {
      box(steel, 0x75392a, x, 0.94, lane, 1.75, 1.88, 1.9);
      for (const k of [-1, 1]) {
        box(steel, 0x372d2a, x, 0.96, lane + 0.78 * k, 1.87, 1.98, 0.19);
        box(steel, 0xe29d3d, x, 1.92, lane, 0.14, 0.08, 2.31).rotation.y =
          k * 0.76;
        box(
          steel,
          0xc58237,
          x,
          0.94,
          lane + 0.96,
          0.13,
          2.28,
          0.08,
        ).rotation.z = k * 0.75;
      }
    }
  } else {
    box(steel, 0x0a4144, x, 0.025, lane, 2.15, 0.06, 2);
    for (let j = -1; j <= 1; j++)
      for (const k of [-1, 1])
        box(
          factory,
          0x14e3e1,
          x + j * 0.63,
          0.075,
          lane + k * 0.37,
          0.21,
          0.05,
          0.87,
        ).rotation.y = -k * 0.5;
  }
}
for (let j = 0; j < 16; j++)
  for (let k = 0; k < 2; k++)
    box(
      steel,
      (k + j) % 2 ? 0xfbedd7 : 0x171719,
      finish + k * 0.5,
      0.02,
      j * 0.48 - 3.6,
      0.5,
      0.04,
      0.48,
    );
for (let i = -1; i < 54; i++) {
  const x = i * 4;
  for (const k of [-1, 1]) {
    box(steel, 0x382f2f, x, -0.92, k * 4.4, 4, 0.34, 0.45);
    for (const z of [0, 1.3, 2.4])
      box(steel, 0x231e21, x + 1.97, 0.003, k * z, 0.035, 0.01, 1.3);
  }
  box(steel, 0x312c30, x, 0.1, -11, 4, 0.52, 1.6);
  for (let j = 0; j < 6; j++)
    box(steel, 0x6a4830, x - 1.6 + j * 0.61, 0.39, -11, 0.35, 0.15, 1.5);
  if (i % 2 === 0) {
    for (const k of [-1, 1])
      box(steel, 0x43332a, x, -0.62, k * 5.25, 0.84, 0.16, 2.7);
  }
}
const pieces: T.BufferGeometry[] = [];
steel.updateMatrixWorld(true);
steel.traverse((o) => {
  if (!(o instanceof T.Mesh)) return;
  const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
  g.applyMatrix4(o.matrixWorld);
  g.deleteAttribute("uv");
  const c = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < c.length; i += 3) o.material.color.toArray(c, i);
  g.setAttribute("color", new T.BufferAttribute(c, 3));
  pieces.push(g);
});
const merged = mergeGeometries(pieces);
if (merged) {
  factory.remove(steel);
  mesh(factory, merged, 0xffffff).material.vertexColors = true;
}
const sparksGeo = new T.BufferGeometry();
sparksGeo.setAttribute(
  "position",
  new T.Float32BufferAttribute(
    Array.from({ length: 400 }, () => [
      rand() * 34 - 17,
      rand() * 8 - 2,
      rand() * 23 - 12,
    ]).flat(),
    3,
  ),
);
const motes = new T.Points(
  sparksGeo,
  new T.PointsMaterial({
    color: 0xffffff,
    size: 2.4,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  }),
);
scene.add(motes, sun.target);
export function ambience(x: number, t: number) {
  const hot = factory.visible;
  sun.position.y = 10;
  sun.position.z = -8;
  sun.target.position.set(0, 0, 0);
  water.position.x = hot ? x : 0;
  sun.position.x = (hot ? x : 0) - 16;
  sun.target.position.x = hot ? x : 0;
  motes.visible = hot || ice.visible || trial.visible || podium.visible;
  motes.material.color.setHex(hot ? 0xffab48 : 0xf5fcff);
  motes.position.x = x + Math.sin(t) * 0.5;
  if (!motes.visible) return;
  const a = motes.geometry.attributes.position;
  for (let i = 0; i < a.count; i++)
    a.setY(i, ((i * 3.221 + (hot ? t * 2 : 100000 - t * 1.5)) % 8) - 1);
  a.needsUpdate = true;
}
const portals = gates.map(({ x, z }) => {
  const pad = group(beach, x, 0.05, z);
  const disc = mesh(
    pad,
    new T.CylinderGeometry(0.76, 0.78, 0.08, 16),
    0x193840,
  );
  disc.material.emissive.setHex(0x074855);
  for (let i = 0; i < 4; i++) {
    const arc = mesh(
      pad,
      new T.TorusGeometry(0.67, 0.043, 6, 16, 1.26),
      0x30ffc7,
      0,
      0.065,
    );
    arc.rotation.order = "YXZ";
    arc.rotation.x = -Math.PI / 2;
    arc.rotation.y = (i * Math.PI) / 2;
    arc.material.emissive.setHex(0x14dfba);
  }
  for (let i = 0; i < 5; i++) {
    const spark = oval(
      pad,
      0x3affed,
      0.45 * Math.sin(i * 1.25),
      0.11 + i * 0.09,
      0.45 * Math.cos(i * 1.25),
      0.038,
    );
    spark.material.emissive.setHex(0x0fffee);
  }
  return pad;
});
const bomb = group(scene);
bomb.scale.setScalar(0.78);
mesh(bomb, new T.IcosahedronGeometry(0.29, 1), 0x241e1b);
box(bomb, 0x9e6d34, 0, 0.29, 0, 0.17, 0.17, 0.17);
const ember = oval(bomb, 0xff5010, 0, 0.42, 0, 0.09);
ember.material.emissive.setHex(0xff5500);
const glow = new T.PointLight(0xff3800, 5, 3);
bomb.add(glow);
// Use a single pair of reusable outlines across all arena changes.
const edgeMaterial = new T.MeshBasicMaterial({
  color: 0xffc15a, transparent: true, opacity: 0.8, depthWrite: false, side: T.DoubleSide,
});
const circleEdge = new T.Mesh(new T.RingGeometry(0.984, 1, 96), edgeMaterial);
circleEdge.rotation.x = -Math.PI / 2;
const squareEdge = new T.Group();
for (const sign of [-1, 1]) {
  const x = new T.Mesh(new T.BoxGeometry(0.014, 0.04, 2), edgeMaterial);
  const z = new T.Mesh(new T.BoxGeometry(2, 0.04, 0.014), edgeMaterial);
  x.position.x = sign;
  z.position.z = sign;
  squareEdge.add(x, z);
}
scene.add(circleEdge, squareEdge);

export function stage(
  m?: Match,
  carrier?: { x: number; y: number; z: number },
) {
  circleEdge.visible = squareEdge.visible = false;
  if (m?.phase === "play") {
    const ring = rings[m.game], box = boxes[m.game];
    edgeMaterial.color.setHex(m.shrinking ? 0xff6544 : 0xffcd6b);
    edgeMaterial.opacity = m.shrinking ? 0.8 + 0.19 * Math.sin(m.elapsed * 12) : 0.58;
    if (ring) {
      circleEdge.visible = true;
      circleEdge.position.y = 0.14;
      circleEdge.scale.setScalar(ring * m.shared.space);
    } else if (box) {
      squareEdge.visible = true;
      squareEdge.position.y = 0.14;
      squareEdge.scale.set(box[0] * m.shared.space, 1, box[1] * m.shared.space);
    }
  }
  if (m?.phase === "council") {
    podium.visible = false;
    water.visible = false;
    beach.visible = false;
    ice.visible = false;
    factory.visible = false;
    ruins.visible = false;
    cover.visible = false;
    trial.visible = false;
    castle.visible = false;
    mill.visible = false;
    motes.visible = false;
    bomb.visible = false;
    for (const pad of portals) pad.visible = false;
    sun.intensity = 0.06;
    sun.color.setHex(0x6b7aa8);
    sky.intensity = 0.14;
    sky.color.setHex(0x28324d);
    return;
  }
  const cold =
      m?.game === "ice" && m.phase !== "results" && m.phase !== "awards" && m.phase !== "final",
    hot = m?.game === "lava" && m.phase !== "results" && m.phase !== "awards" && m.phase !== "final";
  const awards = m?.phase === "results" || m?.phase === "awards" || m?.phase === "final";
  podium.visible = awards;
  scene.background = awards ? dusk : null;
  scene.fog = awards ? mist : null;
  if (awards) m = undefined;
  special(m);
  const expanded = !!m && m.phase !== "lobby";
  const factor = m?.phase === "lobby" ? m.radius / R : expanded ? scale * (m?.shared.space ?? 1) : 1;
  beach.scale.set(factor, 1, factor);
  cover.visible = expanded && m?.game === "beach";
  trials(m);
  const external = !!m && (isEvent(m.game) || m.game === "vault");
  water.visible = !external && !trial.visible && !castle.visible && !mill.visible;
  if (external) motes.visible = false;

  beach.visible =
    !external &&
    !trial.visible &&
    (awards || (!cold && !hot && !castle.visible && !mill.visible));
  ice.visible = cold && !awards;
  factory.visible = hot && !awards;
  water.material.uniforms.lava.value = hot ? 1 : 0;
  water.material.uniforms.night.value = !m ? 0 : cold ? 2 : 1;
  sun.color.setHex(cold ? 0xa9d3ff : hot ? 0xe5caaf : m ? 0xb7e6cc : 0xffce98);
  sun.intensity = !m ? 3.65 : cold ? 2.45 : hot ? 2.45 : 1.39;
  sky.intensity = !m ? 0.76 : hot ? 0.72 : cold ? 0.68 : 0.55;
  sky.color.setHex(!m ? 0xb6cffc : cold ? 0x9acfff : hot ? 0xc1bded : 0x99dbde);
  floor.material.color.setHex(m ? 0xb0cbac : 0xffffff);
  ruins.visible = !!m;
  floor.material.map = m ? stoneMap : null;
  if (lastMap !== floor.material.map) {
    floor.material.needsUpdate = true;
    lastMap = floor.material.map;
  }
  if (beach.visible) {
    const now = performance.now();
    for (const [i, lamp] of lamps.entries())
      lamp.intensity = 8.5 + Math.sin(now * 0.009 + i) * 0.75;
  }

  if (cold && m) floe.scale.set(m.radius / R, 1, m.radius / R);
  const showPortals = m?.game === "beach" && m.phase !== "lobby";
  for (const pad of portals) {
    pad.visible = showPortals;
    if (showPortals) pad.rotation.y = performance.now() * 0.002;
  }
  bomb.visible = !!carrier;
  if (carrier) {
    bomb.position.set(carrier.x, carrier.y + 0.97, carrier.z);
    glow.intensity = 6 + 3 * Math.sin(performance.now() * 0.018);
  }
}

// Broken rings of paving around a tide-worn courtyard.
function paving() {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d")!;
  g.fillStyle = "#575e56";
  g.fillRect(0, 0, 1024, 1024);
  g.translate(512, 512);
  for (let row = 0; row < 9; row++) {
    const n = row === 0 ? 1 : row * 6;
    for (let j = 0; j < n; j++) {
      const start = ((j + row * 0.43) * tau) / n;
      g.beginPath();
      g.arc(0, 0, (row + 1) * 57 - 1, start, start + tau / n - 0.004);
      g.arc(0, 0, row * 57 + 1, start + tau / n - 0.004, start, true);
      g.closePath();
      const v = 150 + Math.floor(rand() * 54);
      g.fillStyle = "rgb(" + v + "," + (v + 6) + "," + (v - 4) + ")";
      g.fill();
      g.strokeStyle = "#c7c9b580";
      g.lineWidth = 1.6;
      g.stroke();
    }
  }
  for (let i = 0; i < 16500; i++) {
    g.fillStyle = i % 3 ? "#3f333523" : "#eee5c530";
    g.fillRect(
      rand() * 1024 - 512,
      rand() * 1024 - 512,
      1 + rand() * 3,
      rand() * 2,
    );
  }
  for (const r of [112, 119, 397, 404, 492]) {
    g.beginPath();
    g.arc(0, 0, r, 0, tau);
    g.strokeStyle = "#746942";
    g.lineWidth = 3;
    g.stroke();
  }
  for (let i = 0; i < 16; i++) {
    g.rotate(tau / 16);
    g.fillStyle = "#9e884a";
    g.fillRect(-6, 396, 12, 10);
  }
  const map = new T.CanvasTexture(c);
  map.anisotropy = 4;
  return map;
}
const stoneMap = paving();
let lastMap: T.Texture | null = null;
const ruins = group(beach);
const lamps: T.PointLight[] = [];
const glowCanvas = document.createElement("canvas");
glowCanvas.width = glowCanvas.height = 128;
const brush = glowCanvas.getContext("2d")!;
const falloff = brush.createRadialGradient(64, 64, 0, 64, 64, 64);
for (const [r, a] of [
  [0, 1],
  [0.12, 0.65],
  [0.28, 0.32],
  [0.56, 0.09],
  [1, 0],
])
  falloff.addColorStop(r, "rgba(255,255,255," + a + ")");
brush.fillStyle = falloff;
brush.fillRect(0, 0, 128, 128);
const glowTex = new T.CanvasTexture(glowCanvas);
motes.material.map = glowTex;
motes.material.size = 5.5;
function haze(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  color: number,
  size: number,
  opacity: number,
) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: glowTex,
      color,
      opacity,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sprite.position.set(x, y, z);
  sprite.scale.set(size, size, 1);
  parent.add(sprite);
  return sprite;
}
const shore = group(ruins),
  glacier = group(ice);
for (let i = 0; i < 62; i++) {
  const a = (tau * i) / 62;
  const sx = Math.sin(a),
    sz = Math.cos(a);
  const r = 10.4 + rand() * 1.7;
  const wall = group(shore, r * sx, -1.65, r * sz);
  wall.rotation.y = a;
  const h = sz > 0.52 ? 1 + rand() : 2 + rand() * 2.2;
  for (let j = 0; j < h; j++) {
    box(
      wall,
      [0x475243, 0x35463c, 0x303d38][i % 3],
      0,
      j * 0.84,
      0,
      1.9,
      0.8,
      2.1,
    ).rotation.y = rand() * 0.16;
  }
  rock(wall, 0, 0.49, -1.2, 0.65 + rand(), 0x486454);
  const shard = group(glacier, sx * r, -1.84, sz * r);
  for (let j = 0; j < 3; j++) {
    const height = sz > 0.52 ? 1.8 : 2 + rand() * 3;
    const spike = mesh(
      shard,
      new T.CylinderGeometry(0.24, 1.7, height, 5),
      [0x1b394f, 0x214461, 0x326178][j],
      rand() * 1.8,
      height * 0.36,
      rand() * 1.9,
    );
    spike.rotation.z = sx * 0.38;
    spike.rotation.y = rand();
  }
}
for (let i = 0; i < 8; i++) {
  const a = ((i + 0.5) * tau) / 8,
    x = Math.sin(a) * 6.66,
    z = Math.cos(a) * 6.66;
  const p = group(shore, x, -1.4, z);
  p.rotation.y = a;
  for (let j = 0; j < 5; j++)
    box(
      p,
      j % 2 ? 0x4b4840 : 0x696253,
      0,
      0.24 + j * 0.45,
      0,
      j === 4 ? 1 : 0.75,
      0.42,
      j === 4 ? 1 : 0.75,
    );
  mesh(p, new T.CylinderGeometry(0.37, 0.2, 0.3, 8), 0x382316, 0, 2.42);
  const flame = mesh(
    ruins,
    new T.OctahedronGeometry(0.2),
    0xffbd42,
    x,
    1.33,
    z,
  );
  flame.scale.y = 1.93;
  flame.material.emissive.setHex(0xff9b1c);
  haze(ruins, x, 1.4, z, 0xffa020, 3, 0.8);
  const light = new T.PointLight(0xffb03d, 8, 5.8);
  light.position.set(x * 0.94, 1.55, z * 0.94);
  lamps.push(light);
  ruins.add(light);
  const cluster = group(glacier, x * 1.33, -0.77, z * 1.33);
  for (let j = 0; j < 4; j++)
    mesh(
      cluster,
      new T.ConeGeometry(0.29, 1.22 + rand(), 5),
      0x6bb2db,
      j * 0.25,
      0.57,
      0,
    ).rotation.z = (j - 2) * 0.24;
  haze(ice, x * 1.33, 0.45, z * 1.33, 0x38afff, 4, 0.52);
}
for (const pad of portals) {
  haze(pad, 0, 0.35, 0, 0x3affa8, 3.8, 0.67);
  const lamp = new T.PointLight(0x2cff9c, 4, 3.8);
  lamp.position.y = 0.9;
  pad.add(lamp);
}
haze(bomb, 0, 0.3, 0, 0xff3300, 2.2, 0.88);
for (let i = 0; i < 15; i++) {
  const x = i * 8;
  haze(factory, x, 1.86, -6.2, 0xff5726, 3, 0.76);
  mesh(
    factory,
    new T.CylinderGeometry(0.63, 0.63, 0.1, 10),
    0xff9612,
    x,
    1.8,
    -6.2,
  ).material.emissive.setHex(0xff5100);
}
for (const { x, kind, lane } of track) {
  if (kind === "bar")
    for (const z of [-3, -1, 1, 3])
      haze(factory, x, 0.85, z, 0xff3e1a, 2.7, 0.58);
  if (kind === "boost") haze(factory, x, 0.13, lane, 0x19ffec, 2.8, 0.5);
}
function bake(parent: T.Group) {
  const geometries: T.BufferGeometry[] = [];
  parent.updateMatrixWorld(true);
  parent.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    g.deleteAttribute("uv");
    const c = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < c.length; i += 3) o.material.color.toArray(c, i);
    g.setAttribute("color", new T.BufferAttribute(c, 3));
    geometries.push(g);
  });
  const geo = mergeGeometries(geometries);
  if (geo) {
    parent.clear();
    mesh(parent, geo, 0xffffff).material.vertexColors = true;
  }
}
bake(shore);
bake(glacier);

// Fractures embedded below the ice surface.
function iceMap() {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d")!;
  const frost = g.createRadialGradient(512, 512, 70, 512, 512, 512);
  frost.addColorStop(0, "#a5c9d6");
  frost.addColorStop(0.8, "#94bfce");
  frost.addColorStop(1, "#e1faff");
  g.fillStyle = frost;
  g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 180; i++) {
    const x = rand() * 1024,
      y = rand() * 1024,
      r = rand() * 145;
    const bloom = g.createRadialGradient(x, y, 0, x, y, r);
    bloom.addColorStop(0, i % 3 ? "#eeffff3b" : "#1f4e7338");
    bloom.addColorStop(1, "#84d1ef00");
    g.fillStyle = bloom;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function fracture(
    x: number,
    y: number,
    a: number,
    length: number,
    width: number,
  ) {
    for (let i = 0; i < length; i++) {
      const ang = a + (rand() - 0.5) * 1.1;
      const nx = x + Math.cos(ang) * (rand() * 26 + 17),
        ny = y + Math.sin(ang) * (rand() * 26 + 17);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(nx, ny);
      g.lineWidth = width * (1 - i / length) + 1;
      g.strokeStyle = "#e2ffffab";
      g.stroke();
      g.lineWidth *= 0.63;
      g.strokeStyle = "#366b8d95";
      g.stroke();
      if (width > 2 && rand() < 0.46)
        fracture(nx, ny, ang + (i % 2 ? 1 : -1), 3, 1);
      x = nx;
      y = ny;
    }
  }
  for (let i = 0; i < 23; i++) {
    const a = (tau * i) / 23;
    fracture(
      512 + Math.cos(a) * 515,
      512 + Math.sin(a) * 515,
      a + Math.PI,
      4 + rand() * 9,
      2 + rand() * 4,
    );
  }
  g.fillStyle = "#edffff49";
  for (let i = 0; i < 4000; i++)
    g.fillRect(rand() * 1024, rand() * 1024, rand() * 4, rand() * 3);
  return new T.CanvasTexture(c);
}
lake.material.map = iceMap();
lake.material.roughness = 0.51;
for (let i = 0; i < 7; i++) {
  const a = (tau * i) / 7;
  haze(ice, 9 * Math.sin(a), 0.28, 9 * Math.cos(a), 0x6ea9ef, 7, 0.28);
}
for (const { x, kind } of track)
  if (kind === "bar") {
    const halo = haze(factory, x, 0.87, 0, 0xff4610, 1, 0.43);
    halo.scale.set(1.7, 8, 1);
  }

import { cog, sawAngle, sawX } from "./rules";
const castle = group(scene),
  mill = group(scene),
  walls = group(castle),
  wood = group(mill);
function radial(i: number, n: number, r: number) {
  return { x: r * Math.sin((i * tau) / n), z: r * Math.cos((i * tau) / n) };
}
const tower = (id: number) => radial(id, 6, 7.45);
mesh(
  castle,
  new T.CylinderGeometry(6.42, 6.65, 1.7, 48),
  0xb9b9ba,
  0,
  -0.851,
).material.map = stoneMap;
box(wood, 0x382319, 0, -0.8, 0, 15.7, 1.52, 10.8);
for (const s of [-1, 1]) {
  for (let i = -5; i <= 5; i++) {
    const x = s * 8.15,
      z = i * 1.04;
    box(wood, 0x423022, x, -0.32, z, 0.51, 1.5, 0.49);
    for (let j = 0; j < 3; j++)
      mesh(
        wood,
        new T.CylinderGeometry(0.34, 0.34, 3.8, 9),
        j % 2 ? 0x794229 : 0x9a6636,
        x + s * (1 + j * 0.63),
        -0.12,
        z,
      ).rotation.x = 1.57;
  }
  box(wood, 0x51331f, 0, -0.03, s * 5.49, 15.9, 0.35, 0.23);
  for (let i = -7; i <= 7; i += 2) {
    box(wood, 0x2d2626, i, 0.03, s * 5.49, 0.18, 0.49, 0.3);
    box(wood, 0x624328, i, -0.74, s * 6.53, 1.85, 0.18, 2);
  }
}
for (let i = -10; i <= 10; i++) {
  const w = 15.65;
  box(
    wood,
    [0xa1673d, 0xbc8455, 0x935e38][(i + 12) % 3],
    0,
    -0.09,
    i * 0.51,
    w,
    0.18,
    0.49,
  );
  for (const k of [-1, 1])
    box(wood, 0x483a30, k * (w / 2 - 0.2), 0.01, i * 0.51, 0.061, 0.03, 0.063);
}
for (let i = 0; i < 48; i++) {
  const a = radial(i, 48, 6.43),
    p = group(walls, a.x, 0, a.z);
  p.rotation.y = (tau * i) / 48;
  box(p, 0x444450, 0, -0.52, 0, 0.83, 1.37, 0.48);
  if (i % 2 === 0) box(p, 0x696270, 0, 0.28, 0, 0.55, 0.44, 0.47);
  const { x, z } = radial(i, 48, 10 + rand() * 2);
  rock(walls, x, -1.6, z, 1.85, 0x42435a).scale.y = 1 + rand();
  const h = z > 4 ? 1.9 : 3 + rand() * 3;
  mesh(
    wood,
    new T.CylinderGeometry(0.19, 0.31, h, 6),
    0x583727,
    x,
    h * 0.5 - 1.5,
    z,
  );
  for (let j = 0; j < 3; j++)
    mesh(
      wood,
      new T.ConeGeometry(1.42 - 0.26 * j, h * 0.68, 7),
      [0x1e392c, 0x2d5237, 0x356544][j],
      x,
      h * (0.47 + j * 0.21) - 1.5,
      z,
    );

  if (i % 12 === 0) {
    a.x = i < 24 ? -7.8 : 7.8;
    a.z = i % 24 === 0 ? -5.37 : 5.37;
    const lamp = new T.PointLight(0xff9229, 9, 6);
    lamp.position.set(a.x, 1, a.z);
    mill.add(lamp);
    box(
      mill,
      0xffbb39,
      a.x,
      0.72,
      a.z,
      0.27,
      0.39,
      0.27,
    ).material.emissive.setHex(0xffab29);
    haze(mill, a.x, 0.72, a.z, 0xff9124, 2.8, 0.7);
  }
}
for (let i = 0; i < 6; i++) {
  const { x, z } = tower(i),
    p = group(walls, x, 0, z);
  p.rotation.y = (i * tau) / 6;
  mesh(p, new T.CylinderGeometry(1.14, 1.37, 2, 10), 0x494554, 0, -0.47);
  mesh(p, new T.CylinderGeometry(1.23, 1.24, 0.23, 10), 0x77717c, 0, 0.51);
  mesh(
    p,
    new T.CylinderGeometry(0.29, 0.43, 1.4, 10),
    0x322d37,
    0,
    1.04,
    -0.29,
  ).rotation.x = -1.05;
  for (const k of [-1, 1])
    box(p, 0x82421e, 0.38 * k, 0.83, 0, 0.16, 0.51, 0.73);
  haze(castle, x * scale, 1.27, z * scale, 0xff6611, 2.4, 0.74);
}
// Ochre valley around the fortress. The two timber approaches hang over a ravine.
box(walls,0x382a32,0,-3.45,0,85,1.3,85);
for(let i=0;i<32;i++){
  const a=i*2.39996,r=11+i%6*1.25;
  const x=r*Math.cos(a),z=r*Math.sin(a),h=z>6?1:1+i%6;
  mesh(walls,new T.CylinderGeometry(1.9,3.8,h+1,6),[0x884735,0x6a3841,0x9d573c][i%3],x,h/2-3,z);
  mesh(walls,new T.CylinderGeometry(1.85,1.92,.25,6),0xdb9851,x,h-2.42,z);
}
for(const side of [-1,1]){
  for(let i=0;i<11;i++)box(walls,0x603329,side*(6.55+i*.42),-.25,.35,.4,.32,2.1);
  for(let j=0;j<2;j++)box(walls,0x9e6940,side*8.7,-.02,j*2-.65,4.7,.22,.11);
}
// Autumn logging camp, tracks, sleeper ties and lumber stacks.
box(wood,0x3f4327,0,-1.62,0,65,1,65);
for(const side of [-1,1]){
  for(let i=-19;i<=19;i++){
    box(wood,0x5d3925,i*.58,-.91,side*7.9,.26,.26,1.72);
    if(i%3===0)rock(wood,i*.64,-1,side*(8.9+i%3*.33),.62,0xb96525);
  }
  for(const k of [-1,1])box(wood,0x88847b,0,-.7,side*7.9+k*.57,25,.2,.11);
}
bake(walls);
bake(wood);
const shells = Array.from({ length: 27 }, () => {
  const target = group(castle);
  const ring = mesh(
    target,
    new T.RingGeometry(1.43, 1.52, 48),
    0xff3011,
    0,
    0.03,
    0,
  );
  ring.rotation.x = -Math.PI / 2;
  ring.material.emissive.setHex(0xff2300);
  ring.castShadow = false;
  const disc = mesh(
    target,
    new T.CircleGeometry(1.43, 40),
    0xff2211,
    0,
    0.017,
    0,
  );
  disc.rotation.x = -Math.PI / 2;
  disc.material.transparent = true;
  disc.material.emissive.setHex(0xff2100);
  disc.castShadow = false;
  const ball = group(castle);
  mesh(ball, new T.IcosahedronGeometry(0.25, 1), 0x141322);
  haze(ball, 0, 0.1, 0, 0xff6712, 1.6, 0.85);
  return { target, disc, ball };
});
const rotor = group(mill, 0, 0.33, 0);
box(rotor, 0x3c393c, 0, 0, 0, 12.42, 0.22, 0.21);
box(rotor, 0xff5634, 0, 0.13, 0, 12.44, 0.05, 0.083).material.emissive.setHex(
  0xff3011,
);
const blades = Array.from({ length: 10 }, (_, i) => {
  const wheel = group(rotor);
  mesh(wheel, new T.CylinderGeometry(0.47, 0.47, 0.12, 16), 0xacb4be, 0, 0.06);
  mesh(wheel, new T.CylinderGeometry(0.2, 0.2, 0.24, 10), 0x453731, 0, 0.07);
  for (let j = 0; j < 10; j++) {
    const a = (j * tau) / 10;
    box(
      wheel,
      0xd1dde0,
      0.45 * Math.sin(a),
      0.06,
      0.45 * Math.cos(a),
      0.18,
      0.08,
      0.23,
    ).rotation.y = a + 0.47;
  }
  bake(wheel);
  wheel.position.x = (i - 4.5) * 1.24;
  return wheel;
});
const prizes = Array.from({ length: 4 }, () => {
  const p = group(mill);
  mesh(
    p,
    new T.TorusGeometry(0.24, 0.084, 6, 12),
    0xffca21,
  ).material.emissive.setHex(0xb76000);
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8;
    box(
      p,
      0xffd21d,
      0.316 * Math.sin(a),
      0.316 * Math.cos(a),
      0,
      0.12,
      0.13,
      0.14,
    ).rotation.z = -a;
  }
  haze(p, 0, 0, 0, 0xffc122, 1.6, 0.92);
  return p;
});
function special(m?: Match) {
  castle.visible = m?.game === "castle";
  if (castle.visible && m) castle.scale.set(m.shared.space, 1, m.shared.space);
  mill.visible = m?.game === "mill";
  if (!m) return;
  if (castle.visible)
    shells.forEach(({ target, disc, ball }, i) => {
      const shot = m.shots[i];
      target.visible = ball.visible = !!shot && m.phase === "play";
      if (!shot) return;
      const origin = tower(shot.gun),
        p = { x: origin.x * scale, z: origin.z * scale },
        t = 1 - shot.eta / 1.55;
      const x = shot.x / m.shared.space, z = shot.z / m.shared.space;
      target.scale.set(1 / m.shared.space, 1, 1 / m.shared.space);
      target.position.set(x, 0, z);
      disc.material.opacity = 0.1 + 0.46 * t * t;
      ball.position.set(
        p.x + (x - p.x) * t,
        1.36 * (1 - t) + 3.35 * Math.sin(t * Math.PI) + 0.2,
        p.z + (z - p.z) * t,
      );
    });
  if (mill.visible) {
    const t = m.phase === "play" ? m.elapsed : 0;
    rotor.position.x = sawX(t) / scale;
    rotor.rotation.y = -sawAngle(t);
    blades.forEach((w) => (w.rotation.y = t * 8));
    prizes.forEach((p, i) => {
      p.visible = i < m.coins.length;
      if (!p.visible) return;
      const a = cog(m.coins[i]);
      p.position.set(
        a.x / scale,
        0.65 + 0.12 * Math.sin(5 * t + i),
        a.z / scale,
      );
      p.rotation.set(-0.6, t * 2, 0);
    });
  }
}
import { scale, field, pillars, beachDecks, light, crypt, ripple } from "./rules";
castle.children.forEach((o) => {
  if (o === walls || o instanceof T.Mesh) o.scale.set(scale, 1, scale);
});
mill.scale.set(scale, 1, scale);
prizes.forEach((p) => p.scale.set(1 / scale, 1, 1 / scale));
const cover = group(scene);
for (const [x, z] of pillars) {
  mesh(
    cover,
    new T.CylinderGeometry(0.8, 0.87, 1.43, 10),
    0x534f46,
    x,
    0.715,
    z,
  );
  for (const y of [0.15, 0.98, 1.42])
    mesh(
      cover,
      new T.CylinderGeometry(0.88, 0.88, 0.13, 10),
      0x967144,
      x,
      y,
      z,
    );
  for (let i = 0; i < 6; i++)
    box(
      cover,
      0x897761,
      x + 0.71 * Math.sin((i * tau) / 6),
      1.58,
      z + 0.71 * Math.cos((i * tau) / 6),
      0.32,
      0.25,
      0.32,
    );
}
const rampAngle = Math.atan2(1.86, 2.4);
for (const { x, z, rampDir } of beachDecks) {
  // Elevated 2nd-floor wooden deck
  box(cover, 0x7d5736, x, 1.72, z, 2.8, 0.28, 2.6);
  box(cover, 0x9e7144, x, 1.87, z, 2.62, 0.04, 2.42);
  // Corner support posts
  for (const dx of [-1.2, 1.2])
    for (const dz of [-1.1, 1.1])
      box(cover, 0x4c3522, x + dx, 0.86, z + dz, 0.22, 1.72, 0.22);
  // Sloped ramp up to the 2nd floor
  const ramp = box(cover, 0x875f39, x + rampDir * 2.6, 0.85, z, 3.04, 0.22, 1.7);
  ramp.rotation.z = -rampDir * rampAngle;
}
bake(cover);
const dusk = new T.Color(0x485163),
  mist = new T.Fog(0x485163, 14, 39);
const podium = group(scene);
const spot = new T.PointLight(0xffda92, 32, 12);
spot.position.set(-2.5, 4, 3);
podium.add(spot);
for (const x of [-5.45, 0.76]) {
  for (let i = 0; i < 4; i++)
    mesh(
      podium,
      new T.CylinderGeometry(0.13, 0.21, 0.56, 8),
      i % 2 ? 0x976438 : 0x453031,
      x,
      0.28 + i * 0.56,
      -1.45,
    );
  mesh(
    podium,
    new T.OctahedronGeometry(0.23),
    0xffb647,
    x,
    2.4,
    -1.45,
  ).material.emissive.setHex(0xff7c18);
  haze(podium, x, 2.4, -1.45, 0xff8822, 2.7, 0.88);
}
export const stands = [0, 1, 2].map((i) => {
  const stand = group(podium, [-2.35, -4.24, -0.46][i], 0, 0);
  const color = [0xf1ad37, 0xacc7dd, 0xcb7548][i];
  box(stand, 0x302a31, 0, 0.49, 0, 1.76, 0.98, 1.8);
  box(stand, color, 0, 0.96, 0, 1.8, 0.08, 1.84);
  for (let j = 0; j <= i; j++)
    box(stand, color, (j - i / 2) * 0.21, 0.55, 0.92, 0.09, 0.38, 0.04);
  return stand;
});
const trial = group(scene),
  docks = group(trial),
  cryptFloor = group(trial);
const deck = mesh(
  docks,
  new T.CylinderGeometry(field, field + 0.3, 1.4, 64),
  0x445363,
  0,
  -0.72,
);
deck.material.map = stoneMap;
const rim = group(trial);
const woods = group(trial),
  spires = group(trial),
  stones = group(trial);
for (let i = 0; i < 48; i++) {
  const a = (tau * i) / 48,
    r = 11 + rand() * 3,
    x = r * Math.sin(a),
    z = r * Math.cos(a);
  const h = (z > 3 ? 0.28 : 1) * (2.2 + rand() * 4);
  for (let j = 0; j < 3; j++)
    mesh(
      woods,
      new T.ConeGeometry(1.6 - 0.32 * j, h * 0.73, 7),
      [0x0d2923, 0x15382c, 0x285144][j],
      x,
      h * (0.12 + j * 0.23) - 0.36,
      z,
    );
  mesh(woods, new T.CylinderGeometry(0.23, 0.36, 2, 7), 0x241e1b, x, -0.6, z);
  mesh(
    spires,
    new T.CylinderGeometry(0.62, 0.85, h, 6),
    i % 2 ? 0x304360 : 0x273446,
    x,
    h / 2 - 1.42,
    z,
  );
  mesh(
    spires,
    new T.CylinderGeometry(0.64, 0.64, 0.12, 6),
    0x66ccdb,
    x,
    h - 1.58,
    z,
  );
  box(stones, 0x473b45, x, h / 2 - 1.4, z, 1.66, h, 1.5).rotation.y = a;
  box(stones, 0x89694e, x, h - 1.4, z, 1.74, 0.22, 1.62).rotation.y = a;
}
box(woods,0x142920,0,-1.38,0,80,1.2,80);
for(let i=0;i<120;i++){
  const a=i*2.4,r=9.95+i%9*.84;
  const x=r*Math.sin(a),z=r*Math.cos(a);
  rock(woods,x,-.56,z,.55+i%5*.25,[0x385528,0x1d4638,0x576a36][i%3]);
  mesh(woods,new T.OctahedronGeometry(.15+i%3*.07),0xffbd68,x,.28,z);
}
for (const g of [woods, spires, stones]) bake(g);
const foundry=group(trial);
const [rx,rz]=reactor;
box(foundry,0x100e23,0,-2.8,0,90,1,90);
box(foundry,0x161b31,0,-.53,0,rx*2+1,1,rz*2+1);
for(let i=-6;i<=6;i++)for(let j=-4;j<=4;j++){
  const x=i*1.74,z=j*1.8;
  box(foundry,(i+j)%2?0x374561:0x303b54,x,-.12,z,1.71,.24,1.76);
  box(foundry,0x75b9bc,x-.7,.005,z-.73,.12,.02,.08);
}
for(const side of [-1,1]){
  for(let j=-3;j<=3;j++){
    const x=side*12.65,z=j*3.1;
    mesh(foundry,new T.CylinderGeometry(1.04,1.3,3.5,8),0x212134,x,.05,z);
    for(const k of [0,1])mesh(foundry,new T.CylinderGeometry(1.1,1.1,.19,8),0x55e6e9,x,1.64-k*.44,z);
    mesh(foundry,new T.OctahedronGeometry(.76),0x87faff,x,2.45,z).scale.y=1.55;
  }
  box(foundry,0x48f5d6,0,.03,side*(rz+.31),rx*2+.8,.08,.14);
  box(foundry,0x48f5d6,side*(rx+.31),.03,0,.14,.08,rz*2+.7);
  for(let i=-7;i<=7;i++){
    const h=side<0?2+i*i%5:.6;
    box(foundry,0x343055,i*1.76,h/2-1.6,side*10,1.55,h+1,2.4);
    box(foundry,0x70ccda,i*1.76,h-1,side*10,1.5,.1,2.25);
  }
}
bake(foundry);
for (let i = 0; i < 32; i++) {
  const a = (i * tau) / 32,
    p = group(rim, 9.42 * Math.sin(a), 0, 9.42 * Math.cos(a));
  p.rotation.y = a;
  box(p, 0x302f3c, 0, -0.72, 0, 1.82, 1.42, 0.84);
  box(p, 0x93724d, 0, 0.015, 0, 1.8, 0.09, 0.88);
  if (i % 2 === 0) {
    const h = Math.cos(a) > 0.3 ? 0.45 : 1.55;
    mesh(p, new T.CylinderGeometry(0.28, 0.48, h, 6), 0x44404c, 0, h / 2);
    mesh(p, new T.OctahedronGeometry(0.245), 0xffbd5a, 0, h + 0.19);
    haze(woods, p.position.x, h + 0.22, p.position.z, 0xff9834, 2, 0.56);
  }
}
bake(rim);
function band(
  parent: T.Group,
  r: number,
  width: number,
  color: number,
  opacity = 1,
) {
  const o = mesh(parent, new T.RingGeometry(r - width, r, 96), color, 0, 0.055);
  o.rotation.x = -Math.PI / 2;
  o.castShadow = false;
  o.material.emissive.setHex(color);
  o.material.transparent = true;
  o.material.opacity = opacity;
  o.material.depthWrite = false;
  return o;
}
const sanctuary = group(trial),
  surge = group(trial);
band(sanctuary, 1, 0.028, 0xffdb79);
band(sanctuary, 0.97, 0.97, 0xffcc66, 0.19);
const shaft = mesh(
  sanctuary,
  new T.CylinderGeometry(0.07, 1, 9, 48, 1, true),
  0xffe6aa,
  0,
  4.5,
);
shaft.material.transparent = true;
shaft.material.opacity = 0.09;
shaft.material.depthWrite = false;
shaft.castShadow = false;
const lamp = new T.PointLight(0xffc777, 28, 8);
sanctuary.add(lamp);
lamp.position.y = 2.6;
for (let i = 1; i <= 5; i++) band(docks, i * 1.77, 0.028, 0x88969c, 0.4);
const waveBand = band(surge, 1, 0.04, 0xff5020);
const warning = band(surge, 0.55, 0.16, 0xffcc49);
haze(surge, 0, 0.25, 0, 0xff5322, 3, 0.8);
function trials(m?: Match) {
  trial.visible = !!m && ["beacon", "pulse"].includes(m.game);
  if (!trial.visible || !m) return;
  const t = m.phase === "play" ? m.elapsed : 0;
  for (const part of [docks, rim, woods, spires, foundry]) part.scale.set(m.shared.space, 1, m.shared.space);
  cryptFloor.visible = m.game === "vault";
  foundry.visible=m.game==="pulse";
  docks.visible=rim.visible=!foundry.visible;
  sanctuary.visible = m.game === "beacon";
  surge.visible = m.game === "pulse";
  woods.visible = sanctuary.visible;
  stones.visible = cryptFloor.visible;
  spires.visible = false;
  deck.material.color.setHex(surge.visible ? 0x536589 : 0x3e6657);
  if (sanctuary.visible) {
    const l = light(t, m.shared.space);
    sanctuary.position.set(l.x, 0, l.z);
    sanctuary.scale.set(l.r, 1, l.r);
  }
  if (surge.visible) {
    const w = ripple(t);
    surge.position.set(w.x, 0, w.z);
    warning.visible = w.r < 0;
    waveBand.visible = w.r >= 0;
    const r = Math.max(0.01, w.r);
    // Keep the crest readable even just after emission.
    waveBand.scale.setScalar(r);
    warning.scale.setScalar(1 + 0.22 * Math.sin(16 * t));
  }
}
// Merge only siblings that share a rigid transform; joints and dyes stay independent.
export function batchRigid(parent: T.Group, keep: T.Object3D[] = []) {
  const parts = parent.children.filter(
    (o): o is T.Mesh<T.BufferGeometry, T.MeshStandardMaterial> =>
      o instanceof T.Mesh &&
      !(o instanceof T.InstancedMesh) &&
      o.material instanceof T.MeshStandardMaterial &&
      !keep.includes(o),
  );
  if (parts.length < 2) return;
  const geos = parts.map((o) => {
    o.updateMatrix();
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrix);
    g.deleteAttribute("uv");
    const a = new Float32Array(g.attributes.position.count * 3);
    const color = o.material.color.clone();
    color.add(
      o.material.emissive
        .clone()
        .multiplyScalar(0.58 * o.material.emissiveIntensity),
    );
    for (let j = 0; j < a.length; j += 3) color.toArray(a, j);
    g.setAttribute("color", new T.BufferAttribute(a, 3));
    return g;
  });
  const merged = mergeGeometries(geos);
  for (const g of geos) g.dispose();
  if (!merged) return;
  for (const o of parts) {
    parent.remove(o);
    if (o.geometry !== sphere) o.geometry.dispose();
    o.material.dispose();
  }
  const item = mesh(parent, merged, 0xffffff);
  item.material.vertexColors = true;
  return item;
}
