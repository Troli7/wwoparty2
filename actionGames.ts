import type { Driver, Shot } from "./simulation";
import { board, roll } from "./festival";

export const actionRules = {
  train_heist: [
    "Napad na Pociąg",
    "Zbieraj worki złota (+2 pkt). Kucaj pod belkami, przeskakuj rury i spychaj rywali. Masz 3 życia!",
  ],
  sinking_ship: [
    "Tonący Liniowiec",
    "Uciekaj w stronę dziobu! Przeskakuj meble i zepchnij rywali do lodowatego oceanu. Masz 2 życia.",
  ],
  sky_drop: [
    "Walka o Spadochrony",
    "Trzy skoki, za mało spadochronów! Złap plecak lub odbierz go rywalowi. Otwarcie daje 3 pkt, brak plecaka kosztuje życie.",
  ],
  derby: [
    "Demolition Derby",
    "Rozbijaj boki i tył aut rywali. Zderzenia czołowe odbijają oba auta. Uważaj na wybuchowe beczki!",
  ],
  demolition: [
    "Wyburzanie",
    "Wysadzaj platformy pod rywalami. Gdy runie dolna podpora, spada też płyta nad nią. Masz 2 życia!",
  ],
} as const;
export type ActionGame = keyof typeof actionRules;
export const isAction = (g: string): g is ActionGame =>
  Object.hasOwn(actionRules, g);
export const actionTimes: Record<ActionGame, number> = {
  train_heist: 58,
  sinking_ship: 58,
  sky_drop: 55,
  derby: 58,
  demolition: 56,
};
export const actionControls: Record<ActionGame, [string, string][]> = {
  train_heist: [
    ["WASD", "Bieg"],
    ["Shift", "Kucanie"],
    ["Spacja", "Skok"],
    ["LPM", "Pchnięcie"],
  ],
  sinking_ship: [
    ["WASD", "Bieg"],
    ["Spacja", "Skok"],
    ["Shift", "Zryw"],
    ["LPM", "Pchnięcie"],
  ],
  sky_drop: [
    ["WASD", "Lot"],
    ["Shift", "Zryw"],
    ["LPM", "Kradzież"],
  ],
  derby: [
    ["W / S", "Gaz / wsteczny"],
    ["A / D", "Skręt"],
    ["Shift / Spacja", "Nitro"],
  ],
  demolition: [
    ["WASD", "Bieg"],
    ["Spacja", "Skok"],
    ["Shift", "Zryw"],
    ["LPM", "Rzut dynamitem"],
  ],
};
export const actionTips: Record<ActionGame, string> = {
  train_heist: "Niebieska belka? Przytrzymaj Shift. Pomarańczowa rura? Skacz!",
  sinking_ship: "Biegnij pod górę i zachowaj zryw na ostatnią chwilę.",
  sky_drop: "Po kradzieży masz 1,2 s ochrony. Uciekaj z tłumu!",
  derby: "Celuj w bok przeciwnika i włącz nitro tuż przed kontaktem.",
  demolition: "Pomarańczowa płyta zaraz runie. Skocz z rozbiegu przez wyrwę!",
};

const dt = 1 / 60,
  tau = 2 * Math.PI;
const clamp = (v: number, l: number) => Math.max(-l, Math.min(l, v));
type Sim = Driver["sim"];
type Point = { x: number; z: number };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const circle = (a: number, r: number) => ({
  x: r * Math.sin(a),
  z: r * Math.cos(a),
});
const loot = (seed: number, index: number) => ({
  x: 3.6 * roll(seed, index) - 1.8,
  z: ((index % 6) - 2.5) * 7 + 3 * roll(seed, index + 300) - 1.5,
  index,
});

