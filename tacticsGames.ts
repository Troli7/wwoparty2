import type { Driver, Shot } from "./simulation";
import { board, roll } from "./festival";

export const tacticsRules = {
  boss_prophunt: [
    "Chowany: Prop Hunt (1 vs Reszta)",
    "Ukryj się jako mebel do końca rundy. Łowca ma 6 szans na pomyłkę. Co 10 sekund kryjówki rozbłysną złotem!",
  ],
  bounty_hunt: [
    "Łowca Głów",
    "Znajdź swój cel w tłumie. Trafienie daje 5 pkt, pomyłka ogłusza. Masz 3 życia.",
  ],
  roulette_gun: [
    "Rosyjska Ruletka",
    "Pusta komora przy strzale w siebie daje 2 pkt i kolejny ruch. Traf rywala za 3 pkt lub oddaj mu kolejkę.",
  ],
  defuse: [
    "Saperzy: Gorąca Linia",
    "Przetnij przewody w dobrej kolejności. Zyskasz 7 sekund i 2 pkt, a rywal straci 2 sekundy. Pomyłka oznacza wybuch!",
  ],
  auction: [
    "Licytacja Cieni",
    "Masz 100 żetonów na pięć licytacji. Wszyscy płacą, najwyższa oferta wygrywa. Remis anuluje nagrodę.",
  ],
} as const;
export type TacticsGame = keyof typeof tacticsRules;
export const isTactics = (g: string): g is TacticsGame =>
  Object.hasOwn(tacticsRules, g);
export const tacticsTimes: Record<TacticsGame, number> = {
  boss_prophunt: 65,
  bounty_hunt: 62,
  roulette_gun: 68,
  defuse: 60,
  auction: 62,
};
export const tacticsControls: Record<TacticsGame, [string, string][]> = {
  boss_prophunt: [
    ["WASD", "Ruch"],
    ["Spacja", "Zmień postać"],
    ["Shift", "Sprint"],
    ["LPM", "Cios łowcy"],
  ],
  bounty_hunt: [
    ["WASD", "Ruch"],
    ["LPM", "Cios"],
  ],
  roulette_gun: [
    ["A", "Strzał w siebie"],
    ["D", "Strzał w rywala"],
    ["Klik", "Wybór celu"],
  ],
  defuse: [["Klik", "Wybierz rywala i przecinaj przewody"]],
  auction: [["Klik", "Ustaw i zatwierdź ofertę"]],
};
export const tacticsTips: Record<TacticsGame, string> = {
  boss_prophunt: "Wciśnij Shift, by zerwać kamuflaż i uciec przed łowcą.",
  bounty_hunt: "Podejdź bliżej niż przechodnie. Cios trafia najbliższą osobę.",
  roulette_gun: "Obserwuj liczbę nabojów i pozostałych komór.",
  defuse:
    "Zapas czasu nie przekroczy 22 sekund. Atakuj rywali z krótkim lontem.",
  auction:
    "Zostaw żetony na kolejne rundy. Przy równej liczbie punktów decydują żetony.",
};

type Sim = Driver["sim"];
type Board = ReturnType<typeof board>;
type Point = { x: number; z: number };
type Fx = (p: Point & { y: number }, c: number) => void;
type Action = { action: string; targetId?: number; amount?: number };
const dt = 1 / 60,
  tau = Math.PI * 2,
  gold = 0xffc33e,
  red = 0xff3820;
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const circle = (a: number, r: number) => ({
  x: r * Math.sin(a),
  z: r * Math.cos(a),
});
const alive = (p: Driver) => !p.out && p.sim.hp > 0;
const nearest = (s: Point, others: Driver[]) =>
  others.sort((a, b) => dist(s, a.sim) - dist(s, b.sim))[0];
