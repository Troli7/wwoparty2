import type { Driver } from "./simulation";
import { roll } from "./festival";
const dt = 1 / 60;
const bound = (n: number, r: number) => Math.max(-r, Math.min(r, n));
export const trial = (t: number) => Math.min(2, Math.floor(t / 45));
export const stairY = (distance: number) =>
  Math.floor(Math.max(0, distance) / 1.5) * 0.32;
export const summit = 162;
export function arch(seed: number, i: number) {
  return { d: 15 + i * 14, x: 8 * roll(seed, i + 30) - 4, low: i % 3 === 1 };
}
export function saw(seed: number, i: number, t: number) {
  return {
    d: 10 + i * 8,
    x: 3.3 * Math.sin(t * (2.25 + i * 0.048) + roll(seed, i) * 6.28),
    wide: i % 4 === 2,
  };
}
export const floorDrop = 2.65;
export function floorState(seed: number, time: number) {
  const n = Math.floor(time / 3.7),
    u = time % 3.7;
  return {
    n,
    u,
    x: Math.floor(roll(seed, n + 124) * 3) - 1,
    z: Math.floor(roll(seed, n + 92) * 3) - 1,
  };
}
export const safeTile = (
  f: ReturnType<typeof floorState>,
  x: number,
  z: number,
) => Math.abs(x - f.x) <= 1 && Math.abs(z - f.z) <= 1;
export function supperSpawn(s: Driver["sim"], i: number, n: number) {
  s.x = (i - (n - 1) / 2) * 1.12;
  s.angle = Math.PI;
  s.hp = -1;
}
export function supper<P extends Driver>(
  players: P[],
  t: number,
  seed: number,
  fx: (p: { x: number; y: number; z: number }, c: number) => void,
): P[] {
  const stage = trial(t),
    u = t - stage * 45;
  for (const p of players) {
    const s = p.sim;
    if (s.hp === stage) continue;
    const a = (2 * Math.PI * s.slot) / players.length;
    Object.assign(s, {
      hp: stage,
      delay: 0,
      guard: 0,
      clock: 0,
      charge: 0,
      progress: 0,
      vx: 0,
      vy: 0,
      fall: false,
      x:
        stage === 1
          ? Math.sin(a) * 3
          : (s.slot - (players.length - 1) / 2) * 1.12,
      z: stage === 1 ? Math.cos(a) * 3 : 0,
      y: 0.68,
    });
    p.cool = p.stun = 0;
    p.face = Math.PI;
  }
  for (const p of players) {
    const s = p.sim;
    if (p.finishTime) continue;
    const held = (k: string, a: string) =>
      Number(p.keys.has(k) || p.keys.has(a));
    let x = held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft"),
      z = held("KeyS", "ArrowDown") - held("KeyW", "ArrowUp");
    let jump = p.taps.has("Space");
    p.cool = Math.max(0, p.cool - dt);
    p.stun = Math.max(0, p.stun - dt);
    s.guard = Math.max(0, s.guard - dt);
    s.clock = Math.max(0, s.clock - dt);
    s.vx *= 0.93;
    s.vy *= 0.93;
    const skill = roll(seed, 300 + s.slot);
    const error =
      roll(seed, s.progress * 10 + s.slot + 500) > 0.68 + 0.2 * skill;
    const obstacle =
      stage === 0 ? arch(seed, s.progress) : saw(seed, s.progress, t);
    const dist = obstacle.d + s.z;
    const floor = floorState(seed, u);
    if (p.bot) {
      if (stage === 0) {
        x = bound(
          (error
            ? 0
            : obstacle.x +
              Math.sin(s.slot * 4.5 + s.progress * 1.6) *
                (1.36 - skill * 0.38)) - s.x,
          1,
        );
        jump =
          !error && "low" in obstacle && obstacle.low && dist < 2.8 && dist > 0;
      } else if (stage === 1) {
        const off =
          (roll(seed, 1000 + floor.n * 10 + s.slot) - 0.5) * (6 - skill);
        x = bound(floor.x * 2.35 + off - s.x, 1);
        z = bound(floor.z * 2.35 - off - s.z, 1);
        jump = floor.u > floorDrop - 0.15 && floor.u < floorDrop + 0.03 && skill > 0.63;
      } else {
        z = -1;
        x = bound(Math.sin(s.slot + u * 0.85) * 2.9 - s.x, 1);
        jump = !error && dist < 1.6 && dist > 0;
      }
    }
    if (
      !p.cool &&
      !p.stun &&
      (p.bot
        ? roll(seed, Math.floor(t * 4) + p.id * 93) < 0.19
        : p.taps.has("KeyF"))
    ) {
      p.cool = 1.35;
      for (const q of players) {
        const b = q.sim,
          dx = b.x - s.x,
          dz = b.z - s.z;
        if (
          q === p ||
          q.finishTime ||
          b.guard ||
          Math.hypot(dx, dz) > 2 ||
          b.clock > 0.18
        )
          continue;
        b.vx = (Math.sign(dx) || 1) * 10;
        b.vy = stage === 1 ? (Math.sign(dz) || 1) * 10 : 0;
        b.guard = 0.85;
        fx({ ...b }, 0xffb633);
      }
    }
    if (jump && !s.clock && !p.stun) s.clock = 0.76;
    const lift = 1.6 * Math.sin((Math.PI * s.clock) / 0.76);
    const hit = () => {
      p.stun = 0.85;
      s.guard = 1;
      fx({ ...s }, 0xff4924);
    };
    if (stage === 1) {
      const step = (5.8 * dt) / Math.max(1, Math.hypot(x, z));
      if (!p.stun) {
        s.x += x * step + s.vx * dt;
        s.z += z * step + s.vy * dt;
        if (x || z) p.face = Math.atan2(x, z);
      }
      const dx = Math.round(s.x / 2.35),
        dz = Math.round(s.z / 2.35);
      const safe = safeTile(floor, dx, dz);
      if (
        !p.stun &&
        lift < 0.2 &&
        (Math.abs(dx) > 2 || Math.abs(dz) > 2 || (floor.u >= floorDrop && !safe))
      ) {
        hit();
        s.fall = true;
        s.points = Math.max(0, s.points - 2);
      }
      if (s.fall && p.stun < 0.32) {
        s.fall = false;
        s.x = floor.x * 2.35;
        s.z = floor.z * 2.35;
        s.vx = s.vy = 0;
      }
      s.y = s.fall ? 0.68 - (0.85 - p.stun) * 8 : 0.68 + lift;
      if (floor.u >= floorDrop - 0.02 && s.progress === floor.n) {
        if (!p.stun && safe)
          s.points += dx === floor.x && dz === floor.z ? 6 : 4;
        s.progress++;
      }
    } else {
      const speed = stage === 0 ? 8.0 : 5.45;
      s.x = bound(
        s.x + ((p.stun ? 0 : x * 6.8) + s.vx) * dt,
        stage ? 4.18 : 5.56,
      );
      s.z =
        stage === 0
          ? s.z - speed * dt
          : Math.min(0, s.z + (p.stun ? 0 : z) * speed * dt);
      s.y = 0.68 + lift + (stage ? stairY(-s.z) : 0);
      p.face = Math.PI - x * 0.4;
      if (-s.z >= obstacle.d) {
        const dx = Math.abs(s.x - obstacle.x);
        if ("low" in obstacle) {
          const ok = obstacle.low ? lift > 0.78 : dx < 1.55;
          if (ok) s.points += dx < 0.79 ? 3 : 2;
          else hit();
        } else {
          if (lift < 0.87 && (obstacle.wide || dx < 1.35)) {
            hit();
            s.z += 3.4;
          } else s.points += 2;
        }
        s.progress++;
      }
      if (stage === 2 && -s.z >= summit) {
        s.z = -summit;
        p.finishTime = t;
        s.points += 12 + Math.ceil((45 - u) * 0.85);
        fx({ ...s }, 0xffce29);
      }
    }
    p.metric = -s.points + (stage === 2 ? s.z / 1000 : 0);
  }
  return [];
}