export function initActionBoard(seed: number, g: ActionGame) {
  const b = board();
  if (g === "train_heist")
    b.ore = Array.from({ length: 6 }, (_, i) => loot(seed, i));
  if (g === "sky_drop") b.tiles = [0, 17, 0, 0];
  if (g === "derby") b.tiles = [5];
  if (g === "demolition") b.tiles = Array(72).fill(0);
  return b;
}
export function spawnAction(g: ActionGame, s: Sim, i: number, n: number) {
  const a = (tau * i) / Math.max(1, n);
  Object.assign(s, circle(a, 6), {
    slot: i,
    angle: a + Math.PI,
    y: 0.68,
    vx: 0,
    vy: 0,
    guard: 0,
    clock: 0,
    delay: 0,
    charge: 0,
    points: 0,
    progress: 0,
    origin: 0,
    fall: false,
    levels: [0, 0, 0],
    hp: g === "derby" ? 4 : g === "demolition" || g === "sinking_ship" ? 2 : 3,
  });
  if (g === "train_heist")
    Object.assign(s, {
      x: ((i % 2) - 0.5) * 2,
      z: 10.5 - 7 * Math.floor(i / 2),
      angle: Math.PI,
    });
  if (g === "sinking_ship")
    Object.assign(s, {
      x: ((i % 5) - 2) * 2.25,
      z: 5 + 3 * Math.floor(i / 5),
      angle: Math.PI,
    });
  if (g === "derby") {
    s.x *= 1.75;
    s.z *= 1.28;
  }
  if (g === "demolition") {
    s.y += 3.2;
    s.x = Math.round(s.x / 2.5 - 0.5) * 2.5 + 1.25;
    s.z = Math.round(s.z / 2.5 - 0.5) * 2.5 + 1.25;
  }
}

// Shared analytical trajectories keep the collision and drawing clocks aligned.
export function trainGates(t: number) {
  const gates = [];
  for (let i = Math.max(0, Math.floor((t - 11) / 3)); i <= (t - 4) / 3; i++) {
    const z = -30 + (t - 4 - i * 3) * 10;
    if (z < 24) gates.push({ z, high: i % 2 === 0 });
  }
  return gates;
}
export function liner(t: number, seed: number) {
  const f = Math.min(1, Math.max(0, (t - 4.5) / 53.5)),
    slope = Math.tan((f * Math.PI) / 5);
  const debris = [];
  for (
    let i = Math.max(0, Math.floor((t - 14) / 1.15));
    i <= (t - 5) / 1.15;
    i++
  ) {
    const age = t - 5 - i * 1.15,
      z = -16 + age * (4 + f * 4) + age * age * 0.42;
    if (z < 17)
      debris.push({
        x: (roll(seed, i) * 2 - 1) * 5.4,
        z,
        kind: i % 3,
        r: i % 3 === 2 ? 1.42 : 1,
      });
  }
  return { slope, water: 17 - 30 * f, debris };
}
export const slab = (i: number) => ({
  x: ((i % 6) - 2.5) * 2.5,
  z: (Math.floor((i % 36) / 6) - 2.5) * 2.5,
  y: i >= 36 ? 3.2 : 0,
});
const cell = ({ x, z }: Point) =>
  Math.max(Math.abs(x), Math.abs(z)) >= 7.5
    ? -1
    : Math.floor(x / 2.5 + 3) + 6 * Math.floor(z / 2.5 + 3);
