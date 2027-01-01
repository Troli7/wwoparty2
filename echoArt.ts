import * as T from "three";
import { batchRigid, box, camera, group, mesh, sky, sun } from "./world";
import { type Frame, skybox, view } from "./venues";
import { roll } from "./festival";
import { placeModel } from "./partyModels";
import { echoCover, echoEye, echoHeight, echoReload, echoState } from "./echo";

const tau = Math.PI * 2;
const brass = 0xb6824c, bronze = 0x704042, gold = 0xffc15e;
const slate = 0x273652, basalt = 0x131b33, jade = 0x46fbea;
const polar = (a: number, r: number) => [r * Math.sin(a), r * Math.cos(a)] as const;
const rnd = (n: number) => roll(127, n);
const clamp = (x: number) => Math.min(1, Math.max(0, x));

// Bake the fixed architecture and the self-lit inlays separately.
function bake(g: T.Group, luminous = false) {
  g.updateWorldMatrix(true, true);
  const items: T.Mesh[] = [];
  g.traverse(o => { if (o instanceof T.Mesh) items.push(o); });
  for (const o of items) if (o.parent !== g) g.attach(o);
  for (const o of [...g.children]) if (o instanceof T.Group) g.remove(o);
  const merged = batchRigid(g);
  if (!merged) return;
  merged.castShadow = false;
  if (luminous) {
    merged.material.dispose();
    const lit = new T.Mesh(merged.geometry, new T.MeshBasicMaterial({ vertexColors: true }));
    g.remove(merged);
    g.add(lit);
  }
}
function disc(g: T.Group, color: number, r: number, y: number, h: number, n = 48) {
  return mesh(g, new T.CylinderGeometry(r, r, h, n), color, 0, y, 0);
}
function ring(g: T.Group, color: number, r: number, w: number, y: number, start = 0, length = tau) {
  const geo = new T.RingGeometry(r - w, r, Math.max(3, Math.ceil(96 * length / tau)), 1, start, length);
  const o = mesh(g, geo, color, 0, y, 0);
  o.rotation.x = -Math.PI / 2;
  return o;
}
function diamond(g: T.Group, color: number, x: number, y: number, z: number, r: number) {
  const o = mesh(g, new T.OctahedronGeometry(r), color, x, y, z);
  o.scale.y = 1.65;
  return o;
}
function spoke(g: T.Group, a: number, r: number) {
  const [x, z] = polar(a, r);
  const o = group(g, x, 0, z);
  o.rotation.y = a;
  return o;
}
function dial(g: T.Group, lit: T.Group) {
  disc(g, 0x0b1120, 14.45, -0.23, 0.4, 96);
  const tiles = [0x27364b, 0x233349, 0x2a3950, 0x28354d, 0x203046];
  for (let j = 0; j < 9; j++) {
    const n = (j + 1) * 6, arc = tau / n;
    for (let i = 0; i < n; i++) {
      const c = tiles[Math.floor(rnd(j * 100 + i) * tiles.length)];
      ring(g, c, (j + 1) * 1.59, 1.568, 0, arc * (i + 0.5 * (j % 2)), arc * 0.985);
    }
  }
  for (const r of [1.64, 4.28, 8.85, 13.84]) {
    ring(g, brass, r, 0.045, 0.009);
    ring(g, bronze, r + 0.13, 0.065, 0.008);
  }
  for (let i = 0; i < 96; i++) {
    const a = i * tau / 96, major = i % 8 === 0;
    const mark = spoke(i % 4 ? g : lit, a, 4.01);
    box(mark, i % 4 ? brass : 0x46a9bd, 0, 0.009, 0, major ? 0.1 : 0.038, 0.01, major ? 0.44 : 0.14);
    if (!major) continue;
    const point = spoke(g, a, 1.73);
    for (const sign of [-1, 1]) {
      box(point, brass, sign * 0.16, 0.013, 0, 0.055, 0.012, 2.45).rotation.y = -sign * 0.13;
    }
    ring(lit, 0x26718a, 8.81, 0.045, 0.011, a + 0.05, 0.42);
  }
  disc(g, bronze, 0.62, 0.012, 0.02, 12);
  ring(lit, jade, 0.44, 0.048, 0.027);
  for (let i = -2; i <= 2; i++)
    box(lit, jade, i * 0.102, 0.03, 0, 0.044, 0.01, 0.52 - Math.abs(i) * 0.14);
}

