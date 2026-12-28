import type { Driver } from "./simulation";
import { clamp } from "./events";
import {
  type Festival,
  board,
  patrol,
  freshOre,
  descent,
  flag,
  skiHazard,
  roll,
  iceGoal,
  target,
  pad,
  beats,
  rune,
  memory,
  pulsePower,
} from "./festival";
type Pilot = Driver["sim"];
const dt = 1 / 60;
function lander(s: Pilot) {
  s.x = 0;
  s.y = 10.6;
  s.vx = 0;
  s.vy = -0.25;
  s.charge = 1;
}
function stone(s: Pilot) {
  s.x = s.origin;
  s.z = 6.9;
  s.vx = s.vy = 0;
  s.fall = false;
  s.clock = 0;
  s.charge = 0;
  s.angle = 0;
}
export function spawnFest(g: Festival, s: Pilot, i: number, n: number) {
  const a = (i * Math.PI * 2) / n;
  s.x = 7 * Math.cos(a);
  s.z = 5 * Math.sin(a);
  s.origin = (i - (n - 1) / 2) * 1.3;
  if (g === "curl") {
    stone(s);
    s.progress = -1;
  }
  if (g === "watch") {
    s.x = s.origin;
    s.z = 7;
    s.angle = Math.PI;
  }
  if (g === "ski") {
    s.x = s.origin * 0.68;
    s.z = 0;
    s.hp = 4;
  }
  if (g === "lunar") lander(s);
  if (g === "bow") {
    s.angle = 0.56;
    s.x = -8;
    s.y = 1.6;
  }
  if (g === "shield") {
    s.x = 0;
    s.y = 0;
    s.vx = 5.6;
    s.vy = 8.8;
    s.levels = [0, 3];
  }
  if (g === "forge" || g === "echo") {
    s.progress = -1;
    s.origin = 0;
  }
}
const letters = ["KeyA", "KeyS", "KeyD", "KeyF"];
export function contest<P extends Driver>(
  game: Festival,
  players: P[],
  t: number,
  seed: number,
  b: ReturnType<typeof board>,
  fx: (p: { x: number; y: number; z: number }, c: number) => void,
) {
  const good = (s: Pilot) => fx({ ...s }, 0x33ffee);
  for (const p of players) {
    const s = p.sim,
      keys = p.keys,
      taps = p.taps;
    const axis = (k: string, a: string) => Number(keys.has(k) || keys.has(a));
    let h = axis("KeyD", "ArrowRight") - axis("KeyA", "ArrowLeft"),
      v = axis("KeyW", "ArrowUp") - axis("KeyS", "ArrowDown"),
      act = taps.has("Space"),
      hold = keys.has("Space"),
      tap = letters.findIndex((k) => taps.has(k));
    s.guard -= dt;
    s.delay -= dt;
    p.stun -= dt;
    s.clock += dt;
    if (game === "mine" || game === "ink") {
      if (p.bot) {
        let x = Math.sin(t * 0.89 + p.id * 4) * 10,
          z = Math.cos(t * 1.52 + p.id) * 6;
        if (game === "mine") {
          const d = (q: { x: number; z: number }) =>
            Math.hypot(s.x - q.x, s.z - q.z);
          const a =
            s.progress >= 2 + (p.id % 3)
              ? { x: 0, z: 0 }
              : [...b.ore].sort((a, b) => d(a) - d(b))[0];
          x = a.x;
          z = a.z;
        }
        h = clamp(x - s.x, 1);
        v = clamp(s.z - z, 1);
        act = true;
      }
      const speed =
        ((game === "ink" ? 6.9 : 6 - s.progress * 0.46) *
          (p.bot ? 0.85 + 0.1 * Math.cos(p.id + t * 0.2) : 1)) /
        Math.max(1, Math.hypot(h, v));
      s.x = clamp(s.x + h * dt * speed, 10.15);
      s.z = clamp(s.z - v * dt * speed, 6.27);
      if (h || v) s.angle = Math.atan2(h, -v);
      if (game === "ink") {
        const splash = act && s.delay <= 0;
        if (splash) {
          s.delay = 2.6;
          good(s);
          for (const q of players) {
            if (q === p) continue;
            const dx = q.sim.x - s.x,
              dz = q.sim.z - s.z,
              d = Math.hypot(dx, dz);
            if (d < 2.5 && d > 0.01) {
              q.sim.x = clamp(q.sim.x + (dx / d) * 1.6, 10.15);
              q.sim.z = clamp(q.sim.z + (dz / d) * 1.6, 6.27);
              q.stun = 0.25;
              fx({ ...q.sim }, 0xffc900);
            }
          }
        }
        const x = Math.floor(s.x / 1.3) + 8,
          z = Math.floor(s.z / 1.3) + 5;
        for (let j = 0; j < 160; j++)
          if (
            Math.abs((j % 16) - x) + Math.abs(Math.floor(j / 16) - z) <=
            (splash ? 2 : 0)
          )
            b.tiles[j] = p.id;
      } else {
        const idx = b.ore.findIndex(
          (o) => Math.hypot(o.x - s.x, o.z - s.z) < 0.81,
        );
        if (idx >= 0 && s.progress < 5) {
          s.progress++;
          good(s);
          b.ore[idx] = freshOre(seed, b.ore[idx].index + b.ore.length, b.ore);
        }
        if (Math.hypot(s.x, s.z) < 1.65 && s.progress) {
          good(s);
          s.points += s.progress;
          s.progress = 0;
        }
        if ((taps.has("KeyF") || p.bot) && s.delay <= 0 && s.progress < 5) {
          const q = players.find(
            (q) =>
              q !== p &&
              q.sim.progress > 0 &&
              q.sim.guard <= 0 &&
              Math.hypot(q.sim.x - s.x, q.sim.z - s.z) < 1.75,
          );
          if (q) {
            q.sim.progress--;
            q.sim.guard = 1.25;
            s.progress++;
            s.delay = 1.6;
            fx({ ...q.sim }, 0xff7744);
          }
        }
      }
    } else if (game === "watch") {
      const state = patrol(seed, t),
        dir = s.points % 2 ? 1 : -1;
      if (p.bot)
        v =
          patrol(
            seed,
            t - 0.145 - 0.36 * roll(seed + Math.floor(t / 2), p.id),
          ) === 0
            ? -dir
            : 0;
      if ((taps.has("KeyF") || (p.bot && state === 1 && Math.random() < 0.05)) && s.delay <= 0) {
        s.delay = 1.6;
        for (const q of players) {
          if (q === p) continue;
          if (Math.hypot(q.sim.x - s.x, q.sim.z - s.z) < 1.85) {
            q.sim.z = clamp(q.sim.z - dir * 1.1, 7.2);
            if (state === 2) {
              q.sim.z = clamp(q.sim.z - dir * 6, 7);
              q.stun = 0.85;
              fx({ ...q.sim }, 0xff4400);
            } else fx({ ...q.sim }, 0xffc900);
          }
        }
      }
      if (v && p.stun <= 0) {
        s.angle = v > 0 ? Math.PI : 0;
        if (state === 2) {
          s.z = clamp(s.z - dir * 7, 7);
          p.stun = 0.85;
          fx({ ...s }, 0xff4400);
        } else
          s.z = clamp(
            s.z -
              v *
                dt *
                (keys.has("ShiftLeft") || keys.has("ShiftRight") ? 7.4 : 5),
            7.4,
          );
      }
      if (s.z * dir >= 7.25) {
        s.points++;
        good(s);
      }
    } else if (game === "ski") {
      const d = descent(t);
      s.z = -d;
      if (p.bot) {
        const miss = roll(seed + 7 * p.id, s.progress + 18);
        h = clamp(
          (flag(seed, s.progress) +
            2.35 * (miss - 0.5) +
            (miss < 0.09 ? -1.35 : 0) -
            s.x -
            s.vx * 0.12) *
            0.77,
          1,
        );
      }
      s.vx += (h * (v < 0 ? 6 : 12.2) - s.vx) * (v < 0 ? 0.32 : 0.11);
      s.x = clamp(s.x + s.vx * dt, 7.6);
      s.angle = Math.PI - s.vx * 0.06;
      const haz = skiHazard(seed, s.progress);
      if (
        s.guard <= 0 &&
        Math.abs(s.z - haz.z) < 0.95 &&
        Math.abs(s.x - haz.x) < 1.05
      ) {
        s.hp--;
        s.guard = 0.85;
        s.vx = (s.x >= haz.x ? 1 : -1) * 5;
        fx({ ...s }, 0xff4400);
      }
      if (d >= 14 + s.progress * 12) {
        if (Math.abs(s.x - flag(seed, s.progress)) < Math.max(1.05, 1.88 - t * 0.021))
          s.points++;
        else {
          s.hp--;
          s.guard = 0.65;
          fx({ ...s }, 0xff8844);
        }
        s.progress++;
      }
    } else if (game === "lunar") {
      if (s.delay <= 0) {
        const goal = pad(seed, s.progress);
        if (p.bot) {
          h = clamp((goal - s.x) * 0.72 - s.vx * 0.65, 1);
          v = Number(s.vy < -(s.y > 3 ? 3.5 : 1.35 + p.id * 0.14));
        }
        const thrust = v > 0 && s.charge > 0;
        s.fall = thrust;
        s.vy += dt * (thrust ? 7.2 : -5.8);
        if (thrust) s.charge -= dt * 0.36;
        const wind = 0.65 * Math.sin(t * 1.4 + seed);
        s.vx = clamp((s.vx + dt * (h * 6.4 + wind)) * 0.985, 6.8);
        s.x = clamp(s.x + s.vx * dt, 9);
        s.y += s.vy * dt;
        s.angle = -s.vx * 0.075;
        if (s.y > 11.4) {
          s.y = 11.4;
          s.vy = 0;
        }
        if (s.y <= 0.62) {
          const ok =
            Math.abs(s.x - goal) < 1.5 &&
            Math.abs(s.vy) < 2.0 &&
            Math.abs(s.vx) < 1.65;
          if (ok) s.points++;
          s.delay = ok ? 0.62 : 1.4;
          s.guard = ok ? 1 : -1;
          s.fall = false;
          s.y = 0.62;
          fx({ ...s }, ok ? 0x33ffee : 0xff4400);
        }
      } else if (s.delay <= dt) {
        s.progress++;
        lander(s);
      }
    } else if (game === "bow" || game === "curl") {
      const curling = game === "curl",
        round = Math.floor(t / 8),
        part = t % 8;
      if (curling && round !== s.progress) {
        stone(s);
        s.progress = round;
        s.delay = 0;
      }
      if (!s.fall && s.delay <= 0 && (!curling || part < 4.1)) {
        const goal = iceGoal(seed, round);
        if (p.bot) {
          if (curling) {
            s.angle =
              Math.atan2(goal.x - s.x, 11.9) + 0.09 * Math.sin(p.id + t);
            hold = s.clock < 0.66 + 0.07 * Math.sin(p.id + round);
          } else {
            s.angle = 0.5 + 0.09 * Math.sin(p.id + t);
            hold = s.clock < 0.65 + 0.08 * Math.sin(p.id + t);
          }
        }
        s.angle = curling
          ? clamp(s.angle + h * dt * 0.94, 0.8)
          : Math.max(0.09, Math.min(1.34, s.angle + v * dt * 0.96));
        if (hold || act) s.charge += dt;
        if (
          (!hold && s.charge > 0) ||
          (curling && part >= 4 - dt) ||
          s.charge > 2.2
        ) {
          const power = pulsePower(s.charge);
          s.fall = true;
          if (curling) {
            const speed = 4 + power * 16.5;
            s.vx = Math.sin(s.angle) * speed;
            s.vy = -Math.cos(s.angle) * speed;
          } else {
            const speed = 10 + power * 12;
            s.vx = Math.cos(s.angle) * speed;
            s.vy = Math.sin(s.angle) * speed;
          }
        }
      } else if (s.fall) {
        if (curling) {
          s.x += s.vx * dt;
          s.z += s.vy * dt;
          if (Math.abs(s.x) > 9.5) {
            s.vx *= -0.58;
            s.x = clamp(s.x, 9.5);
          }
          if (Math.abs(s.z) > 8) {
            s.vy *= -0.46;
            s.z = clamp(s.z, 8);
          }
          s.vx *= 0.983;
          s.vy *= 0.983;
        } else {
          s.vy -= 11 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          if (s.x >= 7.4 || s.y < 0) {
            const error = Math.abs(s.y - target(seed, t));
            const gained =
              s.x < 7 ? 0 : error < 0.46 ? 3 : error < 1.46 ? 1 : 0;
            s.points += gained;
            if (gained) good(s);
            s.fall = false;
            s.charge = 0;
            s.clock = 0;
            s.x = -8;
            s.y = 1.6;
            s.delay = 0.22;
          }
        }
      }
    } else if (game === "shield") {
      let [x, y] = s.levels;
      if (p.bot) h = clamp((x - s.x + Math.sin(t * 4 + p.id) * 1.22) * 1.45, 1);
      s.x = clamp(s.x + dt * h * 12, 7.65);
      if (act && s.delay <= 0) {
        s.guard = 1.4;
        s.delay = 5;
      }
      x += s.vx * dt;
      y += s.vy * dt;
      if (Math.abs(x) > 8.85) {
        x = clamp(x, 8.85);
        s.vx *= -1;
      }
      if (y > 11.4) {
        y = 11.4;
        s.vy = -Math.abs(s.vy);
      }
      const j = Math.floor((x + 9) / 2) + 9 * Math.floor((y - 8) / 0.85);
      if (y >= 8 && y < 10.55 && !s.levels.slice(2).includes(j)) {
        s.levels.push(j);
        s.points++;
        s.vy *= -1;
        if (s.levels.length === 29) s.levels.length = 2;
      }
      if (
        y <= 1.02 &&
        y > 0.7 &&
        s.vy < 0 &&
        Math.abs(s.x - x) < (s.guard > 0 ? 2.25 : 1.32)
      ) {
        s.vx = clamp((x - s.x) * 6.8, 11.2);
        s.vy = Math.min(19.5, Math.abs(s.vy) + 0.92);
        y = 1.06;
      }
      if (y < 0) {
        s.hp--;
        x = s.x;
        y = 2.1;
        s.vy = 10.2;
        s.vx = 5.6 * Math.cos(t);
      }
      s.levels[0] = x;
      s.levels[1] = y;
    } else if (game === "forge") {
      const next = s.progress + 1,
        diff = beats(next) - t,
        k = rune(seed, next);
      if (p.bot && diff < 0.14 * (roll(seed + p.id * 23, next) - 0.29))
        tap = roll(seed + p.id * 19, next + 17) < 0.12 ? (k + 1) % 4 : k;
      if (diff < -0.15 || (tap >= 0 && diff < 0.18)) {
        if (k === tap && Math.abs(diff) < 0.145) {
          s.origin++;
          s.points +=
            (Math.abs(diff) < 0.068 ? 2 : 1) + (s.origin >= 6 ? 1 : 0);
          s.guard = 0.16;
        } else {
          s.origin = 0;
          s.delay = 0.16;
        }
        s.progress++;
      } else if (tap >= 0) {
        s.origin = 0;
        s.delay = 0.18;
      }
    } else if (game === "echo") {
      const a = memory(seed, t);
      if (s.progress !== a.r) {
        s.progress = a.r;
        s.origin = 0;
        s.fall = false;
      }
      if (a.part >= a.until && !s.fall && s.origin < a.count) {
        const wanted = rune(seed, a.r * 20 + s.origin);
        if (p.bot && a.part > a.until + 0.28 * (s.origin + 1))
          tap =
            roll(seed, p.id * 77 + a.r * 9 + s.origin) > 0.16
              ? wanted
              : (wanted + 1) % 4;
        if (tap >= 0) {
          s.vx = tap;
          s.guard = 0.24;
          if (tap === wanted) {
            s.origin++;
            s.points++;
          } else s.fall = true;
        }
      }
    }
    p.face = s.angle;
  }
  if (game === "ski") {
    for (let i = 0; i < players.length; i++)
      for (let j = i + 1; j < players.length; j++) {
        const a = players[i].sim,
          b = players[j].sim,
          dx = b.x - a.x;
        if (Math.abs(dx) < 0.85) {
          const dir = Math.sign(dx) || (i % 2 ? 1 : -1);
          a.vx -= dir * 2.8;
          b.vx += dir * 2.8;
          a.x = clamp(a.x - dir * 0.12, 7.6);
          b.x = clamp(b.x + dir * 0.12, 7.6);
        }
      }
  }
  if (game === "curl") {
    const goal = iceGoal(seed, Math.floor(t / 8));
    for (let i = 0; i < players.length; i++) {
      const a = players[i].sim;
      for (let j = i + 1; j < players.length; j++) {
        const b = players[j].sim,
          dx = b.x - a.x,
          dz = b.z - a.z,
          d = Math.hypot(dx, dz);
        if (d >= 1.12 || d < 0.001 || !a.fall || !b.fall) continue;
        const impulse =
          Math.max(0, ((a.vx - b.vx) * dx + (a.vy - b.vy) * dz) / d / d) * 1.06;
        a.vx -= impulse * dx;
        a.vy -= impulse * dz;
        b.vx += impulse * dx;
        b.vy += impulse * dz;
      }
      if (t % 8 >= 7.84 && a.delay <= 0) {
        const d = Math.hypot(goal.x - a.x, goal.z - a.z);
        a.points += d < 0.95 ? 3 : d < 1.85 ? 2 : d < 3 ? 1 : 0;
        a.delay = 0.2;
      }
    }
  }
  for (const p of players) {
    const s = p.sim;
    if (game === "ink") s.points = b.tiles.filter((id) => id === p.id).length;
    p.metric =
      game === "watch"
        ? -s.points * 16 - s.z * (s.points % 2 ? 1 : -1)
        : -s.points;
  }
  return players.filter((p) => p.sim.hp <= 0);
}
