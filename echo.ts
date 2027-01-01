import type { Driver, Shot } from "./simulation";
import { board, roll } from "./festival";

type Sim = Driver["sim"];
type Board = ReturnType<typeof board>;
type Point = { x: number; y: number; z: number };
type Wave = Point & {
  id: number;
  owner: number;
  t: number;
  kind: "step" | "jump" | "shot" | "stone";
  end?: Point;
};
type Echo = {
  t: number;
  global: boolean;
  sudden: boolean;
  radius: number;
  live: number[];
  visible: number[];
  waves: Wave[];
};
type Rock = Point & { dx: number; dy: number; dz: number; owner: number };
type Memory = {
  heard: number;
  target?: Point;
  react: number;
  forget: number;
  turn: number;
};
type Hunt = {
  next: number;
  rocks: Rock[];
  bots: Map<number, Memory>;
  ownStones: Map<number, number>;
};
// Only the public part of a hunt is serialized with the board.
const hunts = new WeakMap<Board, Hunt>();
export function echoState(b: Board): Echo | undefined {
  return (b as Board & { echo?: Echo }).echo;
}
export function echoVisible(b: Board, viewerId: number, targetId: number) {
  const e = echoState(b);
  return viewerId === targetId || !!(e?.live.includes(viewerId) && e.visible.includes(targetId));
}

const dt = 1 / 60, tau = 2 * Math.PI, body = 0.39, ground = 0.68;
export const echoEye = 0.48, echoReload = 1.25, echoThrow = 4;
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const tick = (v: number) => v < dt + 1e-8 ? 0 : v - dt;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export const echoRadius = (t: number) =>
  t >= 90 ? 4.3 : 14 - 8.6 * clamp((t - 60) / 30, 0, 1);

// Half extents. Each row of cover retracts before the boundary reaches it.
export const echoCover = [
  ...[-1, 1].flatMap(d => [
    { x: d * 7.25, z: 0, w: 0.73, d: 2.12, h: 2.75 },
    { x: 0, z: d * 7.25, w: 2.12, d: 0.73, h: 2.75 },
  ]),
  ...[-1, 1].flatMap(i => [-1, 1].flatMap(j => [
    { x: i * 6.7, z: j * 6.7, w: 0.94, d: 0.94, h: 1.36 },
    { x: i * 3.15, z: j * 3.15, w: 0.74, d: 0.74, h: 2.35 },
  ])),
].map(c => ({ ...c, edge: Math.hypot(Math.abs(c.x) + c.w, Math.abs(c.z) + c.d) }));
type Cover = typeof echoCover[number];
export const echoHeight = (c: Cover, r: number) =>
  c.h * clamp((r - c.edge - 0.85) / 1.6, 0, 1);

function place(s: Sim, i: number, n: number, r: number) {
  const a = i * tau / Math.max(1, n) + (r > 4 ? 0.27 : 0);
  s.x = r * Math.sin(a);
  s.z = r * Math.cos(a);
  s.angle = wrap(-a);
  s.y = ground;
  s.vx = s.vy = s.clock = s.guard = s.delay = s.charge = s.progress = 0;
  s.origin = 0;
  s.levels = [0]; // Earliest next audible step, even with repeated input taps.
}
export function spawnEcho(s: Sim, i: number, n: number) {
  place(s, i, n, 12.25);
  s.slot = i;
  s.hp = 1;
}

// Resolve a circular footprint against cover, including the rounded corners.
function constrain(s: Sim, radius: number) {
  const r = Math.hypot(s.x, s.z);
  if (r > radius - body) {
    s.x *= (radius - body) / r;
    s.z *= (radius - body) / r;
  }
  for (const c of echoCover) {
    const height = echoHeight(c, radius);
    if (height <= 0.05) continue;
    const dx = s.x - clamp(s.x, c.x - c.w, c.x + c.w);
    const dz = s.z - clamp(s.z, c.z - c.d, c.z + c.d);
    const d = Math.hypot(dx, dz);
    if (d >= body) continue;
    if (d > 0) {
      s.x += dx * (body / d - 1);
      s.z += dz * (body / d - 1);
    } else if (c.w - Math.abs(s.x - c.x) < c.d - Math.abs(s.z - c.z)) {
      s.x = c.x + (s.x < c.x ? -1 : 1) * (c.w + body);
    } else s.z = c.z + (s.z < c.z ? -1 : 1) * (c.d + body);
  }
}

