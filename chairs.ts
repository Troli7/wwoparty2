import type { Driver } from "./simulation";
import { board, roll } from "./festival";

type Board = ReturnType<typeof board>;
type Sim = Driver["sim"];
type Seat = Board["ore"][number];
type Point = { x: number; z: number };
type Fx = (p: Point & { y: number }, color: number) => void;

const dt = 1 / 60,
  tau = Math.PI * 2;
const music = 0,
  scramble = 1,
  trap = 2;
const raceTime = 3.05,
  dropTime = 0.96;
export const chairReach = 1.36;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const radius = (n: number) => (n <= 2 ? 0 : 1.48 + (n - 3) * 0.26);
export const danceRadius = (n: number) => 3.32 + radius(n);
export const chairsStopped = (b: Board) => (b.tiles[1] ?? music) !== music;

// tiles: cycle, phase, seconds left (only after the cut), phase start,
// falling player id, trap X, trap Z. ore.index is the occupant id or -1.
export function chairLayout(seed: number, cycle: number, n: number): Seat[] {
  const offset = tau * roll(seed, 100 + cycle);
  return Array.from({ length: n - 1 }, (_, i) => {
    const a = offset + (tau * i) / (n - 1);
    return { x: Math.sin(a) * radius(n), z: Math.cos(a) * radius(n), index: -1 };
  });
}
export function spawnChairs(s: Sim, i: number, n: number) {
  const a = (tau * i) / n;
  s.hp = 1;
  s.x = danceRadius(n) * Math.sin(a);
  s.z = danceRadius(n) * Math.cos(a);
  s.angle = a + Math.PI / 2;
  s.y = 0.68;
  s.progress = s.points = s.vx = s.vy = s.clock = s.delay = s.guard = 0;
  s.fall = false;
}

function startCycle(players: Driver[], t: number, seed: number, b: Board) {
  const cycle = (b.tiles[0] ?? 0) + 1;
  b.tiles = [cycle, music, 0, t, -1, 0, 0];
  b.ore = chairLayout(seed, cycle, players.length);
  for (const p of players) {
    const s = p.sim;
    s.progress = s.vx = s.vy = s.clock = s.delay = s.guard = p.stun = 0;
    s.y = 0.68;
    s.fall = false;
    p.metric = 1 - cycle;
  }
}

function controls(p: Driver) {
  const down = (k: string, a: string) => Number(p.keys.has(k) || p.keys.has(a));
  const x = down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft");
  const z = down("KeyS", "ArrowDown") - down("KeyW", "ArrowUp");
  const d = Math.max(1, Math.hypot(x, z));
  return { x: x / d, z: z / d };
}

// A moving lane keeps even an idle dancer circulating. Steering changes
// both pace and lane, but nobody can camp inside a claim circle.
function dance(p: Driver, n: number, age: number, seed: number, cycle: number) {
  const s = p.sim,
    r = Math.hypot(s.x, s.z);
  const a = Math.atan2(s.x, s.z),
    sin = Math.sin(a),
    cos = Math.cos(a);
  const input = controls(p);
  const beat = age * 2.3 + tau * roll(seed + cycle, p.id);
  const pace = p.bot ? 0.47 * Math.cos(beat) : input.x * cos - input.z * sin;
  const lane = p.bot ? 0.36 * Math.sin(beat) - 0.18 : input.x * sin + input.z * cos;
  const target = danceRadius(n) + 0.77 * lane;
  const nextR = r + Math.max(-6 * dt, Math.min(6 * dt, (target - r) * 0.13));
  const angle = a + (dt * (3.85 + 2.45 * pace)) / Math.max(2, r);
  const x = nextR * Math.sin(angle),
    z = nextR * Math.cos(angle);
  p.face = s.angle = Math.atan2(x - s.x, z - s.z);
  s.x = x;
  s.z = z;
}

