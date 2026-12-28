import { rowOffset, teamPace } from "./capacity";
import type { Driver, Shot } from "./simulation";
import { clamp } from "./events";
import { roll, board } from "./festival";

export const partyTeamRules = {
  team_penalty: [
    "Rzuty Karne Drużynowe",
    "Strzelec i bramkarz mają 4 sekundy na wybór strefy. Jeśli wybiorą tę samą, bramkarz broni! Po pięciu kolejkach przy remisie gracie do rozstrzygnięcia.",
  ],
  team_basket: [
    "Koszykówka Chaosu",
    "Drużynowa koszykówka! Podnieś piłkę, rzucaj do wrogiego kosza (LPM / Spacja — 2 pkt z bliska, 3 pkt z dystansu!) i odbieraj piłkę rywalom!",
  ],
  team_heist: [
    "Napad na Skarbiec",
    "Znoście sztabki złota ze skarbca do swojego opancerzonego wozu! Cios LPM wytrąca złoto wrogowi — możesz też okraść wóz rywali!",
  ],
  team_bridge: [
    "Budowniczowie Mostu",
    "Zanoś deski na swój brzeg. Złota daje dwa przęsła! Omijaj piły, bo ogłuszają i wytrącają deski. LPM odpycha i kradnie deskę.",
  ],
  boss_dragon: [
    "Legowisko Smoka (1 vs Reszta)",
    "Jeden Smok zionie ogniem (LPM) i ciska kule ognia (Spacja) z murów zamku, a Rycerze strzelają do niego z 3 balist (LPM przy baliście)!",
  ],
} as const;

export type PartyTeamGame = keyof typeof partyTeamRules;
export const isPartyTeam = (g: string): g is PartyTeamGame =>
  Object.hasOwn(partyTeamRules, g);

export const partyTeamTimes: Record<PartyTeamGame, number> = {
  team_penalty: 95,
  team_basket: 58,
  team_heist: 58,
  team_bridge: 58,
  boss_dragon: 55,
};

export const partyTeamControls: Record<PartyTeamGame, [string, string][]> = {
  team_penalty: [
    ["W + A / W + D", "Lewy / prawy górny róg"],
    ["A / D", "Lewy / prawy dolny róg"],
    ["W / Spacja", "Środek"],
    ["LPM / F", "Zatwierdź wybór"],
  ],
  team_basket: [
    ["WASD", "Bieg"],
    ["LPM / Spacja", "Rzut do kosza / Odbiór"],
    ["Shift", "Zryw"],
  ],
  team_heist: [
    ["WASD", "Bieg"],
    ["LPM", "Odbiór / Kradzież"],
    ["Shift", "Zryw"],
  ],
  team_bridge: [
    ["WASD", "Bieg"],
    ["LPM", "Pchnięcie / Kradzież / Sabotaż"],
    ["Shift", "Zryw"],
  ],
  boss_dragon: [
    ["WASD", "Lot / Bieg"],
    ["LPM", "Ogień Smoka / Strzał z balisty"],
    ["Spacja", "Kula ognia / Skok"],
    ["Shift", "Unik"],
  ],
};

export const partyTeamTips: Record<PartyTeamGame, string> = {
  team_penalty: "Pierwszy gracz drużyny broni, pozostali strzelają na zmianę. W pojedynku 1 na 1 pełnisz obie role. Zmieniaj rogi, żeby zmylić rywala!",
  team_basket: "Czerwoni rzucają do prawego kosza, Niebiescy do lewego. Przebiegnij z piłką 2 m. Zasięg 7,5 m. Obrońca w promieniu 1,5 m blokuje rzut z dystansu. Po koszu piłkę dostają rywale.",
  team_heist: "Gdy niesiesz sztabkę, biegniesz wolniej — osłaniaj kolegę z drużyny albo zakradnij się do wozu rywali!",
  team_bridge: "Z pustymi rękami wciśnij LPM w oznaczonym kręgu przy moście wroga, by zerwać przęsło. Wróć na środek przed kolejnym sabotażem.",
  boss_dragon: "Po dwóch strzałach użyj innej balisty. Każda machina potrzebuje 0,7 s na naciągnięcie cięciwy. Smok celuje w rycerza najbliższego w poziomie. Wyskocz z ognia lub uskocz z pola rażenia kuli!",
};