// The arena is an abandoned belfry. Tall pipes and colored glass alternate
// behind twelve stone arches. Everything below the rim is outside play.
function belfry(g: T.Group, lit: T.Group) {
  disc(g, 0x101e33, 36, -1.28, 0.2);
  for (let i = 0; i < 12; i++) {
    const a = i * tau / 12;
    const pier = spoke(g, a, 16.7), lamp = spoke(lit, a, 16.7);
    box(pier, basalt, 0, 3.8, 0, 2.36, 10.1, 2.45);
    box(pier, slate, 0, 4.2, -1.29, 1.52, 8.3, 0.44);
    for (const y of [0.24, 1.05, 5.52, 8.26]) {
      box(pier, 0x394662, 0, y, 0, 2.75, 0.38, 3.18);
      box(pier, brass, 0, y + 0.22, 0, 2.74, 0.08, 3.16);
    }
    mesh(pier, new T.ConeGeometry(1.86, 4.2, 4), 0x263855, 0, 10.96).rotation.y = Math.PI / 4;
    for (const side of [-1, 1]) {
      box(pier, 0x415575, side * 0.95, 3.1, -1.27, 0.28, 4.68, 0.39);
      box(pier, brass, side * 0.95, 3.1, -1.5, 0.056, 4.68, 0.07);
      box(pier, slate, side * 2.18, 6.58, -0.52, 4.96, 0.94, 1.45).rotation.z = side * 0.58;
      box(pier, brass, side * 2.28, 6.26, -1.28, 4.64, 0.083, 0.1).rotation.z = side * 0.58;
      box(lamp, 0x58a5bb, side * 0.53, 3.65, -1.53, 0.052, 3.14, 0.045);
    }
    const hue = i % 3 ? 0x63e4eb : gold;
    for (let k = 0; k < 2; k++) {
      const dial = mesh(k ? lamp : pier, new T.TorusGeometry(0.73 - k * 0.17, k ? 0.026 : 0.095, 5, 12),
        k ? hue : brass, 0, 3.52, -1.59);
      dial.rotation.z = Math.PI / 12;
    }
    diamond(lamp, hue, 0, 3.52, -1.61, 0.23);
    const alcove = spoke(g, a + tau / 24, 18.55), window = spoke(lit, a + tau / 24, 18.55);
    box(alcove, 0x111730, 0, 4.1, 0.74, 9.8, 11, 0.85);
    for (let k = -4; k <= 4; k++) {
      const h = 7.6 - Math.abs(k) * 0.89;
      if (i % 2) {
        mesh(alcove, new T.CylinderGeometry(0.34, 0.34, h, 8), k % 2 ? brass : bronze, k * 0.83, h * 0.5, 0);
        box(window, 0xff9859, k * 0.83, h - 0.58, -0.35, 0.24, 0.15, 0.08);
      } else {
        box(window, k % 2 ? 0x254285 : 0x236392, k * 0.8, h / 2, 0.12, 0.67, h, 0.26);
        for (const y of [1.75, 3.32, 4.89])
          if (y < h - 0.2) diamond(window, k % 2 ? 0x6589ca : 0x48b4be, k * 0.8, y, -0.08, 0.27);
      }
    }
    for (let k = 0; k < 8; k++) {
      const r = 0.36 + rnd(i * 19 + k);
      const rock = mesh(alcove, new T.DodecahedronGeometry(r), slate);
      rock.position.set(1.1 * k - 3.8, -0.48, -1.9);
      rock.rotation.z = k;
    }
  }
}