export type Dynamite = Shot & { tier: number; start: number };
export function fuse(d: Dynamite) {
  const u = Math.max(0, d.ttl / 1.25);
  return {
    x: d.x + d.dx * d.ttl,
    z: d.z + d.dz * d.ttl,
    y: d.tier * 3.2 + 0.16 + (d.start - d.tier * 3.2) * u + 7 * u * (1 - u),
  };
}
function nearest<A extends Point>(s: Point, items: A[]) {
  let best: A | undefined,
    min = Infinity;
  for (const o of items) {
    const d = distance(s, o);
    if (d < min) {
      min = d;
      best = o;
    }
  }
  return best;
}
export function simulateAction<P extends Driver>(
  game: ActionGame,
  players: P[],
  shots: Shot[],
  t: number,
  seed: number,
  b: ReturnType<typeof board>,
  fx: (p: { x: number; y: number; z: number }, c: number) => void,
): P[] {
  const live = players.filter((p) => !p.out && p.sim.hp > 0);
  const train = game === "train_heist",
    ship = game === "sinking_ship",
    sky = game === "sky_drop",
    cars = game === "derby",
    demo = game === "demolition";
  const gates = train ? trainGates(t) : [],
    deck = liner(ship ? t : 0, seed);
  const bombs = shots as Dynamite[];
  if (sky) {
    const wave = Math.min(3, 1 + Math.floor(t / (55 / 3)));
    if (wave !== b.tiles[0]) {
      const count = Math.max(1, Math.ceil(players.length * 0.6));
      b.tiles = [wave, 17, count, 0];
      b.ore = Array.from({ length: count }, (_, index) => ({
        ...circle(
          (tau * index) / count + roll(seed, wave) * tau,
          count === 1 ? 0 : 3.6,
        ),
        index,
      }));
      for (const { sim: s } of live) {
        s.origin = 0;
        s.guard = 0;
      }
    }
    const left = Math.max(0, 17 - t + ((wave - 1) * 55) / 3);
    if (b.tiles[1] > 0 && left === 0)
      for (const { sim: s } of live) {
        if (s.origin) s.points += 3;
        else s.hp--;
        fx(s, s.origin ? 0xffdd42 : 0xff6142);
      }
    b.tiles[1] = left;
    b.tiles[3] = left === 0 ? 1 : 0;
  }
  if (train) {
    for (let i = b.tiles.length - 2; i >= 0; i -= 2)
      if (t >= b.tiles[i]) {
        b.ore.push(loot(seed, b.tiles[i + 1]));
        b.tiles.splice(i, 2);
      }
  }
  if (cars && t >= b.tiles[0]) {
    const index = Math.round(b.tiles[0]);
    b.tiles[0] += 4;
    if (b.ore.length < 5)
      for (let k = 0; k < 16; k++) {
        const o = {
          x: 21 * roll(seed, index * 50 + k) - 10.5,
          z: 15 * roll(seed, index * 50 + k + 20) - 7.5,
          index,
        };
        if (
          live.every((p) => distance(o, p.sim) > 3) &&
          b.ore.every((a) => distance(o, a) > 3)
        ) {
          b.ore.push(o);
          break;
        }
      }
  }
  const blast = (o: Point, y: number, r: number) => {
    fx({ ...o, y }, 0xff7722);
    for (const { sim: s } of live) {
      const d = Math.hypot(distance(s, o), s.y - y);
      if (s.guard > 0 || d >= r || s.hp <= 0) continue;
      const impulse =
        ((1 - d / r) * (cars ? 24 : 29)) / Math.max(0.25, distance(s, o));
      s.vx += (s.x - o.x) * impulse;
      s.vy += (s.z - o.z) * impulse;
      if (cars) {
        s.hp--;
        s.guard = 1;
      } else s.levels[0] = 4;
    }
  };
  if (demo) {
    for (let i = bombs.length - 1; i >= 0; i--) {
      const d = bombs[i];
      d.x += d.dx * dt;
      d.z += d.dz * dt;
      d.ttl -= dt;
      if (d.ttl > 0.55) continue;
      const landing = fuse(d);
      for (let j = d.tier * 36; j < (d.tier + 1) * 36; j++) {
        if (b.tiles[j] === 2 || distance(slab(j), landing) > 2.2) continue;
        b.tiles[j] = d.ttl <= 0 ? 2 : 1;
        if (j < 36 && b.tiles[j + 36] !== 2) b.tiles[j + 36] = b.tiles[j];
      }
      if (d.ttl <= 0) {
        blast(d, d.tier * 3.2 + 0.5, 3.8);
        bombs.splice(i, 1);
      }
    }
  }
  for (const p of live) {
    const s = p.sim;
    if (s.hp <= 0) continue;
    for (const key of ["guard", "clock", "delay", "charge"] as const)
      s[key] = Math.max(0, s[key] - dt);
    const held = (k: string, a: string) =>
      Number(p.keys.has(k) || p.keys.has(a));
    let dx = held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft"),
      dz = held("KeyS", "ArrowDown") - held("KeyW", "ArrowUp");
    let jump = p.taps.has("Space"),
      attack = p.taps.has("KeyF"),
      shift =
        !!held("ShiftLeft", "ShiftRight") ||
        p.taps.has("ShiftLeft") ||
        p.taps.has("ShiftRight");
    const others = live
      .filter((q) => q !== p && q.sim.hp > 0)
      .map((q) => q.sim);
    const rival = nearest(
      s,
      others.filter((q) => !sky || s.origin || q.origin),
    );
    const range = rival ? distance(s, rival) : Infinity;
    if (p.bot) {
      let target: Point | undefined = rival;
      attack = range < 1.85 && t > 4.5 + roll(seed, p.id);
      if (train) {
        target = nearest(s, b.ore) ?? { x: 0, z: 7 * ((p.id % 6) - 2.5) };
        for (const g of gates)
          if (s.z - g.z < 4 && s.z - g.z > -0.7) {
            if (g.high) shift = true;
            else jump = true;
          }
        if (
          Math.abs(s.z - Math.round(s.z / 7) * 7) < 2.1 &&
          !shift &&
          !gates.some((g) => g.high && s.z - g.z > 0 && s.z - g.z < 10)
        )
          jump = true;
        if (Math.abs(s.x) > 1.95) target = { x: 0, z: s.z };
      } else if (ship) {
        target = {
          x: 4 * Math.sin(t * 0.6 + p.id),
          z: -Math.min(14, 3 + t * 0.24),
        };
        jump = deck.debris.some(
          (o) =>
            Math.abs(o.x - s.x) < o.r + 0.3 && s.z > o.z && s.z - o.z < 3.6,
        );
        shift = deck.water - s.z < 3;
      } else if (sky) {
        if (s.origin) {
          const threat = nearest(
            s,
            others.filter((q) => !q.origin),
          );
          const a = threat
            ? Math.atan2(s.x - threat.x, s.z - threat.z)
            : t + p.id;
          target = {
            x: clamp(s.x + 4 * Math.sin(a), 9),
            z: clamp(s.z + 4 * Math.cos(a), 7),
          };
          if (distance(target, s) < 1) target = circle(t + p.id, 6);
          shift = !!threat && distance(s, threat) < 3;
        } else {
          target = nearest(s, b.ore) ?? rival;
          shift = !!target && distance(s, target) > 3;
        }
      } else if (cars && rival) {
        const aim =
          Math.atan2(
            rival.x + rival.vx * 0.22 - s.x,
            rival.z + rival.vy * 0.22 - s.z,
          ) - s.angle;
        const turn = Math.atan2(Math.sin(aim), Math.cos(aim));
        dx = -clamp(turn * 2, 1);
        dz = Math.abs(turn) > 1.4 ? 0 : -1;
        shift = Math.abs(turn) < 0.23 && range > 4;
        if (range < 2.8 && Math.hypot(s.vx, s.vy) < 3 && !s.clock)
          s.clock = 0.88;
        if (s.clock > 0) {
          dz = 1;
          dx = (p.id % 2 ? 1 : -1) * 0.52;
          shift = false;
        }
        if (range > 3 && range < 6)
          dx = clamp(dx + 0.32 * Math.sin(p.id + 2 * t), 1);
      } else if (demo) {
        attack = range < 10 && (range > 2.6 || t > 30);
        const options = Array.from(
          { length: 36 },
          (_, i) => i + (s.y >= 3.87 ? 36 : 0),
        )
          .filter((i) => !b.tiles[i])
          .map(slab);
        let best = -Infinity;
        for (const o of options) {
          const d = distance(o, s);
          if (d > 5.4) continue;
          const score =
            -d * 0.35 -
            Math.abs((rival ? distance(o, rival) : 4) - 4.5) -
            bombs.reduce(
              (sum, bomb) => sum + Math.max(0, 4 - distance(o, fuse(bomb))) * 5,
              0,
            );
          if (score > best) {
            best = score;
            target = o;
          }
        }
        jump = !!target && distance(s, target) > 3;
      }
      if (!cars && target) {
        dx = target.x - s.x;
        dz = target.z - s.z;
        if (Math.hypot(dx, dz) < 0.25) dx = dz = 0;
      }
    }
    if (cars) {
      s.angle -= dx * dt * 2.85;
      const ax = Math.sin(s.angle),
        az = Math.cos(s.angle);
      const forward = ax * s.vx + az * s.vy;
      const thrust = clamp(-dz * 10 - forward, 5) * 4;
      s.vx += (ax * thrust - (s.vx - forward * ax) * 5) * dt;
      s.vy += (az * thrust - (s.vy - forward * az) * 5) * dt;
      if ((shift || jump) && !s.delay) {
        s.delay = 2.8;
        s.charge = 0.35;
        s.vx += ax * 8;
        s.vy += az * 8;
      }
      s.x += s.vx * dt;
      s.z += s.vy * dt;
      if (Math.abs(s.x) > 12.1) {
        s.x = clamp(s.x, 12.1);
        s.vx *= -0.65;
      }
      if (Math.abs(s.z) > 9.1) {
        s.z = clamp(s.z, 9.1);
        s.vy *= -0.65;
      }
      continue;
    }
    const len = Math.hypot(dx, dz);
    if (len) {
      dx /= len;
      dz /= len;
      s.angle = Math.atan2(dx, dz);
    }
    if (!train && shift && len && !s.delay) {
      s.delay = 1.65;
      s.charge = 0.17;
    }
    if (train) s.charge = shift ? 1 : 0;
    const speed =
      train && shift ? 2.8 : !train && s.charge ? 15 : sky ? 6.6 : 6.25;
    const blend = s.charge && !train ? 0.32 : 0.105;
    s.vx += (dx * speed - s.vx) * blend;
    s.vy += (dz * speed + deck.slope * 6.6 - s.vy) * blend;
    s.x += s.vx * dt;
    s.z += s.vy * dt;
    if (sky) {
      s.x = clamp(s.x, 10);
      s.z = clamp(s.z, 8);
      s.y = 0.68 + (s.origin ? b.tiles[3] * 1.3 : 0);
    }
    if (ship) s.z = Math.max(-15.5, s.z);
    const idx = cell(s);
    const floor = demo
      ? idx < 0
        ? -100
        : s.y >= 3.88 - 1e-5 && b.tiles[idx + 36] !== 2
          ? 3.2
          : b.tiles[idx] !== 2
            ? 0
            : -100
      : 0;
    if (!sky) {
      if (jump && !s.fall && !(train && shift)) s.levels[0] = 8.6;
      s.levels[0] -= 20 * dt;
      const h = (demo ? s.y - 0.68 : s.progress) + s.levels[0] * dt;
      s.fall = h > floor + 1e-6;
      if (!s.fall) s.levels[0] = 0;
      s.progress = Math.max(floor, h);
      s.y =
        0.68 +
        s.progress -
        s.z * deck.slope -
        (train && shift && !s.fall ? 0.21 : 0);
    }
    if (train || (sky && !b.tiles[3] && !s.origin)) {
      const i = b.ore.findIndex((o) => distance(s, o) < 0.93);
      if (i >= 0) {
        const o = b.ore.splice(i, 1)[0];
        fx(s, 0xffdd42);
        if (train) {
          s.points += 2;
          b.tiles.push(t + 5, o.index + 6);
        } else {
          s.origin = 1;
          s.guard = 1.2;
        }
      }
    }
    if (attack && !s.clock && demo && t > 3.3) {
      const a =
        p.bot && rival ? Math.atan2(rival.x - s.x, rival.z - s.z) : s.angle;
      const reach = p.bot ? Math.min(range, 7) : 5;
      const x = clamp(s.x + reach * Math.sin(a), 7.4),
        z = clamp(s.z + reach * Math.cos(a), 7.4);
      const tier = s.y >= 3.87 && b.tiles[cell({ x, z }) + 36] !== 2 ? 1 : 0;
      bombs.push({
        x: s.x,
        z: s.z,
        dx: (x - s.x) / 1.25,
        dz: (z - s.z) / 1.25,
        ttl: 1.25,
        owner: p.id,
        tier,
        start: s.y + 0.55,
      });
      s.clock = 2.35 + (p.bot ? roll(seed, p.id) * 1.6 : 0);
    } else if (
      attack &&
      !s.clock &&
      rival &&
      range < 2 &&
      t > 4.5 &&
      !rival.guard &&
      !demo
    ) {
      if (sky && !s.origin && !b.tiles[3]) {
        s.origin = 1;
        rival.origin = 0;
        s.guard = 1.2;
        s.clock = 0.65;
        fx(s, 0xffdd44);
      }
      if (!sky && Math.abs(s.y - rival.y) < 1.9) {
        s.clock = 1;
        rival.guard = 0.55;
        rival.vx += train
          ? 16 * (Math.sign(rival.x - s.x) || 1)
          : 8 * (rival.x - s.x);
        rival.vy += ship ? 22 : 4 * (rival.z - s.z);
        fx(rival, 0xffb955);
      }
    }
    if (
      ship &&
      !s.guard &&
      s.progress < 1 &&
      deck.debris.some((o) => distance(s, o) < o.r)
    ) {
      s.vy += 25;
      s.guard = 0.8;
      fx(s, 0xd78e55);
    }
    const hit =
      train &&
      !s.guard &&
      gates.some(
        (g) =>
          Math.abs(s.z - g.z) < 0.47 &&
          (g.high ? !shift || s.progress > 0.1 : s.progress < 0.72),
      );
    if (
      train &&
      t > 4.5 &&
      s.progress < 0.34 &&
      Math.abs(s.z) < 18 &&
      Math.abs(s.z - Math.round(s.z / 7) * 7) < 0.18 &&
      !s.guard
    ) {
      s.vy = -Math.sign(s.vy) * 9;
    }
    if (
      hit ||
      (train && (Math.abs(s.x) > 2.6 || Math.abs(s.z) > 20.9)) ||
      (ship && (Math.abs(s.x) > 6.6 || s.z >= deck.water)) ||
      (demo && s.y < -3.5)
    ) {
      fx(s, ship ? 0x77ddff : 0xff5922);
      if (--s.hp > 0) {
        const safe = b.tiles.flatMap((v, i) => (!v ? [i] : []));
        if (demo && !safe.length) {
          s.hp = 0;
          continue;
        }
        const pos = demo
          ? slab(
              safe[
                Math.floor(roll(seed, p.id + Math.floor(t * 60)) * safe.length)
              ],
            )
          : { x: ((p.id % 3) - 1) * 0.9, z: ship ? -14.7 : 3.5, y: 0 };
        Object.assign(s, pos, {
          y: 0.68 + pos.y - pos.z * deck.slope,
          vx: 0,
          vy: 0,
          progress: pos.y,
          fall: false,
          guard: 1.5,
          charge: 0,
          levels: [0, 0, 0],
        });
      }
    }
  }
  if (cars) {
    for (let i = 0; i < live.length; i++) {
      const a = live[i].sim;
      for (const { sim: c } of live.slice(i + 1)) {
        const d = distance(a, c);
        if (d > 1.95 || !a.hp || !c.hp) continue;
        const x = d ? (c.x - a.x) / d : 1,
          z = d ? (c.z - a.z) / d : 0;
        const va = a.vx * x + a.vy * z,
          vc = -c.vx * x - c.vy * z,
          closing = va + vc;
        const fa = Math.sin(a.angle) * x + Math.cos(a.angle) * z,
          fc = -Math.sin(c.angle) * x - Math.cos(c.angle) * z;
        const ram = (driver: Sim, victim: Sim) => {
          if (victim.guard || t < 4.5) return 0;
          victim.hp--;
          victim.guard = 1;
          driver.points++;
          fx(victim, 0xff6321);
          return 8;
        };
        let impulse = Math.max(0, closing * 0.9) + (1.95 - d) * 0.75;
        if (closing > 4.5) {
          if (fa > 0.64 && fc < 0.55 && va > 4) impulse += ram(a, c);
          else if (fc > 0.64 && fa < 0.55 && vc > 4) impulse += ram(c, a);
        }
        a.vx -= x * impulse;
        a.vy -= z * impulse;
        c.vx += x * impulse;
        c.vy += z * impulse;
      }
    }
    for (let i = b.ore.length - 1; i >= 0; i--)
      if (live.some((p) => p.sim.hp > 0 && distance(p.sim, b.ore[i]) < 1.45))
        blast(b.ore.splice(i, 1)[0], 0.68, 4.4);
  }
  for (const p of live) {
    const s = p.sim;
    p.face = s.angle;
    p.metric =
      -(s.hp * 100 + s.points * (cars ? 15 : 10)) +
      (ship ? s.z : demo ? -s.y : 0);
  }
  return live.filter((p) => p.sim.hp <= 0);
}