const dragonHealth = (n: number) => Math.min(56, 6 + n * 6);
export const flame = {
  start: -3.1, end: 6.8, near: .85, far: 3.65, warning: 39, active: 12,
  speed: 17.5, impact: .78, splash: 2.15, height: 1.6,
};
// The locked attack is a trapezoid on the courtyard floor.
export function flameSection(tiles: number[], z: number) {
  const ratio = (z - flame.start) / (flame.end - flame.start);
  const x = tiles[5] / 100 + (tiles[9] ?? 0) * ratio;
  const width = flame.near + (flame.far - flame.near) * ratio;
  return { left: x - width, right: x + width };
}
// Stop drawing steeply angled casts once the entire cone leaves the courtyard.
export function flameEnd(tiles: number[]) {
  const offset = tiles[9] ?? 0;
  const outward = Math.abs(offset) - (flame.far - flame.near);
  if (outward <= 0) return flame.end;
  const distance = 10.5 + flame.near - Math.sign(offset) * tiles[5] / 100;
  return flame.start + (flame.end - flame.start) * Math.min(1, distance / outward);
}
export function inFlame(tiles: number[], x: number, z: number) {
  if (z < flame.start || z > flameEnd(tiles)) return false;
  const {left, right} = flameSection(tiles, z);
  return x >= left && x <= right;
}
export const mill = { radius: .92, build: 5.8, depth: 1.35, sabotage: 1.35 };
export const bridgeEnd = (team: number) => team === 1 ? -mill.build : mill.build;
export function sawPosition(i: number, t: number) {
  return { x: 8.3 * Math.sin(t * 1.05 + i * Math.PI), z: i ? 1.72 : -1.72 };
}
export const plankValue = (index: number) => index === 2 ? 2 : 1;
export const ballistas = [
  [-6.2, 4.8],
  [0, 5.4],
  [6.2, 4.8],
];

export function relayCheckpoint(idx: number) {
  const a = (idx * Math.PI) / 4; // 8 checkpoints around oval
  return { x: Math.sin(a) * 8.4, z: Math.cos(a) * 5.2 };
}

export function initPartyTeamBoard(seed: number, g: PartyTeamGame) {
  const b = board();
  if (g === "team_penalty") {
    // Goals, attempts, attacking side, shooter/keeper IDs, phase, ticks,
    // revealed targets, outcome, shooter/keeper locks.
    b.tiles = [0, 0, 0, 0, 1, -1, -1, 0, penalty.aim, -1, -1, 0, 0, 0];
    b.ore = [{ x: 0, z: penalty.spot, index: 25 }];
  } else if (g === "team_basket") {
    // tiles: [redPts, bluePts, holderId(-1=free), shotTimer, shotTeam, shotVal]
    b.tiles = [0, 0, -1, 0, 0, 0];
    // ore[0] = ball pos {x, z, index: y*100}
    b.ore = [{ x: 0, z: 0, index: 65 }];
  } else if (g === "team_heist") {
    // tiles: [redGold, blueGold]
    b.tiles = [0, 0];
    // ore: gold bars on floor
    for (let i = 0; i < 5; i++) {
      b.ore.push({
        x: (roll(seed + i, 1) - 0.5) * 4.2,
        z: (i - 2) * 2.1,
        index: i,
      });
    }
  } else if (g === "team_bridge") {
    // Scores, target, sabotage locks by defending team, spawn timer.
    b.tiles = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 6; i++) {
      b.ore.push({
        x: (i - 2.5) * 2.6,
        z: (roll(seed + i, 3) - 0.5) * 2.4,
        index: i === Math.floor(roll(seed, 17) * 6) ? 2 : 1,
      });
    }
  } else if (g === "boss_dragon") {
    // tiles: [knightsHits, dragonHits, dragonHp, dragonMaxHp, breathWarnTicks, breathX*100]
    // 6..8 ballista cooldowns, 9 lateral aim offset, 10..12 explosion ticks/x/z.
    b.tiles = [0, 0, 24, 24, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  }
  return b;
}

export function spawnPartyTeam(
  g: PartyTeamGame,
  s: Driver["sim"],
  team: number,
  i: number,
  n: number,
  size = Math.ceil(n / 2),
) {
  s.y = 0.68;
  s.vx = 0;
  s.vy = 0;
  s.points = 0;
  s.progress = 0;
  s.charge = 0;
  s.guard = 1.2;
  s.delay = 0;
  s.clock = 0;
  s.fall = false;
  s.origin = 0;
  s.hp = 5;
  s.levels = [team];

  const side = team === 1 ? -1 : 1;
  const row = rowOffset(i, size);

  if (g === "team_penalty") {
    s.guard = 0;
    s.origin = 2;
    penaltyPosition(s, team, i, team === 1 && i === (size > 1 ? 1 : 0), team === 2 && i === 0);
  } else if (g === "team_basket" || g === "team_heist") {
    s.x = side * 6.2;
    s.z = row * 1.9;
    s.angle = side < 0 ? Math.PI / 2 : -Math.PI / 2;
  } else if (g === "team_bridge") {
    s.x = row * 2.2;
    s.z = team === 1 ? -3.4 : 3.4;
    s.angle = team === 1 ? 0 : Math.PI;
  } else if (g === "boss_dragon") {
    if (team === 2) {
      s.x = 0;
      s.z = -5.6;
      s.y = 2.8;
      s.angle = 0;
      s.hp = dragonHealth(n-1);
    } else {
      s.x = ((i % 4) - 1.5) * 3.0;
      s.z = 3.2 + Math.floor(i / 4) * 1.6;
      s.angle = Math.PI;
      s.hp = 3;
    }
  }
}

