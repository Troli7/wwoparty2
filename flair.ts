import * as T from "three";

// Lightweight pooled particle trails (two draw calls per system: additive + alpha).
// Shapes: 0 soft glow, 1 snowflake, 2 hard spark, 3 smoke puff, 4 confetti square.
type Kind = {
  add: boolean;
  rate: number;
  life: [number, number];
  size: [number, number];
  grow: number;
  shape: number;
  alpha: number;
  gravity: number;
  drag: number;
  spread: number;
  lift: [number, number];
  colors: number[];
  hot?: boolean;
};
const kinds: (Kind | null)[] = [
  null,
  // Iskry
  {
    add: true,
    rate: 46,
    life: [0.28, 0.55],
    size: [0.08, 0.13],
    grow: -0.7,
    shape: 2,
    alpha: 1,
    gravity: -10,
    drag: 1.2,
    spread: 2.4,
    lift: [1.6, 3.4],
    colors: [0xffb347, 0xffe08a, 0xff7a2a, 0xfff2c4],
  },
  // Płatki śniegu
  {
    add: false,
    rate: 24,
    life: [1.0, 1.6],
    size: [0.13, 0.19],
    grow: -0.2,
    shape: 1,
    alpha: 0.95,
    gravity: -0.55,
    drag: 1.6,
    spread: 0.9,
    lift: [0.4, 1.0],
    colors: [0xffffff, 0xdff3ff, 0xbfe6ff],
  },
  // Złoty pył
  {
    add: true,
    rate: 38,
    life: [0.7, 1.25],
    size: [0.06, 0.11],
    grow: -0.3,
    shape: 0,
    alpha: 1,
    gravity: 0.45,
    drag: 2.2,
    spread: 0.8,
    lift: [0.1, 0.6],
    colors: [0xffd04a, 0xffe79a, 0xf3a81c],
  },
  // Fioletowy dym
  {
    add: false,
    rate: 22,
    life: [0.9, 1.4],
    size: [0.22, 0.32],
    grow: 1.25,
    shape: 3,
    alpha: 0.5,
    gravity: 0.7,
    drag: 2.4,
    spread: 0.5,
    lift: [0.2, 0.6],
    colors: [0x8a3fd6, 0x6c2bb0, 0xb174ff, 0x4d1f80],
  },
  // Płomienie
  {
    add: true,
    rate: 40,
    life: [0.32, 0.55],
    size: [0.17, 0.25],
    grow: -0.85,
    shape: 0,
    alpha: 0.95,
    gravity: 2.6,
    drag: 2,
    spread: 0.6,
    lift: [0.6, 1.3],
    colors: [0xffd25a, 0xffa030],
    hot: true,
  },
  // Konfetti
  {
    add: false,
    rate: 26,
    life: [0.9, 1.4],
    size: [0.09, 0.13],
    grow: 0,
    shape: 4,
    alpha: 1,
    gravity: -3.2,
    drag: 1.4,
    spread: 1.8,
    lift: [1.4, 2.6],
    colors: [0xff4b6e, 0x41d3ff, 0xffd43b, 0x6ff07a, 0xc07bff],
  },
];
export const trailColor = (kind: number) => kinds[kind]?.colors[0] ?? 0xffffff;

const vertexShader = `
uniform float uScale;
attribute float size; attribute float alpha; attribute vec3 tint; attribute float shape;
varying float vA; varying vec3 vC; varying float vS;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = size * projectionMatrix[1][1] * uScale / max(0.05, -mv.z);
  vA = alpha; vC = tint; vS = shape;
}`;
const fragmentShader = `
varying float vA; varying vec3 vC; varying float vS;
void main(){
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r = length(c);
  float a;
  if (vS < 0.5) { if (r > 1.0) discard; a = pow(1.0 - r, 1.6); }
  else if (vS < 1.5) {
    float ang = atan(c.y, c.x);
    float arm = pow(abs(cos(ang * 3.0)), 14.0);
    float star = 0.2 + 0.8 * arm;
    if (r > star) discard;
    a = 1.0 - r * 0.45;
  }
  else if (vS < 2.5) { if (r > 1.0) discard; a = pow(1.0 - r, 3.0) * 1.6; }
  else if (vS < 3.5) { if (r > 1.0) discard; a = pow(1.0 - r * r, 1.5) * 0.8; }
  else { if (max(abs(c.x), abs(c.y * 1.8)) > 0.8) discard; a = 1.0; }
  gl_FragColor = vec4(vC, clamp(a * vA, 0.0, 1.0));
}`;