function shrine(root: T.Group, c: typeof echoCover[number]) {
  const parent = group(root, c.x, 0, c.z), g = group(parent), lit = group(parent);
  const w = Math.max(c.w, c.d), d = Math.min(c.w, c.d), h = c.h;
  if (c.w < c.d) parent.rotation.y = Math.PI / 2;
  box(g, basalt, 0, h * 0.5, 0, 2 * w - 0.08, h - 0.1, 2 * d - 0.08);
  for (const y of [0.12, h - 0.12]) {
    box(g, 0x455572, 0, y, 0, 2 * w, 0.24, 2 * d);
    box(g, brass, 0, y + (y < 0.5 ? 0.13 : -0.13), 0, 2 * w, 0.046, 2 * d);
  }
  for (let i = 0; i < 4; i++) {
    const hw = i % 2 ? d : w, hz = i % 2 ? w : d;
    const face = spoke(g, i * tau / 4, hz - 0.04);
    const inlay = spoke(lit, i * tau / 4, hz);
    const mid = h * 0.5, r = Math.min(0.44, h * 0.17);
    box(face, slate, 0, mid, 0, hw * 2 - 0.23, h - 0.66, 0.042);
    for (const sign of [-1, 1]) {
      box(face, brass, sign * (hw - 0.14), mid, 0.01, 0.055, h - 0.55, 0.064);
      if (hw > 1) {
        for (let k = 0; k < 5; k++) {
          const y = 0.38 + 0.92 * Math.abs(Math.cos(k + 1));
          box(face, basalt, sign * (0.72 + k * 0.24), mid, 0.037, 0.16, y + 0.12, 0.07);
          box(inlay, 0x30828b, sign * (0.72 + k * 0.24), mid, 0.045, 0.06, y, 0.034);
        }
      }
    }
    const seal = mesh(face, new T.TorusGeometry(r, 0.049, 4, 8), brass, 0, mid, 0.041);
    seal.rotation.z = Math.PI / 8;
    diamond(inlay, h > 2.5 ? gold : jade, 0, mid, 0.058, r * 0.42);
    box(inlay, 0x49b8cb, 0, h - 0.11, 0.007, hw * 1.53, 0.024, 0.02);
  }
  bake(g);
  bake(lit, true);
  return parent;
}

function bell(root: T.Group) {
  const pivot = group(root, 0, 7.3, 0), g = group(pivot), lit = group(pivot);
  // Revolved, flared bronze lip and clapper.
  const profile = [[0.08, 0.65], [0.47, 0.6], [0.74, 0.28], [0.87, -0.6],
    [1.06, -1.03], [1.33, -1.24], [1.33, -1.36], [1.13, -1.36], [0.67, -0.74], [0.02, -0.26]];
  mesh(g, new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 16), 0xb9692e);
  disc(g, brass, 0.083, 0.48, 4.12, 8);
  disc(g, brass, 0.98, -0.75, 0.12, 16);
  disc(lit, gold, 1.34, -1.29, 0.041, 16);
  diamond(lit, gold, 0, -1.73, 0, 0.28);
  for (let k = 0; k < 3; k++) {
    const halo = mesh(g, new T.TorusGeometry(2.15 + k * 0.56, 0.065, 6, 48), brass);
    halo.rotation.set(Math.PI / 2, (k - 1) * 0.38, 0);
  }
  for (let i = 0; i < 12; i++) {
    const [x, z] = polar(i * tau / 12, 2.7);
    box(g, bronze, x, -0.51, z, 0.033, 1, 0.033);
    diamond(lit, jade, x, -1.1, z, 0.12);
  }
  bake(g);
  bake(lit, true);
  return pivot;
}