export const penalty = {
  spot: 5.5, line: -5.5, aim: 240, flight: 57, result: 69,
  zones: [
    { x: -3.2, y: 2.85 }, { x: 3.2, y: 2.85 }, { x: 0, y: 1.65 },
    { x: -3.2, y: .65 }, { x: 3.2, y: .65 },
  ],
} as const;

function penaltyPosition(s: Driver["sim"], team: number, slot: number, shoots: boolean, keeps: boolean) {
  const side = team === 1 ? -1 : 1;
  s.x = shoots ? -.44 : keeps ? 0 : side * 8.6;
  s.y = .68;
  s.z = shoots ? penalty.spot + .78 : keeps ? penalty.line : 6.8 - slot * 1.65;
  s.angle = shoots ? Math.PI : keeps ? 0 : -side * Math.PI / 2;
}

function simulatePenalty<P extends Driver>(
  players: P[], b: ReturnType<typeof board>,
  fx: (pos: { x: number; y: number; z: number }, color: number) => void,
): P[] {
  const a = b.tiles, ball = b.ore[0];
  const next = a[7] === 2 && --a[8] === 0;
  if (next) a[4] = 3 - a[4];
  let shooter = players.find(p => p.id === a[5]);
  let keeper = players.find(p => p.id === a[6]);
  if (next || !shooter || !keeper) {
    const attackers = players.filter(p => p.team === a[4]);
    shooter = attackers.length > 1 ? attackers[1 + a[a[4] + 1] % (attackers.length - 1)] : attackers[0];
    keeper = players.find(p => p.team === 3 - a[4]);
    if (!shooter || !keeper) return [];
    a[5] = shooter.id;
    a[6] = keeper.id;
    a[7] = 0;
    a[8] = penalty.aim;
    a[9] = a[10] = -1;
    a[11] = a[12] = a[13] = 0;
    ball.x = 0;
    ball.z = penalty.spot;
    ball.index = 25;
    for (const p of players) {
      penaltyPosition(p.sim, p.team, p.sim.slot, p === shooter, p === keeper);
      p.face = p.sim.angle;
      p.sim.origin = 2;
      if (p.bot) p.sim.clock = 48 + Math.floor(Math.random() * 49);
    }
    if (next) return [];
  }
  if (a[7] === 0) {
    for (const p of players) {
      const click = p.aim;
      p.aim = 0;
      const lock = p === shooter ? 12 : p === keeper ? 13 : 0;
      if (!lock || a[lock]) continue;
      if (p.bot) {
        if (--p.sim.clock <= 0) {
          const r = Math.random();
          p.sim.origin = r < .22 ? 0 : r < .44 ? 1 : r < .54 ? 2 : r < .77 ? 3 : 4;
          a[lock] = 1;
        }
        continue;
      }
      const down = (key: string) => p.keys.has(key) || p.taps.has(key);
      const left = down("KeyA") || down("ArrowLeft");
      const right = down("KeyD") || down("ArrowRight");
      const up = down("KeyW") || down("ArrowUp");
      if (click >= 10 && click <= 14) p.sim.origin = Math.round(click) - 10;
      else if (down("Space")) p.sim.origin = 2;
      else if (left !== right) p.sim.origin = (up ? 0 : 3) + Number(right);
      else if (up) p.sim.origin = 2;
      if (p.taps.has("KeyF")) a[lock] = 1;
    }
    if (--a[8] === 0 || (a[12] && a[13])) {
      a[7] = 1;
      a[8] = penalty.flight;
      a[9] = shooter.sim.origin;
      a[10] = keeper.sim.origin;
      a[12] = a[13] = 1;
    }
    return [];
  }
  for (const p of players) p.aim = 0;
  if (a[7] === 2) {
    const elapsed = 1 - a[8] / penalty.result;
    keeper.sim.y = .68 + (Math.max(.68, penalty.zones[a[10]].y) - .68) * Math.max(0, 1 - elapsed * 2);
    return [];
  }

  const u = 1 - --a[8] / penalty.flight;
  const target = penalty.zones[a[9]], dive = penalty.zones[a[10]];
  const arc = Math.sin(Math.PI * u);
  ball.x = target.x * (u + .12 * arc);
  ball.z = penalty.spot + (penalty.line - penalty.spot) * u;
  ball.index = Math.round(100 * (.25 + (target.y - .25) * u + .82 * arc));
  const reach = Math.sin(Math.max(0, (u - .16) / .84) * Math.PI / 2);
  keeper.sim.x = dive.x * reach;
  keeper.sim.y = .68 + (Math.max(.68, dive.y) - .68) * reach + .36 * Math.sin(Math.PI * reach);
  keeper.face = keeper.sim.angle = Math.sign(dive.x) * reach * .95;
  shooter.sim.z = penalty.spot + .78 - .6 * Math.min(1, u * 6);
  if (a[8]) return [];

  const goal = a[9] !== a[10];
  a[7] = 2;
  a[8] = penalty.result;
  a[11] = goal ? 1 : 2;
  a[a[4] + 1]++;
  if (goal) a[a[4] - 1]++;
  fx({ ...target, z: penalty.line }, goal ? 0x43ff83 : 0x39eaff);
  // In sudden death only a completed pair can decide the match.
  const decided = a[2] <= 5 && a[3] <= 5
    ? a[0] > a[1] + 5 - a[3] || a[1] > a[0] + 5 - a[2]
    : a[2] === a[3] && a[0] !== a[1];
  const losers: P[] = [];
  for (const p of players) {
    // A round timeout between sudden-death kicks must preserve the previous tie.
    p.metric = a[2] > 5 && a[2] !== a[3] ? -100 * a[1] : -100 * a[p.team - 1];
    if (decided && a[p.team - 1] < a[2 - p.team]) {
      p.sim.hp = 0;
      losers.push(p);
    }
  }
  return losers;
}

