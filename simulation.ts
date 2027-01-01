import { spawnEcho, simulateEcho } from "./echo";
import { spawnLiars, simulateLiars } from "./liars";
import { spawnChairs, simulateChairs } from "./chairs";
import { reposition } from "./combat";
import {supper,supperSpawn} from "./supper";
import { isFpp, spawnFpp, simulateFpp } from "./fpp";
import { isFest, board } from "./festival";
import { shoot, reload, type Magazine } from "./combat";
import { contest, spawnFest } from "./contest";
import { isChaos, spawnChaos, simulateChaos } from "./chaosGames";
import { isCoreTeamGame, spawnTeam, simulateTeam } from "./teamGames";
import { isGrand, spawnGrand, simulateGrand } from "./grandGames";
import { isParty, spawnParty, simulateParty } from "./partyGames";
import { isPartyTeam, spawnPartyTeam, simulatePartyTeam } from "./partyTeamGames";
import { isAction, spawnAction, simulateAction } from "./actionGames";
import { isTactics, spawnTactics, simulateTactics } from "./tacticsGames";
import { getCrates, barriers } from "./events";
import {
  type EventId,
  clamp,
  wrap,
  car,
  cars,
  beam,
  road,
  plank,
  flood,
  cavern,
  gap,
  mines,
  mineY,
  towerX,
} from "./events";
export type Shot = {
  x: number;
  z: number;
  dx: number;
  dz: number;
  owner: number;
  ttl: number;
};
export function pilot(game: EventId, i: number, n: number, team = 0, sideSize = n) {
  const a = (i * Math.PI * 2) / n;
  const s = {
    x: 0,
    y: 0.68,
    z: 0,
    vx: 0,
    vy: 0,
    angle: 0,
    hp: 3,
    charge: 0,
    progress: 0,
    levels: [] as number[],
    guard: 0,
    delay: 0,
    fall: false,
    clock: 0,
    points: 0,
    ammo:undefined as Magazine|undefined,
    slot: i,
    origin: 0,
  };
  if(game==="supper")supperSpawn(s,i,n);
  if (game === "traffic") {
    s.x = (i - (n - 1) / 2) * 1.6;
    s.z = 8.5;
    s.angle = Math.PI;
  }
  if (game === "stack") {
    s.origin = towerX(i, n);
    s.y = 5;
  }
  if (game === "rally") {
    s.x = ((i % 4) - 1.5) * 1.65;
    s.z = Math.floor(i / 4) * 3.3;
    s.y = 0;
    s.angle = Math.PI;
  }
  if (game === "deep") {
    s.y = (i - (n - 1) / 2) * 0.52;
    s.z = i * 0.08;
  }
  if (game === "climb") s.x = (i - (n - 1) / 2) * 1.15;
  if (game === "depot") {
    const spots = [
      [-12.2, 0],
      [12.2, 0],
      [-12.2, -9.0],
      [12.2, 9.0],
      [-12.2, 9.0],
      [12.2, -9.0],
      [0, 9.8],
      [0, -9.8],
      [-6.5, 9.5],
      [6.5, -9.5],
    ];
    const [dx, dz] = spots[i % spots.length];
    s.x = dx;
    s.z = dz;
    s.angle = Math.atan2(-dx, -dz);
    s.hp = 3;
  }
  if (isFest(game)) spawnFest(game, s, i, n);
  if (isChaos(game)) spawnChaos(game, s, i, n);
  if (isCoreTeamGame(game)) spawnTeam(game, s, team, i, n, sideSize);
  if (isFpp(game)) spawnFpp(game,s,i,n);
  if (isGrand(game)) spawnGrand(game, s, i, n);
  if (isParty(game)) spawnParty(game, s, i, n);
  if (isPartyTeam(game)) spawnPartyTeam(game, s, team, i, n, sideSize);
  if (isAction(game)) spawnAction(game, s, i, n);
  if (game === "echo_hunt") spawnEcho(s, i, n);
  if (game === "death_chairs") spawnChairs(s, i, n);
  if (game === "liars_court") spawnLiars(s, i, n);
  if (isTactics(game)) spawnTactics(game, s, i, n, team);
  return s;
}
export type Driver = {
  id: number;
  bot: boolean;
  team: number;
  aim: number;
  pitch?: number;
  keys: Set<string>;
  taps: Set<string>;
  out: boolean;
  metric: number;
  finishTime: number;
  stun: number;
  cool: number;
  face: number;
  sim: ReturnType<typeof pilot>;
};
const dt = 1 / 60;
function blocked(crates: number[][], x: number, z: number, d: number) {
  return crates.some(([a, b]) => Math.abs(x - a) < d && Math.abs(z - b) < d);
}
export function simulate<P extends Driver>(
  game: EventId,
  players: P[],
  shots: Shot[],
  t: number,
  seed: number,
  field: ReturnType<typeof board>,
  blocks: ReturnType<typeof barriers>,
  crates: number[][],
  fx: (p: { x: number; y: number; z: number }, c: number) => void,
) {
  for(const p of players)if(p.sim.ammo)reload(p.sim);
  if(game==="supper")return supper(players,t,seed,fx);
  if (isFest(game)) return contest(game, players, t, seed, field, fx);
  if (isChaos(game)) return simulateChaos(game, players, shots, t, seed, field, fx);
  if (isCoreTeamGame(game)) return simulateTeam(game, players, shots, t, seed, field, fx);
  if (isFpp(game)) return simulateFpp(game,players,t,seed,field,fx);
  if (isGrand(game)) return simulateGrand(game, players, shots, t, seed, field, fx);
  if (isParty(game)) return simulateParty(game, players, shots, t, seed, field, fx);
  if (isPartyTeam(game)) return simulatePartyTeam(game, players, shots, t, seed, field, fx);
  if (isAction(game)) return simulateAction(game, players, shots, t, seed, field, fx);
  if (game === "echo_hunt") return simulateEcho(players, shots, t, seed, field, fx);
  if (game === "death_chairs") return simulateChairs(players, t, seed, field, fx);
  if (game === "liars_court") return simulateLiars(players, t, seed, field, fx);
  if (isTactics(game)) return simulateTactics(game, players, shots, t, seed, field, fx);
  const air = false;
  for (const p of players) {
    const s = p.sim;
    if (p.finishTime) continue;
    const held = (k: string, a: string) =>
      Number(p.keys.has(k) || p.keys.has(a));
    let h = held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft"),
      v = held("KeyW", "ArrowUp") - held("KeyS", "ArrowDown"),
      act = p.taps.has("Space"),
      hold = p.keys.has("Space"),
      shift = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");
    s.guard -= dt;
    s.delay -= dt;
    p.stun -= dt;
    p.cool -= dt;
    if (game === "traffic") {
      const dir = s.points % 2 ? 1 : -1;
      if (p.bot) {
        const danger = cars.some((_, i) => {
          const a = car(i, t + 0.25, seed);
          return (
            Math.abs(a.x - s.x) < a.length / 2 + 0.7 &&
            Math.abs(a.z - s.z - dir * 1.35) < 1.32
          );
        });
        v = danger ? 0 : -dir;
        h = danger ? Math.sign(Math.cos(t + p.id)) : 0;
        shift = !danger && Math.sin(t * 5 + p.id) > 0.95;
      }
      if (shift && p.cool <= 0) {
        p.cool = 1.45;
        s.delay = 0.14;
      }
      if ((p.taps.has("KeyF") || (p.bot && Math.random() < 0.04)) && s.guard <= 0) {
        s.guard = 0.9;
        for (const q of players) {
          if (q === p) continue;
          const dx = q.sim.x - s.x,
            dz = q.sim.z - s.z,
            d = Math.hypot(dx, dz);
          if (d < 1.65 && d > 0.01) {
            q.sim.x = clamp(q.sim.x + (dx / d) * 1.45, 10.6);
            q.sim.z = clamp(q.sim.z + (dz / d) * 1.45, 9);
            q.stun = 0.25;
            fx({ ...q.sim }, 0xffc900);
          }
        }
      }
      const dashFactor = s.delay > 0 ? 6.2 + (s.delay / 0.14) * 4.6 : 6.1;
      const speed = dashFactor / Math.max(1, Math.hypot(h, v));
      if (p.stun <= 0) {
        s.x = clamp(s.x + h * dt * speed, 10.6);
        s.z = clamp(s.z - v * dt * speed, 9);
        if (h || v) s.angle = Math.atan2(h, -v);
      }
      if (
        cars.some((_, i) => {
          const a = car(i, t, seed);
          return (
            Math.abs(a.x - s.x) < a.length / 2 + 0.23 &&
            Math.abs(a.z - s.z) < 0.94
          );
        })
      ) {
        fx({ ...s }, 0xff4400);
        s.z = -dir * 8.6;
        p.stun = 0.52;
        s.delay = 0;
      }
      if (s.z * dir >= 8) {
        s.points++;
        fx({ ...s }, 0x33ffee);
      }
      p.metric = -s.points * 20 - s.z * (s.points % 2 ? 1 : -1);
    } else if (game === "stack") {
      s.clock += dt;
      if (!s.fall) {
        s.y = s.levels.length * 0.82 + 5;
        s.x = beam(t, seed);
        if (p.bot)
          act =
            s.clock > 0.55 &&
            Math.abs(s.x - (s.levels.at(-1) ?? 0)) <
              0.2 + 0.22 * Math.sin(t + p.id) ** 2;
        if (act || s.clock > 3.2) {
          s.fall = true;
          s.vy = 0;
        }
      } else {
        s.vy -= 26 * dt;
        s.y += s.vy * dt;
        const wind = 0.45 * Math.sin(t * 2.4 + seed);
        s.x = clamp(s.x + (h * 1.9 + wind) * dt, 2.4);
        if (s.y <= s.levels.length * 0.82 + 0.41) {
          const a = s.levels;
          a.push(+s.x.toFixed(2));
          let sum = 0;
          for (let j = a.length - 1; j >= 0; j--) {
            sum += a[j];
            const base = a[j - 1] ?? 0,
              center = sum / (a.length - j);
            if (
              Math.abs(center - base) > (j ? 0.72 : 1.38) ||
              Math.abs(center - a[j]) > 0.72
            ) {
              a.splice(j);
              fx({ x: s.origin + s.x, y: s.y, z: 0 }, 0xff8844);
              break;
            }
          }
          s.clock = 0;
          s.fall = false;
          s.y = a.length * 0.82 + 5;
          p.metric = -a.length;
        }
      }
    } else if (game === "rally") {
      const dist = -s.z,
        mid = road(dist),
        off = Math.abs(s.x - mid) > 4.4;
      if (p.bot) {
        const block = blocks.find((b) => b.s > dist && b.s < dist + 12);
        const goal = road(dist + 6) + (block ? (block.x >= 0 ? -2 : 2) : 0);
        h = clamp((goal - s.x - s.vx * 0.12) * 1.5, 1);
        hold = Math.abs(h) > 0.86;
      }
      if (hold && Math.abs(h) > 0.3 && !off)
        s.charge = Math.min(1.7, s.charge + dt);
      if (!hold && s.charge > 0) {
        s.delay = s.charge;
        s.charge = 0;
      }
      const speed =
        p.stun > 0
          ? 2.2
          : off
            ? 5.8
            : v < 0
              ? 8.2
              : s.delay > 0
                ? 23.5
                : hold
                  ? 13.8
                  : 17.2;
      s.vx += (h * 12.2 - s.vx) * (hold ? 0.075 : 0.165);
      s.z -= speed * dt;
      s.x = mid + clamp(s.x + s.vx * dt - mid, 6.35);
      s.angle = Math.PI - Math.atan2(s.vx, speed) * 0.68;
      if (
        s.guard <= 0 &&
        blocks.some(
          (b) =>
            Math.abs(b.s + s.z) < 1.3 && Math.abs(road(b.s) + b.x - s.x) < 1.48,
        )
      ) {
        s.guard = 1.25;
        p.stun = 0.94;
        s.charge = 0;
        s.delay = 0;
        fx({ ...s, y: 0.5 }, 0xff4400);
      }
      if (-s.z >= 580) p.finishTime = t;
      p.metric = p.finishTime || 62 + Math.max(0, 580 + s.z);
    } else if (game === "deep") {
      if (p.bot) {
        const m = mines.find((x) => x > s.x && x < s.x + 2.7);
        const target =
          cavern(s.x + 1.1) +
          (m ? (mineY(m, t + 0.25, seed) > cavern(m) ? -1.42 : 1.42) : 0);
        v = clamp(target - s.y - s.vy * 0.14, 1);
        hold = Math.cos(t + p.id) > 0.65;
      }
      s.vy += (v * 8.4 - s.vy) * 0.14;
      s.y += s.vy * dt;
      s.x += dt * (7.8 + 0.065 * t + (hold ? 3.5 : 0));
      s.angle = s.vy * 0.06;
      const center = cavern(s.x);
      if (
        s.guard <= 0 &&
        (Math.abs(s.y - center) > gap(s.x) - 0.36 ||
          mines.some(
            (x) => Math.hypot(x - s.x, mineY(x, t, seed) - s.y) < 0.91,
          ))
      ) {
        fx({ ...s }, 0xff4400);
        s.hp--;
        s.guard = 2.1;
        s.vy = 0;
        s.y = center;
      }
      s.y = center + clamp(s.y - center, gap(s.x) - 0.32);
      p.metric = -s.x;
    } else if (game === "climb") {
      const next = plank(s.progress + 1, t + 0.55, seed);
      if (p.bot) {
        h = s.fall || s.delay <= 0 ? clamp((next.x - s.x) * 3, 1) : 0;
        act = !s.fall && s.delay <= 0 && Math.abs(s.x - next.x) < 4.4;
      }
      const prev = s.y - 0.68;
      if (act) s.clock = 0.13;
      else s.clock -= dt;
      if (!s.fall && s.clock > 0) {
        s.vy = 9.7;
        s.fall = true;
      }
      s.vx += (h * 8.1 - s.vx) * 0.26;
      s.x = clamp(s.x + s.vx * dt, 7.9);
      s.vy -= 22 * dt;
      s.y += s.vy * dt;
      s.fall = true;
      if (h) s.angle = h > 0 ? 1.57 : -1.57;
      if (s.vy <= 0) {
        const hi = Math.max(0, Math.ceil(prev / 1.65));
        const lo = Math.max(0, Math.floor((s.y - 0.68) / 1.65));
        for (let j = hi; j >= lo; j--) {
          const b = plank(j, t, seed);
          if (
            b.y > flood(t) &&
            prev >= b.y - 0.16 &&
            s.y - 0.68 <= b.y + 0.06 &&
            Math.abs(s.x - b.x) <= b.w / 2 + 0.34
          ) {
            s.y = b.y + 0.68;
            if (s.progress !== j)
              s.delay = 0.085 + 0.12 * (1 + Math.sin(j * 0.7 + p.id * 2.7));
            s.vy = 0;
            s.fall = false;
            s.progress = j;
            s.points = Math.max(j, s.points);
            break;
          }
        }
      }
      if (s.y < flood(t) + 0.38) {
        s.hp = 0;
        fx({ ...s }, 0x33ffee);
      }
      p.metric = -s.points;
    } else if (air) {
      let fire = hold || act || p.taps.has("KeyF") || p.keys.has("KeyF");
      if (p.bot) {
        const q = players
          .filter((q) => q !== p && q.sim.hp > 0)
          .sort(
            (a, b) =>
              Math.hypot(a.sim.x - s.x, a.sim.z - s.z) -
              Math.hypot(b.sim.x - s.x, b.sim.z - s.z),
          )[0];
        if (q) {
          const d = Math.atan2(q.sim.x - s.x, q.sim.z - s.z) - s.angle;
          const turn = Math.atan2(Math.sin(d), Math.cos(d));
          h = -clamp(turn * 4.5, 1);
          v = 1;
          fire = Math.abs(turn) < 0.28;
        }
      }
      if (shift && s.clock <= 0) {
        s.clock = 3.2;
        s.charge = 0.28;
        s.guard = Math.max(s.guard, 0.28);
      }
      s.clock -= dt;
      s.charge -= dt;
      s.angle -= h * dt * 3.45;
      const dx = Math.sin(s.angle),
        dz = Math.cos(s.angle),
        speed = s.charge > 0 ? 11.5 : v > 0 ? 9.2 : 6.1;
      s.x = wrap(s.x + dx * dt * speed, 13);
      s.z = wrap(s.z + dz * dt * speed, 8.5);
      if (fire && s.delay <= 0 && s.charge <= 0) {
        shots.push({
          owner: p.id,
          x: s.x,
          z: s.z,
          dx: dx * 23,
          dz: dz * 23,
          ttl: 1.15,
        });
        s.delay = 0.31;
      }
    } else {
      // Magazyn 13 (depot): fluid 3rd-person over-the-shoulder shooter with WASD strafe + mouse/key aim + jump + dodge + powerups
      let fire = p.taps.has("KeyF") || p.keys.has("KeyF");
      const turnKeys =
        Number(p.keys.has("KeyQ") || p.keys.has("ArrowLeft")) -
        Number(p.keys.has("KeyE") || p.keys.has("ArrowRight"));
      let strafe =
        Number(p.keys.has("KeyD")) - Number(p.keys.has("KeyA"));
      let fwd =
        Number(p.keys.has("KeyW") || p.keys.has("ArrowUp")) -
        Number(p.keys.has("KeyS") || p.keys.has("ArrowDown"));
      if (p.bot) {
        const q = players
          .filter((q) => q !== p && q.sim.hp > 0)
          .sort(
            (a, b) =>
              Math.hypot(a.sim.x - s.x, a.sim.z - s.z) -
              Math.hypot(b.sim.x - s.x, b.sim.z - s.z),
          )[0];
        if (q) {
          const d = Math.atan2(q.sim.x - s.x, q.sim.z - s.z) - s.angle;
          const turn = Math.atan2(Math.sin(d), Math.cos(d));
          s.angle += clamp(turn * 4.5, 3.2) * dt;
          fwd = Math.hypot(q.sim.x - s.x, q.sim.z - s.z) > 5 ? 1 : -0.4;
          strafe = Math.sin(t * 1.8 + p.id * 2.1);
          fire = Math.abs(turn) < 0.25;
          if (Math.random() < 0.015) shift = true;
          if(s.ammo?.left===0)[fwd,strafe]=reposition(p,t);
        }
      } else {
        if (Number.isFinite(p.aim) && p.aim !== 0) {
          s.angle -= p.aim;
          p.aim = 0;
        }
        if (turnKeys) s.angle += turnKeys * dt * 2.9;
      }
      if (shift && s.clock <= 0) {
        s.clock = 1.65;
        s.charge = 0.23;
        s.guard = Math.max(s.guard, 0.24);
        const mx = fwd * Math.sin(s.angle) - strafe * Math.cos(s.angle);
        const mz = fwd * Math.cos(s.angle) + strafe * Math.sin(s.angle);
        const len = Math.hypot(mx, mz);
        s.vx = len > 0.05 ? (mx / len) * 11.4 : Math.sin(s.angle) * 11.4;
        s.vy = s.vy;
        s.origin = len > 0.05 ? (mz / len) * 11.4 : Math.cos(s.angle) * 11.4;
      }
      s.clock -= dt;
      s.charge -= dt;
      if (s.progress > 0) s.progress = Math.max(0, s.progress - dt);
      // Jump
      if (act && s.y <= 0.7) s.vy = 8.4;
      s.vy -= 22 * dt;
      s.y = Math.max(0.68, s.y + s.vy * dt);
      if (s.y <= 0.68) s.vy = 0;
      const dx = Math.sin(s.angle),
        dz = Math.cos(s.angle);
      let vx = 0,
        vz = 0;
      if (s.charge > 0) {
        const taper = 0.55 + 0.45 * (s.charge / 0.23);
        vx = s.vx * taper;
        vz = s.origin * taper;
      } else {
        const mx = fwd * dx - strafe * dz,
          mz = fwd * dz + strafe * dx,
          len = Math.max(1, Math.hypot(mx, mz));
        vx = (mx / len) * 6.4;
        vz = (mz / len) * 6.4;
      }
      const nx = clamp(s.x + vx * dt, 14.4),
        nz = clamp(s.z + vz * dt, 11.4);
      if (!blocked(crates, nx, s.z, 1.35)) s.x = nx;
      if (!blocked(crates, s.x, nz, 1.35)) s.z = nz;
      // Powerup pickup at center/sides (rotates every 10s)
      const pSlot = Math.floor(t / 10) % 3;
      const px = (pSlot - 1) * 9.2,
        pz = 0;
      if (t % 10 > 1.5 && Math.hypot(s.x - px, s.z - pz) < 1.15 && s.progress <= 0) {
        s.progress = 6.5;
        fx({ x: px, y: 1, z: pz }, 0x33ffee);
      }
      if (fire && s.delay <= 0 && p.stun<=0 && shoot(s,6)) {
        const spread = s.progress > 0 ? [-0.14, 0, 0.14] : [0];
        for (const off of spread) {
          const a = s.angle + off;
          shots.push({
            owner: p.id,
            x: s.x + Math.sin(a) * 0.55,
            z: s.z + Math.cos(a) * 0.55,
            dx: Math.sin(a) * 20,
            dz: Math.cos(a) * 20,
            ttl: 1.55,
          });
        }
        s.delay = s.progress > 0 ? 0.32 : 0.42;
      }
    }
    p.face = s.angle;
  }
  if (game === "climb" || game === "deep") {
    for (let i = 0; i < players.length; i++)
      for (let j = i + 1; j < players.length; j++) {
        const a = players[i].sim,
          b = players[j].sim,
          dx = b.x - a.x,
          dy = b.y - a.y,
          d = Math.hypot(dx, dy);
        if (d < 0.85 && d > 0.01) {
          const push = (0.85 - d) * 3.5;
          a.vx -= (dx / d) * push;
          b.vx += (dx / d) * push;
          if (game === "deep") {
            a.vy -= (dy / d) * push * 0.6;
            b.vy += (dy / d) * push * 0.6;
          }
        }
      }
  }
  if (game === "rally") {
    for (let i = 0; i < players.length; i++)
      for (let j = i + 1; j < players.length; j++) {
        const a = players[i],
          b = players[j];
        if (a.finishTime || b.finishTime) continue;
        const dx = b.sim.x - a.sim.x,
          dz = b.sim.z - a.sim.z;
        if (Math.abs(dx) > 1.57 || Math.abs(dz) > 2.94) continue;
        if (1.57 - Math.abs(dx) < 2.94 - Math.abs(dz)) {
          const push = (Math.sign(dx) || 1) * (1.57 - Math.abs(dx)) * 0.5;
          a.sim.x -= push;
          b.sim.x += push;
          a.sim.vx -= push * 3;
          b.sim.vx += push * 3;
        } else {
          const back = dz > 0 ? b : a;
          back.sim.z += 2.94 - Math.abs(dz);
          back.sim.vx +=
            (Math.sign(back.sim.x - (back === a ? b : a).sim.x) || 1) * 0.52;
        }
      }
  }
  if (air || game === "depot") {
    for (let i = shots.length - 1; i >= 0; i--) {
      const b = shots[i];
      b.ttl -= dt;
      b.x += b.dx * dt;
      b.z += b.dz * dt;
      if (air) {
        b.x = wrap(b.x, 13);
        b.z = wrap(b.z, 8.5);
      }
      if (
        b.ttl <= 0 ||
        (!air &&
          (Math.abs(b.x) > 15 ||
            Math.abs(b.z) > 12 ||
            blocked(crates, b.x, b.z, 1.07)))
      ) {
        shots.splice(i, 1);
        continue;
      }
      const target = players.find(
        (q) =>
          q.id !== b.owner && (air || q.sim.y<1.6) &&
          q.sim.hp > 0 &&
          q.sim.guard <= 0 &&
          Math.hypot(q.sim.x - b.x, q.sim.z - b.z) < (air ? 0.8 : 0.61),
      );
      if (!target) continue;
      const owner = players.find((p) => p.id === b.owner);
      if (owner) owner.sim.points++;
      target.sim.guard = 1.4;
      target.sim.hp--;
      target.stun = 0.19;
      fx({ ...target.sim }, 0xff8844);
      shots.splice(i, 1);
    }
    for (const p of players) p.metric = -p.sim.hp * 100 - p.sim.points;
  }
  return players.filter((p) => p.sim.hp <= 0);
}