// Resolve crowding along the track without moving either dancer closer
// to the seats. Passing remains possible by steering onto another lane.
function spreadDancers(players: Driver[]) {
  for (let i = 0; i < players.length; i++) {
    const a = players[i].sim;
    for (let j = i + 1; j < players.length; j++) {
      const b = players[j].sim;
      const gap = 0.78 - distance(a, b);
      if (gap <= 0) continue;
      const sign = a.x * b.z >= a.z * b.x ? 1 : -1;
      for (const s of [a, b]) {
        const r = Math.hypot(s.x, s.z);
        const angle = Math.atan2(s.x, s.z) + ((s === a ? sign : -sign) * gap) / (2 * Math.max(r, 1));
        s.x = r * Math.sin(angle);
        s.z = r * Math.cos(angle);
      }
    }
  }
}

function nearest(s: Point, seats: Seat[]) {
  let seat: Seat | undefined,
    d = Infinity;
  for (const q of seats) {
    if (q.index !== -1) continue;
    const dist = distance(s, q);
    if (dist < d) {
      seat = q;
      d = dist;
    }
  }
  return { seat, d };
}
function claim(p: Driver, q: Seat, b: Board, fx: Fx) {
  const s = p.sim,
    final = b.ore.length === 1;
  q.index = p.id;
  s.progress = 1 + b.ore.indexOf(q);
  s.points++;
  s.vx = s.vy = p.stun = 0;
  s.x = q.x;
  s.z = q.z;
  s.y = final ? 1.22 : 1.08;
  p.face = s.angle = final ? 0 : Math.atan2(q.x, q.z);
  p.metric = -b.tiles[0];
  fx(s, 0xffd668);
}

function run(p: Driver, seats: Seat[], age: number, reactionTime: number, n: number) {
  const s = p.sim;
  let { x, z } = controls(p);
  if (p.bot) {
    const { seat, d } = nearest(s, seats);
    x = z = 0;
    if (seat && age >= reactionTime && d > 0.6) {
      x = (seat.x - s.x) / d;
      z = (seat.z - s.z) / d;
    }
  }
  if (!p.stun && (x || z)) {
    p.face = s.angle = Math.atan2(x, z);
    s.x += x * dt * 6.35;
    s.z += z * dt * 6.35;
  }
  s.x += dt * s.vx;
  s.z += dt * s.vy;
  s.vx *= 0.88;
  s.vy *= 0.88;
  const r = Math.hypot(s.x, s.z),
    limit = danceRadius(n) + 1.22;
  if (r > limit) {
    s.x *= limit / r;
    s.z *= limit / r;
  }
}

function push(p: Driver, standing: Driver[], botWillPush: boolean, fx: Fx) {
  const s = p.sim;
  if (p.stun || s.delay || !(p.bot ? botWillPush : p.taps.has("Space"))) return;
  let target: Driver | undefined,
    d = 1.94;
  for (const q of standing) {
    if (q === p || q.sim.guard) continue;
    const dist = distance(s, q.sim);
    if (dist < d) {
      target = q;
      d = dist;
    }
  }
  if (p.bot && !target) return;
  s.delay = 1.12;
  if (!target) return;
  const q = target.sim;
  const angle = d ? Math.atan2(q.x - s.x, q.z - s.z) : p.face;
  p.face = s.angle = angle;
  return {
    d,
    apply() {
      if (q.guard) return;
      target.stun = 0.19;
      q.guard = 0.65;
      q.vx = 12.5 * Math.sin(angle);
      q.vy = 12.5 * Math.cos(angle);
      fx(q, 0xff7748);
    },
  };
}

// A stalled race still drops exactly one standing player. Pair closest
// remaining dancers with free places for ranking only, never award a click.
function stranded<P extends Driver>(standing: P[], seats: Seat[], tie: (p: P) => number) {
  const left = standing.slice(),
    free = seats.filter((q) => q.index === -1);
  while (left.length > 1) {
    const best = left
      .map((p) => ({ p, ...nearest(p.sim, free) }))
      .sort((a, b) => a.d - b.d || tie(a.p) - tie(b.p))[0];
    left.splice(left.indexOf(best.p), 1);
    free.splice(free.indexOf(best.seat!), 1);
  }
  return left[0];
}