const dt = 1 / 60;

export function simulatePartyTeam<P extends Driver>(
  game: PartyTeamGame,
  players: P[],
  shots: Shot[],
  t: number,
  seed: number,
  b: ReturnType<typeof board>,
  fx: (p: { x: number; y: number; z: number }, c: number) => void,
) {
  if (game === "team_penalty") return simulatePenalty(players, b, fx);
  const red = players.reduce((n, p) => n + Number(p.team === 1), 0);
  const blue = players.length - red;
  const held = (p: P, k: string, a: string) =>
    Number(p.keys.has(k) || p.keys.has(a));

  if (game === "team_basket") {
    const ball = b.ore[0];
    let holderId = b.tiles[2] ?? -1;
    if (holderId >= 0 && !players.some((p) => p.id === holderId)) {
      holderId = -1;
      b.tiles[2] = -1;
    }

    if(b.tiles[7]>0 && --b.tiles[7]===0)b.tiles[6]=0;
    // Active arc shot in flight
    if (b.tiles[3] > 0) {
      b.tiles[3]--;
      const targetX = b.tiles[4] === 1 ? 9.6 : -9.6;
      const frac = 1 - b.tiles[3] / 36;
      ball.x += (targetX - ball.x) / (b.tiles[3]+1);
      ball.z += ((b.tiles[5]?0:1.3)-ball.z)/(b.tiles[3]+1);
      ball.index = Math.round((1.1 + frac*1.9 + Math.sin(frac * Math.PI) * 2.8) * 100);
      if (b.tiles[3] === 0) {
        // Scored!
        b.tiles[b.tiles[4] - 1] += b.tiles[5];
        fx({ x: targetX, y: 2.6, z: 0 }, 0xffdc42);
        // Misses rebound to the side. A basket gives possession to the other team.
        const side=Math.sign(targetX);
        ball.x = side*(b.tiles[5]?6.2:7.7);
        ball.z = (Math.sin(t*7)>0?1:-1)*3.3;
        b.tiles[6]=b.tiles[5]?3-b.tiles[4]:0;
        b.tiles[7]=120;
        ball.index = 65;
        holderId = -1;
        b.tiles[2] = -1;
      }
    }

    for (const p of players) {
      const s = p.sim;
      s.guard -= dt;
      s.delay -= dt;
      s.clock -= dt;
      p.stun -= dt;
      p.cool -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let act = p.taps.has("KeyF") || p.taps.has("Space");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");

      const hasBall = holderId === p.id;
      const enemyHoopX = p.team === 1 ? 9.6 : -9.6;

      if (p.bot) {
        if (hasBall) {
          h = enemyHoopX - s.x;
          v = s.z;
          if(Math.hypot(h,v)<2.2 && s.progress<2)v=1;
          act = Math.hypot(enemyHoopX - s.x, s.z) < 5 && Math.random() < 0.06;
        } else {
          h = ball.x - s.x;
          v = -(ball.z - s.z);
          act = Math.hypot(h, v) < 1.8 && holderId >= 0;
        }
        dash = Math.random() < 0.02;
      }

      if (dash && p.cool <= 0 && p.stun <= 0) {
        p.cool = 1.4;
        s.delay = 0.17;
      }
      const len = Math.max(1, Math.hypot(h, v));
      const spd = (p.stun > 0 ? 1.5 : s.delay > 0 ? 10.2 : hasBall ? 5.6 : 6.4) * teamPace(p.team, red, blue);
      s.x = clamp(s.x + (h / len) * spd * dt, 9.8);
      s.z = clamp(s.z - (v / len) * spd * dt, 6.4);
      if (h || v) s.angle = Math.atan2(h, -v);

      if(hasBall)s.progress=Math.max(s.progress,Math.hypot(s.x-s.levels[0],s.z-s.levels[1]));
      // Pick up loose ball
      if (b.tiles[3] === 0 && holderId === -1 && p.stun<=0 && (!b.tiles[6]||b.tiles[6]===p.team) && Math.hypot(ball.x - s.x, ball.z - s.z) < 1.25) {
        holderId = p.id;
        b.tiles[2] = p.id;
        b.tiles[6]=0;
        s.levels=[s.x,s.z];s.progress=0;
        s.guard = 0.65;
        fx({ x: s.x, y: 1.2, z: s.z }, 0x33ffee);
      }

      // Shoot or steal
      if (b.tiles[3] === 0 && act && p.stun <= 0) {
        if (hasBall) {
          const dist = Math.hypot(enemyHoopX - s.x, s.z);
          if (dist <= 7.5 && s.progress>=2) {
            b.tiles[2] = -1;
            holderId = -1;
            b.tiles[3] = 36; // 0.6s arc flight
            b.tiles[4] = p.team;
            const blocked=dist>2.6 && players.some(q=>q.team!==p.team && q.stun<=0 && Math.hypot(q.sim.x-s.x,q.sim.z-s.z)<1.5);
            b.tiles[5] = blocked?0:dist >= 5.3 ? 3 : 2;
            fx({ x: s.x, y: 1.5, z: s.z }, 0xffc900);
          }
        } else if (holderId >= 0 && s.clock <= 0) {
          s.clock = 0.7;
          const carrier = players.find((q) => q.id === holderId);
          if (
            carrier &&
            carrier.team !== p.team &&
            carrier.sim.guard <= 0 &&
            Math.hypot(carrier.sim.x - s.x, carrier.sim.z - s.z) < 1.85
          ) {
            holderId = p.id;
            b.tiles[2] = p.id;
            s.levels=[s.x,s.z];s.progress=0;
            s.guard = 0.9;
            carrier.stun = 0.45;
            fx({ x: s.x, y: 1.3, z: s.z }, 0xffc900);
          }
        }
      }

      if (holderId === p.id) {
        ball.x = s.x + Math.sin(s.angle) * 0.65;
        ball.z = s.z + Math.cos(s.angle) * 0.65;
        ball.index = Math.round((0.8 + Math.abs(Math.sin(t * 7)) * 0.45) * 100);
      }
      p.face = s.angle;
      p.metric = -b.tiles[p.team - 1] * 100;
    }
    return [];
  }

  if (game === "team_heist") {
    if (b.ore.length < 5) {
      b.ore.push({
        x: (roll(seed + Math.floor(t * 9), b.ore.length) - 0.5) * 4.5,
        z: (roll(seed + b.ore.length, Math.floor(t * 7)) - 0.5) * 9.0,
        index: b.ore.length,
      });
    }
    for (const p of players) {
      const s = p.sim;
      s.guard -= dt;
      s.delay -= dt;
      s.clock -= dt;
      p.stun -= dt;
      p.cool -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let hit = p.taps.has("KeyF");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");

      const myVanX = p.team === 1 ? -9.5 : 9.5;
      const enemyVanX = p.team === 1 ? 9.5 : -9.5;

      if (p.bot) {
        if (s.progress > 0) {
          h = myVanX - s.x;
          v = -s.z;
        } else if (b.ore.length) {
          const bar = [...b.ore].sort(
            (a, c) =>
              Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(c.x - s.x, c.z - s.z),
          )[0];
          h = bar.x - s.x;
          v = -(bar.z - s.z);
        }
        hit = Math.random() < 0.04;
        dash = Math.random() < 0.02;
      }

      if (dash && p.cool <= 0 && p.stun <= 0) {
        p.cool = 1.4;
        s.delay = 0.17;
      }
      const len = Math.max(1, Math.hypot(h, v));
      const spd = (p.stun > 0 ? 1.4 : s.delay > 0 ? 10.2 : s.progress > 0 ? 5.2 : 6.4) * teamPace(p.team, red, blue);
      s.x = clamp(s.x + (h / len) * spd * dt, 10.2);
      s.z = clamp(s.z - (v / len) * spd * dt, 6.6);
      if (h || v) s.angle = Math.atan2(h, -v);

      // Pick up gold bar
      if (s.progress === 0) {
        const gIdx = b.ore.findIndex((o) => Math.hypot(o.x - s.x, o.z - s.z) < 1.2);
        if (gIdx >= 0) {
          b.ore.splice(gIdx, 1);
          s.progress = 1;
          fx({ x: s.x, y: 1.2, z: s.z }, 0xffdc42);
        } else if (
          Math.hypot(s.x - enemyVanX, s.z) < 1.9 &&
          b.tiles[2 - p.team] > 0 &&
          s.guard <= 0
        ) {
          // Raid enemy van!
          b.tiles[2 - p.team]--;
          s.progress = 1;
          s.guard = 1.5;
          fx({ x: enemyVanX, y: 1.3, z: 0 }, 0xff6622);
        }
      } else if (Math.hypot(s.x - myVanX, s.z) < 2.0) {
        // Deposit gold!
        s.progress = 0;
        b.tiles[p.team - 1]++;
        fx({ x: myVanX, y: 1.4, z: 0 }, 0x33ffee);
      }

      // Tackle enemy carrier
      if (hit && s.clock <= 0 && p.stun <= 0) {
        s.clock = 0.7;
        for (const q of players) {
          if (q.team === p.team || q.sim.guard > 0) continue;
          if (Math.hypot(q.sim.x - s.x, q.sim.z - s.z) < 1.8) {
            q.stun = 0.5;
            q.sim.guard = 1.2;
            if (q.sim.progress > 0) {
              q.sim.progress = 0;
              b.ore.push({ x: q.sim.x, z: q.sim.z, index: b.ore.length });
              fx({ x: q.sim.x, y: 1.3, z: q.sim.z }, 0xffdc42);
            }
          }
        }
      }
      p.face = s.angle;
      p.metric = -b.tiles[p.team - 1] * 100;
    }
    return [];
  }

  if (game === "team_bridge") {
    const goalSegs = 8 + Math.max(1, Math.floor(players.length / 2)) * 4;
    b.tiles[2] = goalSegs;
    for (const i of [3, 4, 5]) if (b.tiles[i] > 0) b.tiles[i]--;
    const saws = [sawPosition(0, t), sawPosition(1, t)];
    if (b.ore.length < 6 && !b.tiles[5]) {
      b.tiles[5] = Math.max(15, 42 - players.length * 3);
      b.ore.push({
        x: (roll(seed + Math.floor(t * 7), b.ore.length) - 0.5) * 14,
        z: (roll(seed + b.ore.length, Math.floor(t * 5)) - 0.5) * 2.6,
        index: roll(seed + 83, Math.floor(t * 60)) < .19 ? 2 : 1,
      });
    }
    for (const p of players) {
      const s = p.sim;
      s.delay -= dt;
      s.clock -= dt;
      p.stun -= dt;
      p.cool -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let shove = p.taps.has("KeyF");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");

      const myBuildZ = bridgeEnd(p.team);
      const enemy = 2 - p.team;
      const atEnemy = Math.hypot(s.x, s.z + myBuildZ) < mill.sabotage;
      s.guard -= dt;
      if (Math.abs(s.z) < 1) s.origin = 0;

      if (p.bot) {
        if (s.progress > 0) {
          h = -s.x * 0.12;
          v = -(myBuildZ - s.z);
        } else if (b.ore.length) {
          const plank = [...b.ore].sort(
            (a, c) =>
              Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(c.x - s.x, c.z - s.z),
          )[0];
          h = plank.x - s.x;
          v = -(plank.z - s.z);
        }
        if (!s.progress && !s.origin && s.slot === 0 && b.tiles[enemy] > b.tiles[p.team - 1] + 1 && !b.tiles[3 + enemy]) {
          h = -s.x;
          v = s.z + myBuildZ;
        }
        shove = atEnemy || players.some(q => q.team !== p.team && Math.hypot(q.sim.x - s.x, q.sim.z - s.z) < 1.75);
        for (const saw of saws) if (Math.hypot(saw.x - s.x, saw.z - s.z) < 1.6) {
          h = s.x > saw.x ? 2 : -2;
          dash = true;
        }
      }

      if (dash && p.cool <= 0 && p.stun <= 0) {
        p.cool = 1.5;
        s.delay = 0.17;
      }
      const len = Math.max(1, Math.hypot(h, v));
      const spd = (p.stun > 0 ? 1.4 : s.delay > 0 ? 9.4 : s.progress > 0 ? 4.3 : 6.0) * teamPace(p.team, red, blue);
      const vx = s.levels[1] ?? 0, vz = s.levels[2] ?? 0;
      s.x = clamp(s.x + (h / len * spd + vx) * dt, 9.2);
      s.z = clamp(s.z + (-v / len * spd + vz) * dt, 6.2);
      s.levels[1] = Math.abs(vx) < .02 ? 0 : vx * .88;
      s.levels[2] = Math.abs(vz) < .02 ? 0 : vz * .88;
      if (h || v) s.angle = Math.atan2(h, -v);
      p.face = s.angle;
      if (s.guard <= 0 && saws.some(a => Math.hypot(a.x - s.x, a.z - s.z) < mill.radius)) {
        if (s.progress) b.ore.push({x:s.x, z:s.z, index:s.progress});
        s.progress = s.delay = 0;
        s.guard = 1.25;
        p.stun = .62;
        fx({x:s.x,y:.75,z:s.z}, 0xff5522);
      }
      if (p.stun > 0) continue;
      if (s.progress === 0) {
        const idx = b.ore.findIndex((o) => Math.hypot(o.x - s.x, o.z - s.z) < 1.25);
        if (idx >= 0) {
          s.progress = plankValue(b.ore.splice(idx, 1)[0].index);
          fx({ x: s.x, y: 1.1, z: s.z }, 0xffc900);
        }
      } else if (Math.abs(s.z - myBuildZ) < mill.depth) {
        b.tiles[p.team - 1] = Math.min(goalSegs, b.tiles[p.team - 1] + s.progress);
        s.progress = 0;
        fx({ x: s.x, y: 1.2, z: myBuildZ }, 0x33ffee);
      }

      if (shove && s.clock <= 0 && p.stun <= 0 && t > 1.2) {
        s.clock = .85;
        if (!s.progress && !s.origin && Math.hypot(s.x, s.z + myBuildZ) < mill.sabotage &&
            !b.tiles[3 + enemy] && b.tiles[enemy] > 0) {
          b.tiles[enemy]--;
          b.tiles[3 + enemy] = 210;
          s.origin = 1;
          fx({x:0,y:1,z:-myBuildZ}, 0xff5533);
          continue;
        }
        for (const q of players) {
          if (q.team === p.team || q.sim.guard > 0) continue;
          const dx = q.sim.x - s.x, dz = q.sim.z - s.z, d = Math.hypot(dx, dz);
          if (d >= 1.85) continue;
          q.stun = .48;
          q.sim.guard = .95;
          q.sim.delay = 0;
          q.sim.levels[1] = 13 * (d ? dx / d : Math.sin(s.angle));
          q.sim.levels[2] = 13 * (d ? dz / d : Math.cos(s.angle));
          if (q.sim.progress) {
            if (!s.progress) s.progress = q.sim.progress;
            else b.ore.push({x:q.sim.x, z:q.sim.z, index:q.sim.progress});
            q.sim.progress = 0;
          }
          fx({x:q.sim.x, y:1, z:q.sim.z}, 0xffc900);
        }
      }
    }
    for (const p of players) p.metric = -b.tiles[p.team - 1] * 100;
    if (b.tiles[0] >= goalSegs || b.tiles[1] >= goalSegs) {
      const loser = (b.tiles[0] ?? 0) >= goalSegs ? 2 : 1;
      for (const p of players) if (p.team === loser) p.sim.hp = 0;
      return players.filter((p) => p.sim.hp <= 0);
    }
    return [];
  }

  if (game === "boss_dragon") {
    const dragon = players.find((p) => p.team === 2);
    const knights = players.filter((p) => p.team === 1);
    const maxHp = dragonHealth(knights.length);
    if (t <= dt*1.5) {
      b.tiles[3] = maxHp;
      if (dragon) b.tiles[2]=dragon.sim.hp = maxHp;
    }

    for(let i=0;i<ballistas.length;i++)b.tiles[6+i]=Math.max(0,(b.tiles[6+i]??0)-1);
    const burn = (k: P) => {
      if (k.sim.hp <= 0 || k.sim.guard > 0 || k.sim.y >= flame.height) return;
      k.sim.hp--;
      k.sim.guard = 1.15;
      b.tiles[1]++;
      fx({x:k.sim.x,y:1.1,z:k.sim.z}, 0xff4400);
    };
    if (b.tiles[10] > 0) b.tiles[10]--;
    if (b.tiles[4] > 0) b.tiles[4]--;

    for (const p of players) {
      const s = p.sim;
      s.guard -= dt;
      s.delay -= dt;
      s.clock -= dt;
      p.cool -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let act = p.taps.has("KeyF");
      let space = p.taps.has("Space");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");

      if (p.team === 2) {
        const target = knights.reduce<P | undefined>((best, k) =>
          !best || Math.abs(k.sim.x - s.x) < Math.abs(best.sim.x - s.x) ? k : best, undefined);
        if (p.bot && knights.length) {
          const prey = knights[Math.floor(t / 3) % knights.length];
          h = clamp((prey.sim.x - s.x) * .85, 1);
          act = Math.abs(prey.sim.x - s.x) < 3;
          space = true;
        }
        s.x = clamp(s.x + h * 8.3 * dt, 8.9);
        s.z = -5.6;
        s.y = 2.6 + Math.sin(t * 3) * .3;
        const dx = (target?.sim.x ?? s.x) - s.x;
        const dz = (target?.sim.z ?? flame.end) - flame.start;
        const distance = Math.hypot(dx, dz);
        s.angle = Math.atan2(dx, dz);
        if (t > 1.2 && act && !b.tiles[4] && s.delay <= 0) {
          s.delay = 1.95;
          b.tiles[4] = flame.warning + flame.active;
          b.tiles[5] = Math.round(s.x * 100);
          b.tiles[9] = dx / dz * (flame.end - flame.start);
        }
        if (t > 1.2 && space && s.clock <= 0) {
          s.clock = Math.max(.78, 1.58 - .1 * knights.length);
          shots.push({
            owner: p.id, x: s.x, z: flame.start,
            dx: dx / distance * flame.speed, dz: dz / distance * flame.speed,
            ttl: distance / flame.speed,
          });
        }
        b.tiles[2] = Math.max(0, s.hp);
      } else {
        // KNIGHT
        if (p.bot) {
          if (b.tiles[4] > 0 && inFlame(b.tiles, s.x, s.z)) {
            const {left, right} = flameSection(b.tiles, s.z);
            h = s.x >= (left + right) / 2 ? 1 : -1;
            dash = true;
            space = b.tiles[4] === flame.active + 15 && (p.id + Math.floor(t)) % 3 !== 0;
            v = -0.5;
          } else {
            const bal = ballistas[(p.id+Math.floor(s.progress/2)) % ballistas.length];
            h = bal[0] - s.x;
            v = -(bal[1] - s.z);
            act = Math.hypot(h, v) < 1.7 && s.delay <= 0;
          }
          // Jump when a fireball is about to pass or burst within splash range.
          if ((p.id + Math.floor(t * .6)) % 4 !== 0 && shots.some(sh => {
            if (sh.dz <= 0 || sh.ttl < .14) return false;
            const lead = Math.min(.32, sh.ttl);
            return Math.hypot(sh.x + sh.dx * lead - s.x, sh.z + sh.dz * lead - s.z) < flame.splash;
          })) space = true;
        }
        if (dash && p.cool <= 0) {
          p.cool = 1.4;
          s.charge = 0.18;
        }
        s.charge -= dt;
        if (space && s.y <= 0.72) s.vy = 8.8;
        s.vy -= 22 * dt;
        s.y = Math.max(0.68, s.y + s.vy * dt);
        if (s.y <= 0.68) s.vy = 0;

        const len = Math.max(1, Math.hypot(h, v));
        const spd = s.charge > 0 ? 10.2 : 6.0;
        s.x = clamp(s.x + (h / len) * spd * dt, 9.2);
        s.z = clamp(s.z - (v / len) * spd * dt, 6.4);
        if (s.z < -2.2) s.z = -2.2;
        if (h || v) s.angle = Math.atan2(h, -v);

        // Fire castle ballista if standing near one!
        if (t > 1.2 && act && s.delay <= 0 && dragon) {
          const nearBal = ballistas.find(([bx, bz]) => Math.hypot(s.x - bx, s.z - bz) < 1.8);
          const station=nearBal?ballistas.indexOf(nearBal):-1;
          if (nearBal && !b.tiles[6+station] && !(s.origin===station+1 && s.levels[1]>=2)) {
            s.levels[1]=s.origin===station+1?s.levels[1]+1:1;
            s.origin=station+1;s.progress++;
            b.tiles[6+station]=42;
            s.delay = 1.25;
            const a = Math.atan2(dragon.sim.x - nearBal[0], dragon.sim.z - nearBal[1]);
            shots.push({
              owner: p.id,
              x: nearBal[0],
              z: nearBal[1],
              dx: Math.sin(a) * 19,
              dz: Math.cos(a) * 19,
              ttl: 1.2,
            });
            fx({ x: nearBal[0], y: 1.2, z: nearBal[1] }, 0x33ffee);
          }
        }
      }
      p.face = s.angle;
    }

    if (b.tiles[4] > 0 && b.tiles[4] <= flame.active) {
      for (const k of knights) if (inFlame(b.tiles, k.sim.x, k.sim.z)) burn(k);
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      const sh = shots[i];
      const step = Math.min(dt, sh.ttl);
      sh.ttl -= step;
      sh.x += sh.dx * step;
      sh.z += sh.dz * step;
      if (sh.dz > 0) {
        const impact = knights.some(k => k.sim.hp > 0 && k.sim.y < flame.height &&
          Math.hypot(k.sim.x - sh.x, k.sim.z - sh.z) <= flame.impact);
        if (!impact && sh.ttl > 0) continue;
        b.tiles[10] = 12;
        b.tiles[11] = sh.x;
        b.tiles[12] = sh.z;
        fx({x:sh.x, y:.55, z:sh.z}, 0xff8822);
        for (const k of knights)
          if (Math.hypot(k.sim.x - sh.x, k.sim.z - sh.z) <= flame.splash) burn(k);
        shots.splice(i, 1);
      } else if (sh.ttl <= 0) {
        shots.splice(i, 1);
      } else if (dragon && dragon.sim.hp > 0 && Math.hypot(dragon.sim.x - sh.x, dragon.sim.z - sh.z) < 1.65) {
        // Ballista bolt hitting Dragon!
        dragon.sim.hp -= 2;
        b.tiles[0]++;
        b.tiles[2] = Math.max(0, dragon.sim.hp);
        fx({ x: dragon.sim.x, y: 2.4, z: dragon.sim.z }, 0x33ffee);
        shots.splice(i, 1);
      }
    }

    const dragonAlive = dragon && dragon.sim.hp > 0;
    for (const p of players) {
      if (p.team === 2) p.metric = dragonAlive ? -100 : 100;
      else p.metric = !dragonAlive ? -100 : 100;
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  return [];
}