function crossbow(root: T.Group) {
  // A small camera-relative rig keeps the limbs on the near side of cover.
  const hand = group(root), grip = group(hand), fallback = group(grip);
  hand.scale.setScalar(0.37);
  const model = placeModel(grip, "crossbow", 0.76);
  const wood = 0x8e452a, leather = 0x422235;
  box(fallback, wood, 0, 0.105, 0, 0.112, 0.105, 0.71);
  box(fallback, basalt, 0, 0.161, 0, 0.083, 0.016, 0.66);
  for (const z of [-0.28, 0.03, 0.23]) box(fallback, brass, 0, 0.11, z, 0.124, 0.114, 0.045);
  for (const side of [-1, 1]) {
    box(fallback, brass, side * 0.17, 0.141, -0.22, 0.37, 0.061, 0.061).rotation.y = -side * 0.24;
    box(fallback, wood, side * 0.33, 0.14, -0.13, 0.154, 0.05, 0.04).rotation.y = -side * 0.72;
    box(fallback, 0xffe6bd, side * 0.182, 0.155, 0.051, 0.462, 0.008, 0.008).rotation.y = side * 0.64;
    box(fallback, brass, side * 0.045, 0.189, 0.12, 0.023, 0.088, 0.028);
    box(fallback, jade, side * 0.045, 0.232, 0.12, 0.019, 0.015, 0.025);
  }
  bake(fallback);
  const loaded = group(fallback);
  box(loaded, 0xe9a357, 0, 0.18, -0.093, 0.019, 0.018, 0.57);
  diamond(loaded, jade, 0, 0.18, -0.387, 0.029).rotation.x = Math.PI / 2;
  const glove = group(grip);
  box(glove, leather, 0.036, 0.02, 0.14, 0.145, 0.137, 0.146).rotation.x = -0.4;
  for (let i = 0; i < 3; i++)
    box(glove, 0x99553c, -0.03, 0.05, 0.09 + i * 0.041, 0.108, 0.058, 0.035).rotation.z = 0.29;
  box(glove, 0x253d58, 0.115, -0.066, 0.257, 0.18, 0.19, 0.32).rotation.set(0.6, 0.45, 0);
  box(glove, brass, 0.084, -0.036, 0.19, 0.19, 0.2, 0.046).rotation.set(0.6, 0.45, 0);
  bake(glove);
  const decoy = group(hand);
  mesh(decoy, new T.IcosahedronGeometry(0.073), 0x8992a4);
  const flash = mesh(hand, new T.OctahedronGeometry(0.045), gold);
  flash.material.emissive.setHex(gold);
  flash.position.set(0.077, -0.133, -0.91);
  let equipped = false;
  return (p: Parameters<Frame>[2], t: number) => {
    hand.visible = !!p.sim && !p.out && !p.spectator;
    if (!hand.visible) return;
    if (!equipped && model.userData.loaded) {
      equipped = true;
      fallback.visible = false;
      model.traverse(o => { o.castShadow = o.receiveShadow = false; });
    }
    const s = p.sim!, elapsed = echoReload - s.delay;
    const recoil = clamp(1 - elapsed / 0.18);
    const reload = Math.sin(Math.PI * clamp((elapsed - 0.11) / 1.14));
    const toss = Math.sin(Math.PI * s.clock * 2);
    hand.position.copy(camera.position);
    hand.quaternion.copy(camera.quaternion);
    grip.position.set(0.183 + 0.014 * Math.sin(s.progress * 2.8), -0.346 - 0.086 * reload
      + 0.01 * Math.cos(s.progress * 5.6) + Math.sin(t * 2.4) * 0.005, -0.65 + 0.065 * recoil);
    grip.rotation.set(0.052 + 0.17 * recoil - 0.37 * reload, 0.21, -0.09 - 0.4 * reload - 0.26 * toss);
    loaded.visible = s.delay < 0.25;
    flash.visible = elapsed < 0.09;
    decoy.visible = s.clock > 0.26;
    decoy.position.set(-0.2, -0.41 + 0.31 * toss, -0.43 - 0.53 * toss);
    decoy.rotation.x = s.clock * 12;
  };
}

function atmosphere(root: T.Group) {
  const size = 64, rgba = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const r = Math.hypot((i % size) - 31.5, Math.floor(i / size) - 31.5) / 32;
    rgba.set([255, 255, 255, 255 * clamp(1 - r) ** 2.8], 4 * i);
  }
  const tex = new T.DataTexture(rgba, size, size);
  tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  const halo = (x: number, y: number, z: number, color: number, r: number) => {
    const o = new T.Sprite(new T.SpriteMaterial({
      map: tex, color, transparent: true, opacity: 0.53, depthWrite: false, blending: T.AdditiveBlending,
    }));
    root.add(o);
    o.position.set(x, y, z);
    o.scale.setScalar(r);
  };
  for (let i = 0; i < 12; i++) {
    const [x, z] = polar(i * tau / 12, 14.81);
    halo(x, 3.52, z, i % 3 ? 0x55dfff : gold, 4.7);
  }
  halo(0, 5.52, 0, gold, 4);
  const pos = new Float32Array(400 * 3);
  for (let i = 0; i < pos.length; i += 3) {
    const [x, z] = polar(rnd(i) * tau, Math.sqrt(rnd(i + 1)) * 14);
    pos.set([x, rnd(i + 2) * 10, z], i);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(pos, 3));
  // A soft texture keeps nearby motes from turning into opaque squares.
  const flecks = new T.Points(geo, new T.PointsMaterial({
    size: 0.133, map: tex, color: 0x96fff5, opacity: 0.86, transparent: true, depthWrite: false,
  }));
  root.add(flecks);
  return { flecks, tex };
}