function layer(parent: T.Object3D, capacity: number, additive: boolean) {
  const geo = new T.BufferGeometry();
  const pos = new Float32Array(capacity * 3),
    tint = new Float32Array(capacity * 3),
    size = new Float32Array(capacity),
    alpha = new Float32Array(capacity),
    shape = new Float32Array(capacity);
  geo.setAttribute("position", new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute("tint", new T.BufferAttribute(tint, 3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute("size", new T.BufferAttribute(size, 1).setUsage(T.DynamicDrawUsage));
  geo.setAttribute("alpha", new T.BufferAttribute(alpha, 1).setUsage(T.DynamicDrawUsage));
  geo.setAttribute("shape", new T.BufferAttribute(shape, 1).setUsage(T.DynamicDrawUsage));
  geo.setDrawRange(0, 0);
  const material = new T.ShaderMaterial({
    uniforms: { uScale: { value: 400 } },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: additive ? T.AdditiveBlending : T.NormalBlending,
  });
  const points = new T.Points(geo, material);
  points.frustumCulled = false;
  points.renderOrder = 5;
  parent.add(points);
  // Simulation state (structure of arrays, swap-remove compaction).
  const vel = new Float32Array(capacity * 3),
    life = new Float32Array(capacity),
    max = new Float32Array(capacity),
    base = new Float32Array(capacity),
    grow = new Float32Array(capacity),
    peak = new Float32Array(capacity),
    grav = new Float32Array(capacity),
    drag = new Float32Array(capacity),
    hot = new Uint8Array(capacity),
    seed = new Float32Array(capacity);
  let count = 0;
  const col = new T.Color();
  function spawn(
    k: Kind,
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
  ) {
    if (count >= capacity) return;
    const i = count++,
      j = i * 3;
    pos[j] = x;
    pos[j + 1] = y;
    pos[j + 2] = z;
    vel[j] = vx;
    vel[j + 1] = vy;
    vel[j + 2] = vz;
    max[i] = life[i] = k.life[0] + Math.random() * (k.life[1] - k.life[0]);
    base[i] = k.size[0] + Math.random() * (k.size[1] - k.size[0]);
    grow[i] = k.grow;
    peak[i] = k.alpha;
    grav[i] = k.gravity;
    drag[i] = k.drag;
    hot[i] = k.hot ? 1 : 0;
    seed[i] = Math.random() * 6.28;
    shape[i] = k.shape;
    col.setHex(k.colors[Math.floor(Math.random() * k.colors.length)]);
    tint[j] = col.r;
    tint[j + 1] = col.g;
    tint[j + 2] = col.b;
    size[i] = base[i];
    alpha[i] = 0;
  }
  function update(dt: number, t: number) {
    for (let i = 0; i < count; i++) {
      life[i] -= dt;
      if (life[i] <= 0) {
        const last = --count;
        if (i !== last) {
          const a = i * 3,
            b = last * 3;
          for (let q = 0; q < 3; q++) {
            pos[a + q] = pos[b + q];
            vel[a + q] = vel[b + q];
            tint[a + q] = tint[b + q];
          }
          life[i] = life[last];
          max[i] = max[last];
          base[i] = base[last];
          grow[i] = grow[last];
          peak[i] = peak[last];
          grav[i] = grav[last];
          drag[i] = drag[last];
          hot[i] = hot[last];
          seed[i] = seed[last];
          shape[i] = shape[last];
        }
        i--;
        continue;
      }
      const j = i * 3,
        damp = Math.exp(-drag[i] * dt);
      vel[j] *= damp;
      vel[j + 2] *= damp;
      vel[j + 1] = vel[j + 1] * damp + grav[i] * dt;
      // gentle sideways flutter for flakes, dust and confetti
      const flutter = shape[i] === 1 || shape[i] === 4 ? 0.9 : shape[i] === 0 ? 0.25 : 0;
      pos[j] += (vel[j] + Math.sin(t * 3.1 + seed[i]) * flutter) * dt;
      pos[j + 1] += vel[j + 1] * dt;
      pos[j + 2] += (vel[j + 2] + Math.cos(t * 2.7 + seed[i]) * flutter) * dt;
      const u = 1 - life[i] / max[i];
      size[i] = Math.max(0.01, base[i] * (1 + grow[i] * u));
      const fadeIn = Math.min(1, u * 8),
        fadeOut = Math.min(1, (life[i] / max[i]) * 2.6);
      let a = peak[i] * fadeIn * fadeOut;
      if (shape[i] === 0 && !hot[i]) a *= 0.65 + 0.35 * Math.sin(t * 18 + seed[i] * 3);
      alpha[i] = a;
      if (hot[i]) {
        // flame: yellow core -> orange -> deep red
        tint[j] = 1;
        tint[j + 1] = Math.max(0.12, 0.85 - u * 0.95);
        tint[j + 2] = Math.max(0.02, 0.3 - u * 0.5);
      }
    }
    const g = points.geometry;
    g.setDrawRange(0, count);
    for (const name of ["position", "tint", "size", "alpha", "shape"]) {
      const attr = g.getAttribute(name) as T.BufferAttribute;
      attr.clearUpdateRanges();
      if (count) {
        attr.addUpdateRange(0, count * attr.itemSize);
        attr.needsUpdate = true;
      }
    }
  }
  function clear() {
    count = 0;
    points.geometry.setDrawRange(0, 0);
  }
  return { spawn, update, clear, material, points };
}

export function trailSystem(parent: T.Object3D, capacity = 700) {
  const glow = layer(parent, capacity, true),
    soft = layer(parent, Math.round(capacity * 0.7), false);
  const debt = new Map<number, number>();
  let density = 1;
  /** Emit a running trail behind a mover; `key` keeps per-emitter fractional rate. */
  function run(
    key: number,
    kind: number,
    x: number,
    y: number,
    z: number,
    vx: number,
    vz: number,
    dt: number,
    scale = 1,
  ) {
    const k = kinds[kind];
    if (!k) return;
    let n = (debt.get(key) ?? 0) + k.rate * density * dt;
    const sp = Math.hypot(vx, vz) || 1,
      bx = -vx / sp,
      bz = -vz / sp;
    const target = k.add ? glow : soft;
    while (n >= 1) {
      n--;
      const ox = (Math.random() - 0.5) * 0.36 * scale,
        oz = (Math.random() - 0.5) * 0.36 * scale;
      target.spawn(
        k,
        x + bx * 0.22 * scale + ox,
        y + Math.random() * 0.25 * scale,
        z + bz * 0.22 * scale + oz,
        bx * 0.9 + (Math.random() - 0.5) * k.spread,
        k.lift[0] + Math.random() * (k.lift[1] - k.lift[0]),
        bz * 0.9 + (Math.random() - 0.5) * k.spread,
      );
    }
    debt.set(key, n);
  }
  /** Celebratory swirl around a standing character (podium). */
  function aura(key: number, kind: number, x: number, y: number, z: number, dt: number, t: number) {
    const k = kinds[kind];
    if (!k) return;
    let n = (debt.get(key) ?? 0) + k.rate * 0.55 * density * dt;
    const target = k.add ? glow : soft;
    while (n >= 1) {
      n--;
      const a = t * 4 + Math.random() * 6.28,
        r = 0.45 + Math.random() * 0.2;
      target.spawn(
        k,
        x + Math.cos(a) * r,
        y + Math.random() * 1.1,
        z + Math.sin(a) * r,
        -Math.sin(a) * 0.8,
        k.lift[0] * 0.6 + Math.random() * 0.6,
        Math.cos(a) * 0.8,
      );
    }
    debt.set(key, n);
  }
  function update(dt: number, t: number, viewportHeight: number) {
    glow.material.uniforms.uScale.value = soft.material.uniforms.uScale.value =
      viewportHeight * 0.5;
    glow.update(dt, t);
    soft.update(dt, t);
  }
  function clear() {
    glow.clear();
    soft.clear();
    debt.clear();
  }
  return {
    run,
    aura,
    update,
    clear,
    setDensity: (d: number) => (density = d),
  };
}