const chests = [
  { name: "Złota Skrzynia", points: 40, chips: 0, color: 0xffae28 },
  { name: "Skarb Króla", points: 60, chips: 0, color: 0xac6aff },
  { name: "Kradzież", points: 0, chips: 25, color: 0x26efad },
  { name: "Przeklęta Pułapka", points: -20, chips: 0, color: 0xff3535 },
  { name: "Złoty Klucz", points: 50, chips: 0, color: 0xffe26b },
];
export function auctionChestInfo(chestKind: number) {
  const c = chests[chestKind] ?? chests[0];
  const reward = c.chips
    ? "+25 żetonów"
    : (c.points > 0 ? "+" : "") + c.points + " pkt";
  return { ...c, reward, label: c.name };
}
function kind(seed: number, round: number) {
  return [0, 1, 2, 3, 4].sort(
    (a, b) => roll(seed, a + 301) - roll(seed, b + 301),
  )[round - 1];
}
export function bountyNpcPos(seed: number, idx: number, t: number) {
  const u = roll(seed, idx + 44),
    v = roll(seed, idx + 70);
  const a = tau * u + t * (0.19 + 0.18 * v) * (idx % 2 ? 1 : -1);
  const r = 2.7 + 4.4 * roll(seed, idx + 99) + 0.55 * Math.sin(t * 0.73 + idx);
  const x = 1.42 * r * Math.sin(a),
    z = r * Math.cos(a);
  const dr = 0.55 * 0.73 * Math.cos(t * 0.73 + idx),
    da = (0.19 + 0.18 * v) * (idx % 2 ? 1 : -1);
  return {
    x,
    z,
    angle: Math.atan2(
      1.42 * (dr * Math.sin(a) + r * da * Math.cos(a)),
      dr * Math.cos(a) - r * da * Math.sin(a),
    ),
    color: Math.floor(u * 10),
    hat: Math.floor(v * 4),
  };
}

export function initTacticsBoard(seed: number, g: TacticsGame) {
  const b = board();
  if (g === "boss_prophunt")
    b.ore = Array.from({ length: 18 }, (_, i) => ({
      x: ((i % 6) - 2.5) * 3.6 + roll(seed, i) * 1.6 - 0.8,
      z: (Math.floor(i / 6) - 1) * 5 + roll(seed, 60 + i) * 2 - 1,
      index: Math.floor(4 * roll(seed, 30 + i)),
    }));
  if (g === "roulette_gun") b.tiles = [-1, 0, 6, 2, 0, -1, 330];
  if (g === "auction") b.tiles = [1, 0, kind(seed, 1), 450, -1, 0];
  return b;
}
export function spawnTactics(
  g: TacticsGame,
  s: Sim,
  i: number,
  n: number,
  team = 0,
) {
  const a = (tau * i) / Math.max(1, n),
    hunt = g === "boss_prophunt",
    bounty = g === "bounty_hunt";
  Object.assign(s, circle(a, hunt ? 6.6 : bounty ? 7.5 : 5), {
    slot: i,
    angle: a + Math.PI,
    y: 0.68,
    vx: 0,
    vy: 0,
    guard: 0,
    clock: 0,
    delay: 0,
    progress: 0,
    hp: bounty ? 3 : hunt && team === 2 ? 6 : 1,
    charge: g === "defuse" ? 16 : 0,
    points: 0,
    origin: g === "auction" ? 100 : bounty ? -1 : 0,
    levels: [0, 0],
    fall: false,
  });
  if (hunt && team === 2) s.x = s.z = 0;
  else if (hunt || bounty) s.x *= 1.38;
}

function explode(p: Driver, fx: Fx) {
  p.sim.hp = p.sim.charge = 0;
  fx(p.sim, 0xff6319);
}
// Keep the opening choice off the broadcast board until the first shot.
const opening = new WeakMap<Board, Action>();
const lastSeat = new WeakMap<Board, number>();
function fire(p: Driver, live: Driver[], b: Board, data: Action, fx: Fx) {
  const a = b.tiles,
    self = data.action === "shoot_self";
  const rival =
    live.find((q) => q !== p && q.id === data.targetId) ??
    live[(live.indexOf(p) + 1) % live.length];
  const target = self ? p : rival;
  const hit = Math.random() < a[3] / a[2];
  lastSeat.set(b, p.sim.slot);
  a[1] = 1;
  a[2]--;
  a[4] = hit ? 2 : 1;
  a[5] = target.id;
  a[6] = 84;
  if (hit) {
    a[3]--;
    explode(target, fx);
    if (!self) p.sim.points += 3;
  } else if (self) p.sim.points += 2;
  if (!a[2] || !a[3]) {
    a[2] = 6;
    a[3] = 2;
  }
}
export function handleTacticsAction<P extends Driver>(
  game: TacticsGame,
  players: P[],
  b: Board,
  playerId: number,
  data: Action,
  fx: Fx,
): void {
  const live = players.filter(alive),
    p = live.find((q) => q.id === playerId);
  if (!p || !data) return;
  const s = p.sim,
    a = b.tiles,
    others = live.filter((q) => q !== p);
  if (
    game === "roulette_gun" &&
    a[0] === p.id &&
    !a[1] &&
    others.length &&
    (data.action === "shoot_self" || data.action === "shoot_rival")
  ) {
    if (!a[4] && a[6] > 0) opening.set(b, { ...data });
    else fire(p, live, b, data, fx);
  }
  if (
    game === "auction" &&
    data.action === "bid" &&
    !a[1] &&
    !s.levels[1] &&
    Number.isFinite(data.amount)
  )
    s.levels = [Math.max(0, Math.min(s.origin, Math.floor(data.amount!))), 1];
  if (game !== "defuse") return;
  if (data.action === "defuse_fail") explode(p, fx);
  if (data.action === "defuse_stage") {
    s.charge = Math.min(22, s.charge + 7);
    s.points += 2;
    s.origin++;
    fx(s, gold);
    const target =
      others.find((q) => q.id === data.targetId) ?? nearest(s, others);
    if (target) {
      target.sim.charge -= 2;
      if (target.sim.charge <= 0) explode(target, fx);
      else fx(target.sim, red);
    }
  }
}