// Parameter interval along a ray through one slab. A parallel ray on a face
// must stay finite at the other faces (0 * Infinity would produce NaN).
function slab(v: number, dv: number, lo: number, hi: number) {
  if (Math.abs(dv) < 1e-9) return v >= lo && v <= hi ? [-Infinity, Infinity] : [Infinity, -Infinity];
  const a = (lo - v) / dv, b = (hi - v) / dv;
  return dv > 0 ? [a, b] : [b, a];
}
function obstruction(p: Point, dir: Point, radius: number) {
  let nearest = dir.y < 0 ? -p.y / dir.y : 38;
  const dot = p.x * dir.x + p.z * dir.z, len = dir.x ** 2 + dir.z ** 2;
  if (len > 1e-9) {
    const delta = dot * dot + len * (radius ** 2 - p.x ** 2 - p.z ** 2);
    nearest = Math.min(nearest, Math.max(0, Math.sqrt(Math.max(0, delta)) - dot) / len);
  }
  for (const c of echoCover) {
    const h = echoHeight(c, radius);
    if (h <= 0.05) continue;
    const [x0, x1] = slab(p.x - c.x, dir.x, -c.w, c.w);
    const [z0, z1] = slab(p.z - c.z, dir.z, -c.d, c.d);
    const [y0, y1] = slab(p.y, dir.y, 0, h);
    const enter = Math.max(0, x0, y0, z0);
    if (enter <= Math.min(x1, y1, z1)) nearest = Math.min(nearest, enter);
  }
  return nearest;
}
function targetDepth(p: Point, dir: Point, s: Sim) {
  const dx = s.x - p.x, dz = s.z - p.z;
  const len = dir.x ** 2 + dir.z ** 2, dot = dx * dir.x + dz * dir.z;
  const disc = dot ** 2 - len * (dx ** 2 + dz ** 2 - body ** 2);
  if (disc < 0) return Infinity;
  const [lo, hi] = slab(p.y - s.y, dir.y, -0.65, 0.68);
  const start = Math.max(0, lo, (dot - Math.sqrt(disc)) / len);
  return start <= Math.min(hi, (dot + Math.sqrt(disc)) / len) ? start : Infinity;
}
function along(p: Point, d: Point, k: number): Point {
  return { x: p.x + k * d.x, y: p.y + k * d.y, z: p.z + k * d.z };
}
const eye = (s: Sim) => ({ x: s.x, y: s.y + echoEye, z: s.z });
function signal(e: Echo, hunt: Hunt, kind: Wave["kind"], owner: number, p: Point, end?: Point) {
  const id = ++hunt.next;
  e.waves.push({ id, t: e.t, kind, owner, x: p.x, y: p.y, z: p.z, end });
  return id;
}
function stones(e: Echo, hunt: Hunt) {
  hunt.rocks = hunt.rocks.filter(r => {
    r.dy -= 17 * dt;
    const d = { x: r.dx, y: r.dy, z: r.dz };
    const stop = obstruction(r, d, e.radius);
    Object.assign(r, along(r, d, Math.min(stop, dt)));
    if (stop > dt) return true;
    const id = signal(e, hunt, "stone", -1, r);
    hunt.ownStones.set(r.owner, id);
    return false;
  });
}