// Colored pools of light sit beneath the seals. Use instancing to keep
// their cost independent of the number of cover pieces.
function reflections(root: T.Group, walls: T.Group[], tex: T.Texture) {
  const sources = echoCover.flatMap((c, i) => [0, 1, 2, 3].map(j => {
    const a = j * Math.PI / 2;
    const [dx, dz] = polar(a, (j % 2 ? c.w : c.d) + 0.25);
    return { i, x: c.x + dx, z: c.z + dz, y: c.h / 2, a, color: c.h > 2.5 ? gold : jade };
  }));
  const pools = new T.InstancedMesh(new T.PlaneGeometry(), new T.MeshBasicMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, map: tex,
  }), sources.length * 2);
  pools.frustumCulled = false;
  root.add(pools);
  const o = new T.Object3D(), color = new T.Color();
  return (t: number, sudden: boolean) => {
    pools.visible = !sudden;
    if (sudden) return;
    let n = 0;
    for (const { i, x, z, y, a, color: tint } of sources) {
      const h = walls[i].position.y + y;
      if (h <= 0.01) continue;
      color.setHex(tint).multiplyScalar((0.39 + 0.06 * Math.sin(2.4 * t + i)) * clamp(h / y));
      o.position.set(x, h, z);
      o.rotation.set(0, a, 0);
      o.scale.set(2.6, 2.6, 1);
      o.updateMatrix();
      pools.setMatrixAt(n, o.matrix);
      pools.setColorAt(n++, color);
      o.position.y = 0.032;
      o.rotation.set(-Math.PI / 2, 0, a);
      o.scale.set(3.2, 3.9, 1);
      o.updateMatrix();
      pools.setMatrixAt(n, o.matrix);
      pools.setColorAt(n++, color.multiplyScalar(0.27));
    }
    pools.count = n;
    pools.instanceMatrix.needsUpdate = true;
    if (pools.instanceColor) pools.instanceColor.needsUpdate = true;
  };
}

function effects(root: T.Group) {
  // Pool the expanding rings, directional sound cues and bolt streaks.
  function pool(geo: T.BufferGeometry, count: number, depthTest: boolean) {
    const material = new T.MeshBasicMaterial({
      transparent: true, blending: T.AdditiveBlending, depthWrite: false,
      depthTest, side: T.DoubleSide, fog: false, forceSinglePass: true,
    });
    const batch = new T.InstancedMesh(geo, material, count);
    batch.frustumCulled = false;
    batch.renderOrder = depthTest ? 2 : 4;
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(batch);
    const color = new T.Color(), obj = new T.Object3D();
    let n = 0;
    return {
      obj,
      push(c: number, intensity: number) {
        if (n >= count) return;
        obj.updateMatrix();
        batch.setMatrixAt(n, obj.matrix);
        batch.setColorAt(n++, color.setHex(c).multiplyScalar(intensity));
      },
      flush() {
        batch.count = n;
        batch.instanceMatrix.needsUpdate = true;
        if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
        n = 0;
      },
    };
  }
  const rings = pool(new T.RingGeometry(0.963, 1, 48), 150, false);
  const traces = pool(new T.BoxGeometry(), 16, true);
  const cues = pool(new T.RingGeometry(0.947, 1, 14, 1, -0.105, 0.21), 64, false);
  const delta = new T.Vector3(), axis = new T.Vector3(0, 0, 1), to = new T.Vector3();
  const edge = group(root), boundary = group(edge);
  ring(boundary, jade, 1, 0.009, 0.035);
  ring(boundary, 0x257482, 0.983, 0.003, 0.031);
  for (let i = 0; i < 64; i++) {
    const g = spoke(boundary, i * tau / 64, 1);
    box(g, jade, 0, 0.095, 0, 0.007, i % 4 ? 0.15 : 0.32, 0.004);
  }
  bake(boundary, true);
  const curtain = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 96, 1, true),
    new T.MeshBasicMaterial({ color: jade, side: T.DoubleSide, opacity: 0.085,
      depthWrite: false, transparent: true, blending: T.AdditiveBlending }));
  edge.add(curtain);
  curtain.position.y = 0.5;
  return (e: ReturnType<typeof echoState>, p: Parameters<Frame>[2], t: number) => {
    const radius = e?.radius ?? 14;
    edge.scale.set(radius, 1, radius);
    curtain.visible = t >= 60;
    curtain.material.color.setHex(e?.sudden ? 0xff924e : jade);
    const wave = rings.obj;
    wave.rotation.set(-Math.PI / 2, 0, 0);
    if (e?.global) {
      const phase = ((t - 45) % 8) / 0.7;
      wave.position.set(0, 0.06, 0);
      wave.scale.setScalar(radius * clamp(phase));
      rings.push(gold, 1.65);
    }
    for (const w of e?.waves ?? []) {
      const age = Math.max(0, t - w.t);
      const shot = w.kind === "shot", jump = w.kind === "jump";
      const tint = shot ? 0xff8141 : jump ? 0xc99aff : 0x51fcef;
      const weight = shot ? 4.1 : jump ? 3.4 : 2.45;
      const self = w.owner === p.id;
      for (let k = 0; k < 3; k++) {
        const f = (age - k * 0.108) / 0.88;
        if (f < 0 || f >= 1) continue;
        wave.position.set(w.x, Math.max(0.042, w.y) + 0.037 * k, w.z);
        wave.scale.setScalar(0.12 + weight * (1 - (1 - f) ** 2));
        rings.push(tint, (self ? 0.33 : 1.65) * (1 - f));
      }
      if (w.end && age < 0.24) {
        const o = traces.obj;
        to.set(w.end.x, w.end.y, w.end.z);
        o.position.set(w.x, w.y, w.z);
        if (self) o.position.y -= 0.095;
        delta.subVectors(to, o.position);
        o.position.lerp(to, 0.5);
        o.scale.set(0.026, 0.026, delta.length());
        o.quaternion.setFromUnitVectors(axis, delta.normalize());
        traces.push(tint, 2 * (1 - age / 0.24));
      }
      if (!self && !p.out && p.sim && age < 0.8) {
        const bearing = Math.atan2(w.x - p.x, p.z - w.z) - p.sim.angle;
        const cue = cues.obj;
        cue.position.copy(camera.position);
        cue.quaternion.copy(camera.quaternion);
        cue.translateZ(-0.45);
        cue.rotateZ(Math.PI / 2 - bearing);
        cue.scale.setScalar((0.115 + 0.026 * age) * Math.min(camera.aspect, 1));
        cues.push(tint, 1.25 * (1 - age / 0.8));
      }
    }
    rings.flush();
    traces.flush();
    cues.flush();
  };
}