function roulette(live: Driver[], b: Board, t: number, seed: number, fx: Fx) {
  const a = b.tiles;
  if (live.length < 2) return;
  if (a[1]) {
    if (--a[6] > 0) return;
    const next = a[4] === 1 ? a[5] : a[0];
    const bySeat = [...live].sort((p, q) => p.sim.slot - q.sim.slot);
    a[0] = (
      live.find((p) => p.id === next) ??
      bySeat.find((p) => p.sim.slot > (lastSeat.get(b) ?? -1)) ??
      bySeat[0]
    ).id;
    a[1] = 0;
    a[6] = 330;
    return;
  }
  const p =
    live.find((q) => q.id === a[0]) ??
    live[Math.floor(roll(seed, 830) * live.length)];
  a[0] = p.id;
  const first = !a[4];
  a[6] = first ? Math.max(0, Math.ceil((5.5 - t) * 60)) : Math.max(0, a[6] - 1);
  let choice = first ? opening.get(b) : undefined;
  if (p.taps.has("KeyA") || p.taps.has("KeyD"))
    choice = { action: p.taps.has("KeyA") ? "shoot_self" : "shoot_rival" };
  if (first && t < 5.5) {
    if (choice) opening.set(b, choice);
    return;
  }
  if (!choice && (a[6] === 0 || (p.bot && a[6] <= 250))) {
    const threat = live
      .filter((q) => q !== p)
      .sort((x, y) => y.sim.points - x.sim.points)[0];
    choice = {
      action: p.bot && a[3] / a[2] < 0.34 ? "shoot_self" : "shoot_rival",
      targetId: p.bot ? threat.id : undefined,
    };
  }
  if (choice) {
    opening.delete(b);
    fire(p, live, b, choice, fx);
  }
}

function auction(live: Driver[], b: Board, seed: number, fx: Fx) {
  const a = b.tiles,
    [round, phase, k] = a,
    c = auctionChestInfo(k);
  if (phase) {
    if (a[3] > 0) a[3]--;
    if (!a[3] && round < 5) {
      b.tiles = [round + 1, 0, kind(seed, round + 1), 450, -1, 0];
      for (const p of live) p.sim.levels = [0, 0];
    }
    return;
  }
  for (const p of live) {
    const s = p.sim,
      u = roll(seed + round, p.id + 701);
    if (!p.bot || s.levels[1] || a[3] > 60 + 270 * u) continue;
    const remaining = Array.from({ length: 6 - round }, (_, i) =>
      auctionChestInfo(kind(seed, round + i)),
    ).reduce((v, h) => v + Math.max(0, h.points), 0);
    const budget = c.chips
      ? 8 + u * 13
      : c.points < 0
        ? 0
        : ((s.origin * c.points) / remaining) * (0.75 + 0.65 * u);
    s.levels = [Math.min(s.origin, Math.round(budget)), 1];
  }
  if (--a[3] > 0) return;
  a[1] = 1;
  a[3] = 240;
  a[5] = Math.max(0, ...live.map((p) => p.sim.levels[0]));
  const top = live.filter((p) => p.sim.levels[0] === a[5]);
  for (const p of live) p.sim.origin -= p.sim.levels[0];
  if (top.length === 1 && a[5] > 0) {
    const p = top[0];
    a[4] = p.id;
    p.sim.origin += c.chips;
    p.sim.points += c.points;
    fx(p.sim, c.color);
  }
}