export function simulateChairs<P extends Driver>(
  players: P[],
  t: number,
  seed: number,
  b: Board,
  fx: Fx,
): P[] {
  const active = players.filter((p) => !p.out && p.sim.hp > 0).sort((a, b) => a.id - b.id);
  const n = active.length;
  if (n < 2) return [];
  // A removed player also consumes a round. A reconnect keeps the same id.
  if (!b.tiles.length || b.ore.length !== n - 1) startCycle(active, t, seed, b);
  const f = b.tiles,
    cycle = f[0],
    age = t - f[3];
  if (f[1] === trap) {
    const lost = active.find((p) => p.id === f[4])!;
    f[2] = Math.max(0, dropTime - age);
    lost.sim.y = 0.68 - 13 * Math.max(0, age - 0.25) ** 2;
    if (age < dropTime) return [];
    lost.sim.hp = 0;
    if (n > 2)
      startCycle(
        active.filter((p) => p !== lost),
        t,
        seed,
        b,
      );
    return [lost];
  }

  // Even nine max-length dances, races and trap animations take < 87 s.
  if (f[1] === music && age >= 3.65 + 1.9 * roll(seed, 200 + cycle)) {
    f[1] = scramble;
    f[2] = raceTime;
    f[3] = t;
  }
  const elapsed = t - f[3];
  const tie = (p: P) => roll(seed, 1000 + cycle * 31 + p.id);
  const reaction = (p: P) => roll(seed, 2000 + cycle * 31 + p.id);
  const reactionTime = (p: P) => 0.36 + 0.34 * reaction(p);
  const claims: { p: P; seat: Seat; d: number }[] = [];
  for (const p of active) {
    const s = p.sim;
    if (s.progress) continue;
    p.stun = Math.max(0, p.stun - dt);
    s.delay = Math.max(0, s.delay - dt);
    s.guard = Math.max(0, s.guard - dt);
    s.clock = Math.max(0, s.clock - dt);
    const tap = !p.bot && p.taps.has("KeyF");
    const ready = !s.clock;
    if (tap) s.clock = 0.22; // Every premature tap restarts the debounce.
    if (f[1] === music) {
      dance(p, n, age, seed, cycle);
      continue;
    }
    run(p, b.ore, elapsed, reactionTime(p), n);
    if (p.stun || !ready || (!p.bot && !tap)) continue;
    const { seat, d } = nearest(s, b.ore);
    if (!seat || d > chairReach) continue;
    if (p.bot && (elapsed < reactionTime(p) + 0.07 || d > 1.21 - reaction(p) * 0.26)) continue;
    s.clock = 0.22;
    claims.push({ p, seat, d });
  }
  if (f[1] === music) {
    spreadDancers(active);
    return [];
  }
  // All requests used the same vacancies. Break exact ties with a seeded
  // draw independent of roster order and bot status.
  claims.sort((a, b) => a.d - b.d || tie(a.p) - tie(b.p));
  for (const { p, seat } of claims) if (seat.index === -1) claim(p, seat, b, fx);
  const standing = active.filter((p) => !p.sim.progress);
  f[2] = Math.max(0, raceTime - elapsed);
  if (standing.length === 1 || !f[2]) {
    const lost = stranded(standing, b.ore, tie);
    const s = lost.sim;
    s.fall = true;
    s.vx = s.vy = lost.stun = 0;
    lost.metric = 1 - cycle;
    for (const p of active) if (p !== lost) p.metric = -cycle;
    b.tiles = [cycle, trap, dropTime, t, lost.id, s.x, s.z];
    fx(s, 0xff273f);
  } else {
    // Collect pushes first so simultaneous hits cannot suppress one another.
    const hits = standing.map((p) =>
      push(p, standing, elapsed > reactionTime(p) + 0.09 && roll(seed, 3000 + cycle * 31 + p.id) < 0.34, fx),
    );
    for (const hit of hits.filter((h) => h !== undefined).sort((a, b) => a.d - b.d)) hit.apply();
  }
  return [];
}