// Decide from the previous sound field before anyone moves. Bots remember
// a point in space, never a reference to a hidden player's live transform.
function listen(p: Driver, players: Driver[], e: Echo, hunt: Hunt, seed: number) {
  const s = p.sim, t = e.t;
  let m = hunt.bots.get(p.id);
  if (!m) {
    m = { heard: 0, react: 0, forget: 0, turn: 0 };
    hunt.bots.set(p.id, m);
  }
  const random = (n: number) => roll(seed + 397 * s.slot, n);
  const phase = Math.floor(t / 2.8);
  let point: Point | undefined;
  if (e.global || e.sudden) {
    let best = Infinity;
    for (const q of players) {
      if (q === p) continue;
      const d = distance(s, q.sim);
      if (d >= best) continue;
      const pos = eye(s);
      const dir = { x: q.sim.x - s.x, y: q.sim.y + 0.22 - pos.y, z: q.sim.z - s.z };
      if (obstruction(pos, dir, e.radius) < 1) continue;
      point = along(pos, dir, 1);
      best = d;
    }
  }
  if (!point) {
    let best = Infinity;
    for (const w of e.waves) {
      if (w.id <= m.heard || w.owner === p.id || w.id === hunt.ownStones.get(p.id)) continue;
      const d = distance(s, w);
      if (d >= best || (m.target && t < m.react && d > distance(s, m.target) + 2)) continue;
      best = d;
      point = { x: w.x, y: w.kind === "shot" ? w.y - 0.22 : w.y + 0.86, z: w.z };
    }
  }
  m.heard = hunt.next;
  if (point) {
    if (!m.target || distance(point, m.target) > 3) m.react = t + 0.34 + 0.36 * random(phase + 733);
    m.target = point;
    m.forget = t + 1.65;
  } else if (t >= m.forget) m.target = undefined;

  const goal = m.target, direction = random(phase + 250) < 0.5 ? -1 : 1;
  const wander = tau * random(phase + 500);
  const tx = goal?.x ?? e.radius * 0.73 * Math.sin(wander);
  const tz = goal?.z ?? e.radius * 0.73 * Math.cos(wander);
  const d = Math.max(0.1, Math.hypot(tx - s.x, tz - s.z));
  const error = (random(Math.floor(t * 1.6) + 995) - 0.5) * (e.sudden ? 1.0 : 1.35);
  const yaw = Math.atan2(tx - s.x, s.z - tz) + (goal ? error / Math.max(4, d) : 0);
  const pitch = goal ? Math.atan2(goal.y - s.y - echoEye, d) : 0;
  s.angle = wrap(s.angle + clamp(wrap(yaw - s.angle), -0.06, 0.06));
  s.vy += clamp(pitch - s.vy, -0.04, 0.04);
  const fire = !!goal && t > 2.2 + random(334) && t >= m.react && !s.delay &&
    Math.abs(wrap(yaw - s.angle)) < 0.075 &&
    obstruction(eye(s), { x: goal.x - s.x, y: goal.y - s.y - echoEye, z: goal.z - s.z }, e.radius) >= 0.96;
  if (fire) m.react = t + 1.4 + random(phase + 82) * 0.6;
  return {
    forward: goal ? (d > 7 ? 0.7 : d < 2.8 ? -0.6 : 0) : 1,
    side: goal || m.turn > t ? direction : 0,
    silent: !e.sudden && random(phase) < (goal ? 0.76 : 0.44),
    jump: !!goal && d < 6 && random(phase + 44) < 0.28 && s.y === ground && t % 2.8 < 0.4,
    fire,
    toss: !goal && !e.sudden && t > 2 && random(phase + 81) < 0.24,
  };
}
function controls(p: Driver) {
  const s = p.sim, held = (k: string) => Number(p.keys.has(k));
  s.angle = wrap(s.angle + p.aim + (held("ArrowRight") - held("ArrowLeft")) * dt * 2.5);
  s.vy = clamp(s.vy + (p.pitch ?? 0) + (held("ArrowUp") - held("ArrowDown")) * dt * 1.5, -1.18, 1.18);
  return {
    forward: held("KeyW") - held("KeyS"),
    side: held("KeyD") - held("KeyA"),
    silent: p.keys.has("ShiftLeft") || p.keys.has("ShiftRight"),
    jump: p.taps.has("Space"),
    fire: p.taps.has("KeyF") || p.keys.has("KeyF"),
    toss: p.taps.has("KeyG"),
  };
}
export function simulateEcho<P extends Driver>(
  players: P[],
  _shots: Shot[],
  t: number,
  seed: number,
  b: Board,
  fx: (p: Point, c: number) => void,
): P[] {
  const active = players.filter(p => !p.out && p.sim.hp > 0);
  // Stabilize exact boundaries against the 60 Hz countdown's accumulated error.
  t = Math.round(t * 1e6) / 1e6;
  let hunt = hunts.get(b), e = echoState(b);
  if (!hunt || !e || t < e.t) {
    hunt = { next: 0, rocks: [], bots: new Map(), ownStones: new Map() };
    hunts.set(b, hunt);
    e = { t, global: false, sudden: false, radius: 14, live: [], visible: [], waves: [] };
    Object.assign(b, { echo: e });
  }
  e.t = t;
  e.radius = echoRadius(t);
  e.global = t >= 45 && t < 90 && (t - 45) % 8 < 0.7 - 1e-8;
  if (t >= 90 && !e.sudden) {
    e.sudden = true;
    e.waves = [];
    hunt.rocks.length = 0;
    hunt.bots.clear();
    active.slice().sort((a, b) => a.sim.slot - b.sim.slot)
      .forEach((p, i) => place(p.sim, i, active.length, 3.35));
  }
  e.waves = e.waves.filter(w => t - w.t < 1.12);
  stones(e, hunt);
  const intents = active.map(p => {
    p.metric = 0;
    const s = p.sim;
    s.delay = tick(s.delay);
    s.charge = tick(s.charge);
    s.guard = tick(s.guard);
    s.clock = tick(s.clock);
    const intent = p.bot ? listen(p, active, e, hunt, seed) : controls(p);
    p.aim = p.pitch = 0;
    p.face = Math.PI - s.angle;
    return intent;
  });

  for (const [i, p] of active.entries()) {
    const s = p.sim, a = intents[i];
    const x = s.x, z = s.z, grounded = s.y <= ground && s.vx === 0;
    const speed = (a.silent ? 1.78 : 4.65) * dt / Math.max(1, Math.hypot(a.forward, a.side));
    s.x += (a.side * Math.cos(s.angle) + a.forward * Math.sin(s.angle)) * speed;
    s.z += (a.side * Math.sin(s.angle) - a.forward * Math.cos(s.angle)) * speed;
    // Angle and vy hold the view angles, vx is vertical jump speed.
    if (grounded && a.jump) s.vx = 6.85;
    s.vx -= 18 * dt;
    s.y = Math.max(ground, s.y + s.vx * dt);
    if (s.y === ground) s.vx = 0;
    constrain(s, e.radius);
    const moved = Math.hypot(s.x - x, s.z - z);
    if (p.bot && moved < speed * 0.4) hunt.bots.get(p.id)!.turn = t + 0.85;
    s.progress += moved;
    if ((grounded && a.jump) || (!grounded && s.y === ground)) {
      signal(e, hunt, "jump", p.id, { x: s.x, y: 0.1, z: s.z });
      s.guard = Math.max(s.guard, 0.48);
      s.origin = 0;
    } else if (grounded && (a.side || a.forward) && moved > 0.012 && !a.silent) {
      s.origin -= moved;
      if (s.origin <= 0 && t >= s.levels[0]) {
        signal(e, hunt, "step", p.id, { x: s.x, y: 0.055, z: s.z });
        s.origin = 1.95;
        s.levels[0] = t + 0.24;
        s.guard = Math.max(s.guard, 0.27);
      }
    } else s.origin = 0;
  }

  // Separate bodies without allowing one hunter to push another through a wall.
  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      const a = active[i].sim, b = active[j].sim;
      const d = distance(a, b);
      if (d >= body * 2) continue;
      const shift = body - d / 2;
      const x = d ? (a.x - b.x) * shift / d : shift, z = d ? (a.z - b.z) * shift / d : 0;
      a.x += x;
      a.z += z;
      b.x -= x;
      b.z -= z;
      constrain(a, e.radius);
      constrain(b, e.radius);
    }
  }

  // Resolve every bolt against the same set of living bodies, then apply hits.
  const lost = new Set<P>();
  for (const [i, p] of active.entries()) {
    const s = p.sim, a = intents[i], pos = eye(s);
    const dir = {
      x: Math.sin(s.angle) * Math.cos(s.vy),
      y: Math.sin(s.vy),
      z: -Math.cos(s.angle) * Math.cos(s.vy),
    };
    if (a.fire && !s.delay) {
      s.delay = echoReload;
      s.guard = 0.65;
      let nearest = obstruction(pos, dir, e.radius), victim: P | undefined;
      for (const q of active) {
        if (q === p) continue;
        const d = targetDepth(pos, dir, q.sim);
        if (d < nearest || (victim && d === nearest && q.id < victim.id)) {
          nearest = d;
          victim = q;
        }
      }
      signal(e, hunt, "shot", p.id, pos, along(pos, dir, nearest));
      if (victim) lost.add(victim);
    } else if (a.toss && !s.charge) {
      s.charge = echoThrow;
      s.clock = 0.5;
      hunt.rocks.push({ ...pos, dx: dir.x * 11, dy: dir.y * 11 + 5.2, dz: dir.z * 11, owner: p.id });
    }
  }
  for (const q of lost) {
    q.sim.hp = 0;
    fx(q.sim, 0xff9750);
  }
  e.live = active.filter(p => !lost.has(p)).map(p => p.id);
  e.visible = active.filter(p => !lost.has(p) && (e.global || e.sudden || p.sim.guard > 0)).map(p => p.id);
  return [...lost];
}