// Preserve one cycle, even after a hit on a player who still has lives.
function contracts(live: Driver[], seed: number) {
  const ring = [...live].sort((a, b) => roll(seed, a.id) - roll(seed, b.id));
  for (let i = 0; i < ring.length; i++)
    ring[i].sim.origin = ring[(i + 1) % ring.length].id;
}
function move(s: Sim, x: number, z: number, speed: number, hunt: boolean) {
  const length = Math.hypot(x, z);
  if (length && speed) s.angle = Math.atan2(x, z);
  const step = (speed * dt) / (length || 1);
  const w = hunt ? 10.45 : 11.45,
    h = hunt ? 7.4 : 8.45;
  s.x = Math.max(-w, Math.min(w, s.x + x * step));
  s.z = Math.max(-h, Math.min(h, s.z + z * step));
  if (!hunt) {
    const r = Math.hypot(s.x, s.z);
    if (r > 0 && r < 1.65) {
      s.x *= 1.65 / r;
      s.z *= 1.65 / r;
    }
  }
}
function pursuit(
  live: Driver[],
  hunt: boolean,
  t: number,
  seed: number,
  b: Board,
  fx: Fx,
) {
  const hunter = live.find((p) => p.team === 2);
  if (!hunt && live.some((p) => !live.some((q) => q.id === p.sim.origin)))
    contracts(live, seed);
  const crowd = hunt
    ? []
    : Array.from({ length: 20 }, (_, i) => bountyNpcPos(seed, i, t));
  for (const p of live) {
    if (!alive(p)) continue;
    const s = p.sim,
      hiding = hunt && p.team === 1;
    const held = (k: string, a: string) =>
      Number(p.keys.has(k) || p.keys.has(a));
    let dx = held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft"),
      dz = held("KeyS", "ArrowDown") - held("KeyW", "ArrowUp"),
      attack = p.taps.has("KeyF"),
      swap = p.taps.has("Space"),
      sprint =
        !!held("ShiftLeft", "ShiftRight") ||
        p.taps.has("ShiftLeft") ||
        p.taps.has("ShiftRight");
    const others = live.filter((q) => q !== p && alive(q));
    const prey = others.find((q) => q.id === s.origin);
    if (hiding && t >= 10 && t % 10 < 0.25 && s.progress < Math.floor(t / 10)) {
      s.progress = Math.floor(t / 10);
      fx(s, gold);
    }
    if (p.bot) {
      if (hiding && hunter) {
        const flee = t > 3.7 && dist(s, hunter.sim) < 2.95;
        sprint = flee && !s.delay;
        swap = !flee && !s.origin && t > 1.3 + 2 * roll(seed, p.id);
        const cover = b.ore[(p.id * 7 + seed) % b.ore.length];
        const away = Math.atan2(s.x - hunter.sim.x, s.z - hunter.sim.z);
        const a = away + (p.id % 2 ? 1 : -1) * 0.72;
        dx = flee ? Math.sin(a) - s.x * 0.067 : cover.x + 0.95 - s.x;
        dz = flee ? Math.cos(a) - s.z * 0.08 : cover.z - s.z;
        if (!flee && Math.hypot(dx, dz) < 0.18) dx = dz = 0;
      } else if (hunt) {
        const clue = t >= 10 && t % 10 < 3.6;
        const seen = nearest(
          s,
          others.filter((q) => !q.sim.origin || clue),
        );
        const prop = b.ore[(Math.floor(t / 3) + seed) % b.ore.length];
        const goal = seen?.sim ?? prop;
        dx = goal.x - s.x;
        dz = goal.z - s.z;
        attack = t >= 4.5 && !!seen && dist(s, goal) < 1.72;
        if (!seen && dist(s, goal) < 0.75) {
          dx = dz = 0;
          attack =
            s.hp > 2 &&
            s.progress !== Math.floor(t / 3) &&
            roll(seed, Math.floor(t / 3)) < 0.24;
          if (attack) s.progress = Math.floor(t / 3);
        }
      } else if (prey) {
        dx = prey.sim.x - s.x;
        dz = prey.sim.z - s.z;
        const r = Math.hypot(s.x, s.z);
        if (r < 1.85 && dx * s.x + dz * s.z < 0) {
          const side = dx * s.z - dz * s.x >= 0 ? 1 : -1;
          dx = s.z * side;
          dz = -s.x * side;
        }
        attack = !prey.sim.guard && dist(s, prey.sim) < 1.42;
      }
    }
    if (hiding) {
      if (swap && !s.clock) {
        s.origin = s.origin
          ? 0
          : 1 + Math.floor(4 * roll(seed + p.id, Math.floor(t * 60)));
        s.clock = 0.32;
      }
      if (sprint && !s.delay) {
        s.origin = 0;
        s.charge = 0.85;
        s.delay = 4;
      }
    }
    const speed = hiding
      ? s.origin
        ? 0
        : s.charge
          ? 8
          : 4.1
      : hunt
        ? t < 4.2
          ? 0
          : 5.35
        : p.bot
          ? 4.45
          : 5;
    move(s, dx, dz, p.stun > 0 ? 0 : speed, hunt);
    if (hiding || !attack || s.clock || p.stun > 0 || t <= 4.2 || s.guard)
      continue;
    const q = nearest(s, others),
      d = q ? dist(s, q.sim) : Infinity;
    if (hunt) {
      s.clock = 0.65;
      if (q && d <= 2.1) {
        q.sim.hp = 0;
        s.points++;
        fx(q.sim, gold);
      } else {
        s.hp--;
        p.stun = 1;
        fx(s, red);
      }
    } else {
      const npc = crowd.some((o) => dist(s, o) <= Math.min(d, 1.85));
      if (p.bot && (npc || q !== prey)) continue;
      s.clock = 0.55;
      if (npc || (d <= 1.85 && q !== prey)) {
        p.stun = 1.2;
        fx(s, red);
      } else if (q && d <= 1.85 && !q.sim.guard) {
        q.sim.hp--;
        s.points += 5;
        fx(q.sim, gold);
        if (q.sim.hp) {
          const spots = Array.from({ length: 12 }, (_, i) =>
            circle((i * tau) / 12, 7.6),
          );
          const clearance = (o: Point) =>
            Math.min(
              ...live
                .filter((r) => r !== q && alive(r))
                .map((r) => dist(o, r.sim)),
            );
          Object.assign(
            q.sim,
            spots.sort((a, b) => clearance(b) - clearance(a))[0],
            { guard: 2 },
          );
          if (live.length > 2) {
            const next = live.find((r) => r.id === q.sim.origin);
            if (next && next !== p) {
              s.origin = next.id;
              q.sim.origin = next.sim.origin;
              next.sim.origin = q.id;
            }
          }
        } else s.origin = q.sim.origin;
      }
    }
  }
}