export function echoStage(root: T.Group): Frame {
  const stone = group(root), enamel = group(root);
  dial(stone, enamel);
  belfry(stone, enamel);
  bake(stone);
  bake(enamel, true);
  const walls = echoCover.map(c => shrine(root, c));
  const chime = bell(root), { flecks, tex } = atmosphere(root);
  const gleam = reflections(root, walls, tex);
  const showWeapon = crossbow(root), drawSignals = effects(root);
  const lantern = new T.PointLight(0x81d0ff, 0.27, 5);
  root.add(lantern);
  const light = new T.PointLight(0xffac69, 24, 11);
  light.position.set(0, 4.8, 0);
  root.add(light);
  let visual = 0;
  return (m, _, p, t, dt) => {
    const e = echoState(m.shared), sudden = e?.sudden;
    const watch = p.out || p.spectator || !p.sim;
    if (watch) {
      const r = e?.radius ?? 14;
      view(0, r * 0.94 + 2.6, r * 0.94, 0, 0, 0, 72);
    } else {
      const s = p.sim!, y = p.y + echoEye;
      view(p.x, y, p.z, p.x + Math.sin(s.angle), y + Math.tan(s.vy), p.z - Math.cos(s.angle), 74);
    }
    if (sudden) skybox(0x97c6de, 14, 51, 0xffdfae);
    else skybox(0x0b1027, watch ? 15 : 4.2, watch ? 46 : 29, 0x99baff);
    sky.intensity = sudden ? 2.1 : e?.global ? 1.64 : 0.86;
    sun.intensity = sudden ? 3.7 : e?.global ? 2.3 : 1.33;
    lantern.position.copy(camera.position);
    lantern.intensity = watch || sudden ? 0 : 0.27 + 1.65 * clamp(((p.sim?.delay ?? 0) - 1.1) / 0.15);
    lantern.color.setHex((p.sim?.delay ?? 0) > 1.1 ? gold : 0x81d0ff);
    light.intensity = e?.global ? 89 : sudden ? 45 : 24;
    for (let i = 0; i < walls.length; i++) {
      const c = echoCover[i], h = echoHeight(c, e?.radius ?? 14);
      walls[i].visible = h > 0.05;
      walls[i].position.y = h - c.h;
    }
    chime.visible = !watch;
    chime.rotation.z = e?.global ? Math.sin((t - 45) % 8 * 9) * 0.26 : 0;
    chime.rotation.y = t * 0.19;
    flecks.rotation.y = t * 0.045;
    gleam(t, !!sudden);
    // The snapshots carry discrete simulation times. Animate the ripples
    // between them while keeping their lifetime tied to the match clock.
    if (visual < t || visual > t + 0.15) visual = t;
    else visual = Math.min(t + 0.1, visual + dt);
    showWeapon(p, visual);
    drawSignals(e, p, visual);
  };
}