export function simulateTactics<P extends Driver>(
  game: TacticsGame,
  players: P[],
  shots: Shot[],
  t: number,
  seed: number,
  b: ReturnType<typeof board>,
  fx: Fx,
): P[] {
  const live = players.filter(alive);
  for (const p of live) {
    p.stun = Math.max(0, p.stun - dt);
    for (const k of ["clock", "delay", "guard", "charge"] as const)
      p.sim[k] = Math.max(0, p.sim[k] - dt);
  }
  if (game === "roulette_gun") roulette(live, b, t, seed, fx);
  else if (game === "auction") auction(live, b, seed, fx);
  else if (game === "defuse") {
    for (const p of live) if (!p.sim.charge) explode(p, fx);
    for (const p of live) {
      if (!p.bot || !alive(p)) continue;
      const s = p.sim,
        key = 100 * s.origin + p.id;
      s.progress += dt;
      if (s.progress < 5.5 + 3 * roll(seed, key)) continue;
      s.progress = 0;
      const rivals = live.filter((q) => q !== p && alive(q));
      const priority = (q: Driver) => q.sim.charge - 4 * roll(seed + key, q.id);
      const target = rivals.sort((a, b) => priority(a) - priority(b))[0];
      handleTacticsAction(
        game,
        live,
        b,
        p.id,
        {
          action:
            roll(seed + 219, key) < 0.046 ? "defuse_fail" : "defuse_stage",
          targetId: target?.id,
        },
        fx,
      );
    }
  } else pursuit(live, game === "boss_prophunt", t, seed, b, fx);
  for (const p of live) {
    const s = p.sim;
    p.face = s.angle;
    p.metric =
      game === "auction"
        ? -(100 * s.points + s.origin)
        : game === "boss_prophunt"
          ? p.team === 1
            ? -1
            : 0
          : -(s.points * 100 + s.hp + s.charge);
  }
  return players.filter((p) => !p.out && p.sim.hp <= 0);
}
