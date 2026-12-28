import { reposition } from "./combat";
import { shoot, titanHealth, titanBounds } from "./combat";
import { rowOffset, teamPace } from "./capacity";
import type { Driver, Shot } from "./simulation";
import { clamp } from "./events";
import { roll, board } from "./festival";
import { isPartyTeam } from "./partyTeamGames";

export const teamRules = {
  tug: [
    "Przeciąganie Liny",
    "Drużynowa walka nad przepaścią! Wciskaj naprzemiennie A i D, by przeciągnąć węzeł na swoją stronę i zrzucić rywali.",
  ],
  ctf: [
    "Zdobycie Sztandaru",
    "Dwie twierdze, dwa sztandary! Zdobądź flagę wroga i donieś do swojej bazy. Cios LPM ogłusza i odbiera flagę.",
  ],
  soccer: [
    "Mecz Chaosu",
    "Drużynowy mecz na stadionie! Kop piłkę (LPM / Spacja), rób wślizgi (Shift) i wbij więcej goli niż rywale.",
  ],
  koth: [
    "Twierdza Wzgórza",
    "Przejmujcie ruchomą strefę na cytadeli! Punkty lecą, gdy twoja drużyna ma przewagę w strefie. Wypychaj wrogów ciosem LPM.",
  ],
  payload: [
    "Konwój Prochu",
    "Przepchnij opancerzony wóz z prochem do bramy wroga! Stój w kręgu przy wozie, by go pchać, i odganiaj rywali ciosem LPM.",
  ],
  boss_titan: [
    "Gniew Tytana (1 vs Reszta)",
    "Jeden potężny Tytan kontra łowcy! Tytan uderza (LPM), wywołuje falę (Spacja), szarżuje (Shift) i podpala ziemię (Q). Łowcy strzelają (LPM) i unikają ciosów!",
  ],
  boss_sniper: [
    "Polowanie z Wieży (1 vs Reszta)",
    "Snajper celuje z wieży (WASD + Spacja/LPM), a Uciekinierzy (2 życia) przemykają między murami do turkusowej bramy!",
  ],
  boss_tag: [
    "Plaga Cienia (1 vs Reszta)",
    "Jeden Cień poluje na ocalałych w mrocznym labiryncie! Złapani dołączają do Cieni. Przetrwaj do końca czasu lub zaraź wszystkich!",
  ],
  team_paint: [
    "Starcie Farbiarzy",
    "Drużynowa strzelanina zza ramienia! Maluj arenę farbą (LPM) i odsyłaj rywali na bazę. Wygrywa większe terytorium!",
  ],
  team_bomb: [
    "Saperzy",
    "Zbieraj bomby ze środka (LPM) i podkładaj je na połowie wroga, by wysadzić ich płyty! Skacz nad dziurami (Spacja)!",
  ],
} as const;

export type TeamGame = keyof typeof teamRules;
export const isCoreTeamGame = (g: string): g is TeamGame => Object.hasOwn(teamRules, g);
export const isTeamGame = (g: string) => isCoreTeamGame(g) || isPartyTeam(g);
export const isBossGame = (g: string) =>
  g === "boss_titan" ||
  g === "boss_sniper" ||
  g === "boss_tag" ||
  g === "boss_dragon";

export const teamTimes: Record<TeamGame, number> = {
  tug: 42,
  ctf: 60,
  soccer: 60,
  koth: 55,
  payload: 55,
  boss_titan: 55,
  boss_sniper: 50,
  boss_tag: 50,
  team_paint: 55,
  team_bomb: 55,
};

export const teamControls: Record<TeamGame, [string, string][]> = {
  tug: [["A / D", "Ciągnij na zmianę!"]],
  ctf: [
    ["WASD", "Bieg"],
    ["LPM", "Odbierz flagę"],
    ["Shift", "Zryw"],
  ],
  soccer: [
    ["WASD", "Bieg"],
    ["LPM / Spacja", "Mocny strzał"],
    ["Shift", "Wślizg"],
  ],
  koth: [
    ["WASD", "Bieg"],
    ["LPM", "Cios"],
    ["Shift", "Szarża"],
    ["Spacja", "Skok"],
  ],
  payload: [
    ["WASD", "Bieg"],
    ["LPM", "Odepchnięcie"],
    ["Shift", "Szarża"],
  ],
  boss_titan: [
    ["WASD", "Ruch"],
    ["LPM", "Atak / Strzał"],
    ["Spacja", "Fala Tytana / Skok"],
    ["Q", "Erupcja pod najdalszym łowcą"],
    ["Shift", "Szarża / Unik"],
  ],
  boss_sniper: [
    ["WASD", "Celownik / Bieg"],
    ["LPM", "Strzał snajpera"],
    ["Shift", "Zryw"],
  ],
  boss_tag: [
    ["WASD", "Bieg"],
    ["Shift", "Zryw"],
  ],
  team_paint: [
    ["WASD", "Strefowanie"],
    ["Mysz / Q E", "Celowanie"],
    ["LPM", "Strzał farbą"],
    ["Shift", "Unik"],
  ],
  team_bomb: [
    ["WASD", "Bieg"],
    ["LPM", "Podnieś / Rzuć bombę"],
    ["Spacja", "Skok nad dziurą"],
    ["Shift", "Zryw"],
  ],
};

export const teamTips: Record<TeamGame, string> = {
  tug: "Wciskaj rytmicznie na zmianę A i D! Siła jest skalowana do liczebności drużyn.",
  ctf: "Czerwoni bronią lewej bazy, Niebiescy prawej. Chowaj się za murami i osłaniaj nosiciela flagi!",
  soccer: "Czerwoni atakują prawą bramkę, Niebiescy lewą. Strzał (LPM/Spacja) z bliska posyła potężną piłkę!",
  koth: "Krąg zmienia kolor na barwę dominującej drużyny i przenosi się co 12 sekund.",
  payload: "Czerwoni pchają wóz w prawo (+X), Niebiescy w lewo (-X). Jeśli stoją obie drużyny, wóz stoi!",
  boss_titan: "Q oznacza najdalszego łowcę. Po 0,9 s ziemia wybucha nawet pod skaczącym graczem. Łowcy odnawiają trzy strzały po zmianie pozycji o 2,6 m.",
  boss_sniper: "Uciekinierzy mają 2 życia i mogą kryć się za kamiennymi murami. Wystarczy jedna ucieczka. Snajper szybciej przeładowuje przy większej grupie.",
  boss_tag: "Cień (niebieski) jest nieco szybszy. Ocalali (czerwoni) wygrywają, jeśli choć jeden przetrwa do końca!",
  team_paint: "Kliknij ekran, by płynnie celować myszą. Każdy pocisk rozpryskuje farbę na sąsiednie płytki!",
  team_bomb: "Uważaj na wybuchy — zniszczone płyty znikają i można wpaść w przepaść! Przeskakuj dziury Spacją.",
};

export function assignTeams<P extends { team: number }>(game: string, players: P[]) {
  const indices = players.map((_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  if (isBossGame(game)) {
    indices.forEach((idx, order) => {
      players[idx].team = order === 0 ? 2 : 1;
    });
  } else {
    indices.forEach((idx, order) => {
      players[idx].team = order % 2 === 0 ? 1 : 2;
    });
  }
}

export const ctfWalls = [
  [-4.2, -3.1],
  [-4.2, 3.1],
  [4.2, -3.1],
  [4.2, 3.1],
  [0, 0],
];

export const paintWalls = [
  [-4.5, -2.8],
  [4.5, -2.8],
  [-4.5, 2.8],
  [4.5, 2.8],
  [0, 0],
];

export const sniperWalls = [
  [-5.2, -9.5],
  [5.2, -9.5],
  [0, -3.5],
  [-5.8, 2.2],
  [5.8, 2.2],
  [-2.6, 8.2],
  [2.6, 8.2],
];

export const tagWalls = [
  [-5.2, -3.8],
  [5.2, -3.8],
  [0, 0],
  [-5.2, 3.8],
  [5.2, 3.8],
  [-8.6, 0],
  [8.6, 0],
];

export function kothZone(seed: number, t: number) {
  const phase = Math.floor(t / 12);
  const spots = [
    [0, 0],
    [-5.8, -3.2],
    [5.8, 3.2],
    [-5.8, 3.2],
    [5.8, -3.2],
  ];
  const [x, z] = spots[(phase + seed) % spots.length];
  return { x, z, r: 3.15 };
}

export function initTeamBoard(seed: number, g: TeamGame) {
  const b = board();
  if (g === "tug") {
    b.tiles = [0, 0, 0];
  } else if (g === "ctf") {
    b.tiles = [0, 0, -1, -1];
  } else if (g === "soccer") {
    // tiles: [redGoals, blueGoals, pauseTicks]
    b.tiles = [0, 0, 0];
    b.ore = [
      { x: 0, z: 0, index: 0 },
      { x: 0, z: 0, index: 0 },
    ];
  } else if (g === "koth") {
    // tiles: [redPts, bluePts, owner(0/1/2)]
    b.tiles = [0, 0, 0];
  } else if (g === "payload") {
    // tiles: [redPct, bluePct, cartX*100, pusher(0/1/2)]
    b.tiles = [0, 0, 0, 0];
  } else if (g === "boss_titan") {
    // tiles: [huntersHits, titanHits, titanHp, titanMaxHp, slamTick]
    b.tiles = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  } else if (g === "boss_sniper") {
    b.tiles = [0, 0, 0, 0];
  } else if (g === "boss_tag") {
    b.tiles = [0, 0];
  } else if (g === "team_paint") {
    b.tiles = Array(162).fill(0);
  } else if (g === "team_bomb") {
    b.tiles = Array(34).fill(1);
    b.tiles[32] = 0;
    b.tiles[33] = 0;
    b.ore = [
      { x: 0, z: -2.4, index: 0 },
      { x: 0, z: 2.4, index: 0 },
    ];
  }
  return b;
}

export function spawnTeam(
  g: TeamGame,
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
  s.guard = 1.0;
  s.delay = 0;
  s.clock = 0;
  s.fall = false;
  s.origin = 0;
  s.hp = 5;
  s.levels = [team]; // remember original team!

  const side = team === 1 ? -1 : 1;
  const row = rowOffset(i, size);

  if (g === "tug") {
    s.x = side * (3.6 + i * 0.9);
    s.z = 0;
    s.angle = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    s.progress = 0;
  } else if (g === "ctf" || g === "soccer" || g === "payload" || g === "team_bomb") {
    s.x = side * 6.8;
    s.z = row * 2.0;
    s.angle = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    if (g === "team_bomb") s.hp = 2;
  } else if (g === "koth") {
    s.x = side * 8.0;
    s.z = row * 2.1;
    s.angle = side < 0 ? Math.PI / 2 : -Math.PI / 2;
  } else if (g === "boss_titan") {
    if (team === 2) {
      s.x = 0;
      s.z = 0;
      s.hp = titanHealth(n-1);
      s.angle = 0;
    } else {
      const a = (i * Math.PI * 2) / Math.max(1, size);
      s.x = 7.8 * Math.sin(a);
      s.z = 6.5 * Math.cos(a);
      s.angle = a + Math.PI;
      s.hp = n<=3?5:4;
    }
  } else if (g === "boss_sniper") {
    if (team === 2) {
      s.x = 0;
      s.z = 0;
      s.hp = 99;
    } else {
      s.x = row * 2.1;
      s.z = 13.0;
      s.angle = Math.PI;
      s.hp = 2; // 2 hits to eliminate so it lasts!
    }
  } else if (g === "boss_tag") {
    if (team === 2) {
      s.x = 0;
      s.z = -3.4; // clear of center pillar [0, 0]!
      s.angle = 0;
    } else {
      const spots = [
        [0, 5.8],
        [-9.2, -5.6],
        [9.2, -5.6],
        [-9.2, 5.6],
        [9.2, 5.6],
        [-2.8, 5.8],
        [2.8, 5.8],
        [0, -6.0],
        [3.1, -6.0],
      ];
      const [tx, tz] = spots[i % spots.length];
      s.x = tx;
      s.z = tz;
      s.angle = Math.atan2(-tx, -tz);
    }
    s.hp = 1;
  } else if (g === "team_paint") {
    s.x = side * 8.4;
    s.z = row * 1.9;
    s.angle = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    s.hp = 3;
  }
}

const dt = 1 / 60;

export function simulateTeam<P extends Driver>(
  game: TeamGame,
  players: P[],
  shots: Shot[],
  t: number,
  seed: number,
  b: ReturnType<typeof board>,
  fx: (p: { x: number; y: number; z: number }, c: number) => void,
) {
  const red = players.reduce((n, p) => n + Number(p.team === 1), 0);
  const blue = players.length - red;
  const held = (p: P, k: string, a: string) =>
    Number(p.keys.has(k) || p.keys.has(a));

  if (game === "tug") {
    const n1 = Math.max(1, red);
    const n2 = Math.max(1, blue);
    let pull = 0;
    for (const p of players) {
      const s = p.sim;
      s.clock += dt;
      let aTap = p.taps.has("KeyA") || p.taps.has("ArrowLeft");
      let dTap = p.taps.has("KeyD") || p.taps.has("ArrowRight");
      if (p.bot && s.clock > 0.21 + roll(seed + p.id, Math.floor(t * 4)) * 0.14) {
        s.clock = 0;
        if (s.progress === 0) aTap = true;
        else dTap = true;
      }
      const wantedA = s.progress === 0;
      if ((wantedA && aTap) || (!wantedA && dTap)) {
        s.progress = 1 - s.progress;
        s.points++;
        // Normalized by team size so uneven teams stay balanced!
        pull += p.team === 1 ? -1 / n1 : 1 / n2;
      }
    }
    const rope = clamp((b.tiles[2] ?? 0) + pull * 10.5, 480);
    b.tiles[2] = rope; // Rounding each tap gives four players more total force than five.
    b.tiles[0] = Math.max(0, Math.round(-rope / 4.6));
    b.tiles[1] = Math.max(0, Math.round(rope / 4.6));
    for (const p of players) {
      const side = p.team === 1 ? -1 : 1;
      p.sim.x = side * (3.6 + p.sim.slot * 0.9) + rope / 100;
      p.face = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      p.metric = p.team === 1 ? rope : -rope;
    }
    if (Math.abs(rope) >= 460) {
      const loserTeam = rope > 0 ? 1 : 2;
      for (const p of players) if (p.team === loserTeam) p.sim.hp = 0;
      return players.filter((p) => p.sim.hp <= 0);
    }
    return [];
  }

  if (game === "ctf") {
    if (b.tiles[2] >= 0 && !players.some((p) => p.id === b.tiles[2])) b.tiles[2] = -1;
    if (b.tiles[3] >= 0 && !players.some((p) => p.id === b.tiles[3])) b.tiles[3] = -1;
    const redBase = { x: -9.5, z: 0 };
    const blueBase = { x: 9.5, z: 0 };
    const hitWall = (x: number, z: number) =>
      ctfWalls.some(([wx, wz]) => Math.abs(x - wx) < 1.25 && Math.abs(z - wz) < 1.25);

    for (const p of players) {
      const s = p.sim;
      s.guard -= dt;
      s.delay -= dt;
      p.stun -= dt;
      p.cool -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let hit = p.taps.has("KeyF");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");

      const carrying =
        (p.team === 1 && b.tiles[3] === p.id) ||
        (p.team === 2 && b.tiles[2] === p.id);
      const myBase = p.team === 1 ? redBase : blueBase;
      const enemyBase = p.team === 1 ? blueBase : redBase;

      if (p.bot) {
        const goal = carrying ? myBase : enemyBase;
        h = goal.x - s.x;
        v = -(goal.z - s.z);
        if (Math.abs(s.x) < 5.5 && Math.abs(s.z) < 1.5) v += p.id % 2 ? 1.5 : -1.5;
        hit = Math.random() < 0.04;
        dash = Math.random() < 0.02;
      }

      if (dash && p.cool <= 0 && p.stun <= 0) {
        p.cool = 1.4;
        s.delay = 0.13;
      }
      const len = Math.max(1, Math.hypot(h, v));
      const spd = (p.stun > 0 ? 1.4 : s.delay > 0 ? 10.4 : carrying ? 5.65 : 6.45) * teamPace(p.team, red, blue);
      const nx = clamp(s.x + (h / len) * spd * dt, 10.8);
      const nz = clamp(s.z - (v / len) * spd * dt, 7.2);
      if (!hitWall(nx, s.z)) s.x = nx;
      if (!hitWall(s.x, nz)) s.z = nz;
      if (h || v) s.angle = Math.atan2(h, -v);

      const enemyFlagIdx = p.team === 1 ? 3 : 2;
      if (b.tiles[enemyFlagIdx] === -1 && Math.hypot(s.x - enemyBase.x, s.z - enemyBase.z) < 1.55) {
        b.tiles[enemyFlagIdx] = p.id;
        fx({ x: s.x, y: 1.4, z: s.z }, 0xffdc42);
      }
      if (carrying && Math.hypot(s.x - myBase.x, s.z - myBase.z) < 1.75) {
        b.tiles[p.team - 1]++;
        b.tiles[enemyFlagIdx] = -1;
        s.points += 3;
        fx({ x: myBase.x, y: 1.6, z: myBase.z }, 0x33ffee);
      }
      if ((hit || s.delay > 0) && p.stun <= 0) {
        for (const q of players) {
          if (q.team === p.team || q.sim.guard > 0) continue;
          if (Math.hypot(q.sim.x - s.x, q.sim.z - s.z) < 1.8) {
            q.stun = 0.6;
            q.sim.guard = 1.05;
            const myFlagIdx = p.team === 1 ? 2 : 3;
            if (b.tiles[myFlagIdx] === q.id) {
              b.tiles[myFlagIdx] = -1;
              s.points++;
              fx({ x: q.sim.x, y: 1.4, z: q.sim.z }, 0xffc900);
            }
          }
        }
      }
      p.face = s.angle;
      p.metric = -b.tiles[p.team - 1] * 100;
    }
    return [];
  }

  if (game === "soccer") {
    const ball = b.ore[0];
    const vel = b.ore[1];
    if (b.tiles[2] > 0) {
      b.tiles[2]--;
      return [];
    }
    for (const p of players) {
      const s = p.sim;
      s.delay -= dt;
      s.guard -= dt;
      p.cool -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let kick = p.taps.has("KeyF") || p.taps.has("Space");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");

      if (p.bot) {
        const goalX = p.team === 1 ? 11 : -11;
        const dir = Math.sign(goalX);
        const attack = ball.x * dir;
        const behindX = ball.x - dir * 0.85;
        // A keeper covers the line. Outfield players approach from different angles.
        const keeper = s.slot === 0 && (p.team === 1 ? red : blue) >= 3 && attack > -6;
        h = (keeper ? -dir * 8.6 : behindX) - s.x;
        const offset = Math.sin(t * 1.4 + p.id * 2.4) * 0.8;
        v = s.z - (keeper ? clamp(ball.z, 2.25) : ball.z + offset);
        kick = Math.hypot(ball.x - s.x, ball.z - s.z) < 1.55 && s.guard <= 0;
        dash = Math.hypot(ball.x - s.x, ball.z - s.z) > 4.2 && Math.random() < 0.02;
      }

      if (dash && p.cool <= 0) {
        p.cool = 1.25;
        s.delay = 0.13;
      }
      const len = Math.max(1, Math.hypot(h, v));
      const spd = (s.delay > 0 ? 10.6 : 6.7) * teamPace(p.team, red, blue);
      s.x = clamp(s.x + (h / len) * spd * dt, 10.6);
      s.z = clamp(s.z - (v / len) * spd * dt, 7.0);
      if (h || v) s.angle = Math.atan2(h, -v);

      const dx = ball.x - s.x,
        dz = ball.z - s.z,
        d = Math.hypot(dx, dz);
      if (d < 1.22 && d > 0.01) {
        const power = kick && s.guard <= 0 ? 17.5 : s.delay > 0 ? 12.5 : 8.2;
        if (kick && s.guard <= 0) {
          s.guard = 0.35;
          fx({ x: ball.x, y: 0.7, z: ball.z }, 0x33ffee);
        }
        if (p.bot && kick) {
          const aim = Math.atan2(Math.sin(t * 2 + p.id) * 2 - ball.z, (p.team === 1 ? 11 : -11) - ball.x);
          vel.x = Math.cos(aim) * power;
          vel.z = Math.sin(aim) * power;
        } else {
          vel.x = (dx / d) * power;
          vel.z = (dz / d) * power;
        }
      }
      p.face = s.angle;
    }

    ball.x += vel.x * dt;
    ball.z += vel.z * dt;
    vel.x *= 0.978;
    vel.z *= 0.978;
    if (Math.abs(ball.z) > 6.9) {
      ball.z = clamp(ball.z, 6.9);
      vel.z *= -0.82;
    }
    if (Math.abs(ball.x) > 10.7) {
      if (Math.abs(ball.z) < 2.65) {
        if (ball.x > 0) b.tiles[0]++;
        else b.tiles[1]++;
        fx({ x: ball.x, y: 1.2, z: ball.z }, 0xffdc42);
        ball.x = 0;
        ball.z = 0;
        vel.x = 0;
        vel.z = 0;
        b.tiles[2] = 75; // 1.25s kickoff reset
        for (const p of players) {
          p.sim.x = (p.team === 1 ? -1 : 1) * 6.5;
          p.sim.z = rowOffset(p.sim.slot, p.team === 1 ? red : blue) * 1.9;
        }
      } else {
        ball.x = clamp(ball.x, 10.7);
        vel.x *= -0.82;
      }
    }
    for (const p of players) p.metric = -b.tiles[p.team - 1] * 100;
    return [];
  }

  if (game === "koth") {
    const z = kothZone(seed, t);
    let c1 = 0,
      c2 = 0;
    for (const p of players) {
      const s = p.sim;
      s.guard -= dt;
      s.delay -= dt;
      p.stun -= dt;
      p.cool -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let hit = p.taps.has("KeyF");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");
      let jump = p.taps.has("Space");

      if (p.bot) {
        h = z.x + Math.sin(t + p.id) * 1.4 - s.x;
        v = -(z.z + Math.cos(t + p.id) * 1.4 - s.z);
        hit = Math.random() < 0.05;
        dash = Math.random() < 0.02;
      }
      if (dash && p.cool <= 0 && p.stun <= 0) {
        p.cool = 1.3;
        s.delay = 0.13;
      }
      if (jump && s.y <= 0.7) s.vy = 8.4;
      s.vy -= 22 * dt;
      s.y = Math.max(0.68, s.y + s.vy * dt);
      if (s.y <= 0.68) s.vy = 0;

      const len = Math.max(1, Math.hypot(h, v));
      const spd = (p.stun > 0 ? 1.2 : s.delay > 0 ? 10.4 : 6.3) * teamPace(p.team, red, blue);
      s.x = clamp(s.x + (h / len) * spd * dt, 10.0);
      s.z = clamp(s.z - (v / len) * spd * dt, 7.2);
      if (h || v) s.angle = Math.atan2(h, -v);

      if ((hit || s.delay > 0) && s.guard <= 0 && p.stun <= 0) {
        s.guard = players.length === 9 && (p.team === 1 ? red : blue) === 4 ? 0.36 : 0.48;
        for (const q of players) {
          if (q.team === p.team) continue;
          const dx = q.sim.x - s.x,
            dz = q.sim.z - s.z,
            d = Math.hypot(dx, dz);
          if (d < 1.95 && d > 0.01) {
            q.sim.x = clamp(q.sim.x + (dx / d) * 2.1, 10.0);
            q.sim.z = clamp(q.sim.z + (dz / d) * 2.1, 7.2);
            q.stun = 0.35;
            fx({ x: q.sim.x, y: 1.0, z: q.sim.z }, 0xffc900);
          }
        }
      }
      p.face = s.angle;
    }
    // Count once all shoves in the tick have been resolved.
    for (const p of players) {
      if (Math.hypot(p.sim.x - z.x, p.sim.z - z.z) < z.r) {
        if (p.team === 1) c1++;
        else c2++;
      }
    }
    if (players.length === 9 && red && blue) {
      c1 *= Math.max(red, blue) / red;
      c2 *= Math.max(red, blue) / blue;
    }
    if (c1 > c2) {
      b.tiles[0] += dt * 10;
      b.tiles[2] = 1;
    } else if (c2 > c1) {
      b.tiles[1] += dt * 10;
      b.tiles[2] = 2;
    } else {
      b.tiles[2] = 0;
    }
    for (const p of players) p.metric = -Math.round(b.tiles[p.team - 1]);
    return [];
  }

  if (game === "payload") {
    let cartX = (b.tiles[2] ?? 0) / 100;
    let c1 = 0,
      c2 = 0;
    for (const p of players) {
      const s = p.sim;
      s.guard -= dt;
      s.delay -= dt;
      p.stun -= dt;
      p.cool -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let hit = p.taps.has("KeyF");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");

      if (p.bot) {
        h = cartX - s.x + (p.team === 1 ? -0.9 : 0.9);
        v = -s.z + Math.sin(t + p.id) * 1.2;
        hit = Math.random() < 0.05;
        dash = Math.random() < 0.02;
      }
      if (dash && p.cool <= 0 && p.stun <= 0) {
        p.cool = 1.3;
        s.delay = 0.13;
      }
      const len = Math.max(1, Math.hypot(h, v));
      const spd = p.stun > 0 ? 1.4 : s.delay > 0 ? 10.4 : 6.4;
      s.x = clamp(s.x + (h / len) * spd * dt, 10.6);
      s.z = clamp(s.z - (v / len) * spd * dt, 6.6);
      if (h || v) s.angle = Math.atan2(h, -v);

      if ((hit || s.delay > 0) && s.guard <= 0 && p.stun <= 0) {
        s.guard = 0.48;
        for (const q of players) {
          if (q.team === p.team) continue;
          const dx = q.sim.x - s.x,
            dz = q.sim.z - s.z,
            d = Math.hypot(dx, dz);
          if (d < 1.95 && d > 0.01) {
            q.sim.x = clamp(q.sim.x + (dx / d) * 2.1, 10.6);
            q.sim.z = clamp(q.sim.z + (dz / d) * 2.1, 6.6);
            q.stun = 0.35;
            fx({ x: q.sim.x, y: 1.0, z: q.sim.z }, 0xffc900);
          }
        }
      }
      if (Math.hypot(s.x - cartX, s.z) < 2.8) {
        if (p.team === 1) c1++;
        else c2++;
      }
      p.face = s.angle;
    }
    if (players.length === 9 && red && blue) {
      c1 *= Math.max(red, blue) / red;
      c2 *= Math.max(red, blue) / blue;
    }
    if (c1 > c2) {
      cartX = Math.min(9.8, cartX + dt * (1.25 + (c1 - c2) * 0.45));
      b.tiles[3] = 1;
    } else if (c2 > c1) {
      cartX = Math.max(-9.8, cartX - dt * (1.25 + (c2 - c1) * 0.45));
      b.tiles[3] = 2;
    } else {
      b.tiles[3] = 0;
    }
    b.tiles[2] = Math.round(cartX * 100);
    b.tiles[0] = Math.max(0, Math.round((cartX + 9.8) * 5.1));
    b.tiles[1] = Math.max(0, Math.round((9.8 - cartX) * 5.1));
    for (const p of players) p.metric = p.team === 1 ? -cartX * 100 : cartX * 100;
    if (Math.abs(cartX) >= 9.6) {
      const loser = cartX > 0 ? 2 : 1;
      for (const p of players) if (p.team === loser) p.sim.hp = 0;
      return players.filter((p) => p.sim.hp <= 0);
    }
    return [];
  }

  if (game === "boss_titan") {
    const titan = players.find((p) => p.team === 2);
    const hunters = players.filter((p) => p.team === 1);
    const maxHp = b.tiles[3] || titanHealth(hunters.length);
    if (t <= dt*1.5) {
      b.tiles[3] = maxHp;
      if (titan) b.tiles[2]=titan.sim.hp = maxHp;
    }
    const hit=(q:P)=>{
      if(q.sim.guard>0 || !titan)return;
      q.sim.hp--; q.sim.guard=1.48;
      titan.sim.points++; b.tiles[1]++;
      fx({x:q.sim.x,y:1,z:q.sim.z},0xff4400);
    };
    if (b.tiles[4] > 0) b.tiles[4]--;
    if (b.tiles[8]>0)b.tiles[8]--;
    if(b.tiles[5]>0 && --b.tiles[5]===0){
      const x=b.tiles[6],z=b.tiles[7];
      fx({x,y:.45,z},0xff6327);
      for(const q of hunters)if(Math.hypot(q.sim.x-x,q.sim.z-z)<3.05)hit(q);
    }
    if(titan && t>1 && !b.tiles[8] && (titan.bot || titan.taps.has("KeyQ")) && hunters.length){
      const range=(q:P)=>Math.hypot(q.sim.x-titan.sim.x,q.sim.z-titan.sim.z);
      const far=hunters.reduce((a,b)=>range(a)>range(b)?a:b);
      b.tiles[5]=54; b.tiles[6]=far.sim.x; b.tiles[7]=far.sim.z; b.tiles[8]=288;
    }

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
        if (p.bot && hunters.length) {
          const near = [...hunters].sort(
            (a, c) =>
              Math.hypot(a.sim.x - s.x, a.sim.z - s.z) -
              Math.hypot(c.sim.x - s.x, c.sim.z - s.z),
          )[0];
          h = near.sim.x - s.x;
          v = -(near.sim.z - s.z);
          const d = Math.hypot(h, v);
          space = d < 4.65 && s.clock <= 0 && near.sim.guard<=0;
          dash = d > 3.9+roll(seed+p.id,Math.floor(t)) && p.cool <= 0;
          act = d < 3.2;
        }
        if (dash && p.cool <= 0) {
          p.cool = 2.05;
          s.delay = 0.26;
        }
        const len = Math.max(1, Math.hypot(h, v));
        const spd = s.delay > 0 ? 15 : 6.42+.1*hunters.length+(s.hp<maxHp*.4?.72:0);
        s.x = clamp(s.x + (h / len) * spd * dt, titanBounds[0]);
        s.z = clamp(s.z - (v / len) * spd * dt, titanBounds[1]);
        if (h || v) s.angle = Math.atan2(h, -v);

        if (t > 1.0 && ((space && s.clock <= 0) || (act && s.guard <= 0))) {
          space=space && s.clock<=0;
          if (space) {
            s.clock = 2.1;
            b.tiles[4] = 28; // visual shockwave timer
          } else s.guard = 0.6;
          const rad = space ? 4.85 : 3.25;
          fx({ x: s.x, y: 0.4, z: s.z }, 0xff4400);
          for (const q of hunters) {
            if (q.sim.guard > 0) continue;
            if (Math.hypot(q.sim.x - s.x, q.sim.z - s.z) < rad && (!space || q.sim.y < 1.55)) {
              hit(q);
            }
          }
        }
        b.tiles[2] = Math.max(0, s.hp);
      } else {
        if (p.bot && titan) {
          const d = Math.hypot(titan.sim.x - s.x, titan.sim.z - s.z);
          const dx=(s.x-titan.sim.x)/Math.max(.1,d),dz=(s.z-titan.sim.z)/Math.max(.1,d);
          if(!s.origin)s.origin=roll(seed,p.id)<.5?1:-1;
          const inward=dx*s.z-dz*s.x;
          if((Math.abs(s.x)>9.7||Math.abs(s.z)>6.7) && Math.abs(inward)>1)
            s.origin=-Math.sign(inward);
          const flee=clamp((5.65+roll(seed+7,p.id)*1.5-d)*.37,.85);
          h=dx*flee-dz*s.origin;
          v=-dz*flee-dx*s.origin;
          dash=d<4.2;
          space=d<4.9 && titan.sim.clock<=.1;
          if(s.ammo?.left===0|| (b.tiles[5]>0&&Math.hypot(s.x-b.tiles[6],s.z-b.tiles[7])<3.2)){
            h=-s.x*.55+Math.sin(p.id+t)*3;v=s.z*.55+Math.cos(p.id+t)*3;dash=true;
          }
          act = s.delay <= 0;
        }
        if (dash && p.cool <= 0) {
          p.cool = 1.4;
          s.charge = 0.14;
        }
        s.charge -= dt;
        if (space && s.y <= 0.7) s.vy = 8.8;
        s.vy -= 22 * dt;
        s.y = Math.max(0.68, s.y + s.vy * dt);
        if (s.y <= 0.68) s.vy = 0;

        const len = Math.max(1, Math.hypot(h, v));
        const spd = s.charge > 0 ? 10.4 : 6.4;
        s.x = clamp(s.x + (h / len) * spd * dt, titanBounds[0]);
        s.z = clamp(s.z - (v / len) * spd * dt, titanBounds[1]);
        if (h || v) s.angle = Math.atan2(h, -v);

        if (t > 1.0 && act && s.delay <= 0 && titan && shoot(s,3)) {
          s.delay = .66;
          const a = Math.atan2(titan.sim.x - s.x, titan.sim.z - s.z);
          shots.push({
            owner: p.id,
            x: s.x,
            z: s.z,
            dx: Math.sin(a) * 20,
            dz: Math.cos(a) * 20,
            ttl: 1.2,
          });
        }
      }
      p.face = s.angle;
    }

    for (let i = shots.length - 1; i >= 0; i--) {
      const sh = shots[i];
      sh.ttl -= dt;
      sh.x += sh.dx * dt;
      sh.z += sh.dz * dt;
      if (sh.ttl <= 0) {
        shots.splice(i, 1);
        continue;
      }
      if (titan && titan.sim.hp > 0 && Math.hypot(titan.sim.x - sh.x, titan.sim.z - sh.z) < 1.4) {
        if(titan.sim.delay>0){
          fx({x:sh.x,y:1,z:sh.z},0xffdd66);
          shots.splice(i,1);continue;
        }
        titan.sim.hp--;
        b.tiles[0]++;
        b.tiles[2] = Math.max(0, titan.sim.hp);
        fx({ x: titan.sim.x, y: 1.5, z: titan.sim.z }, 0x33ffee);
        shots.splice(i, 1);
      }
    }

    const titanAlive = titan && titan.sim.hp > 0;
    
    for (const p of players) {
      // If time expires and Titan still lives, Titan wins!
      if (p.team === 2) p.metric = titanAlive ? -100 : 100;
      else p.metric = !titanAlive ? -100 : 100;
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  if (game === "boss_sniper") {
    const sniper = players.find((p) => p.team === 2);
    const runners = players.filter((p) => p.team === 1);
    if (sniper) {
      const s = sniper.sim;
      s.delay -= dt;
      let h = held(sniper, "KeyD", "ArrowRight") - held(sniper, "KeyA", "ArrowLeft");
      let v = held(sniper, "KeyW", "ArrowUp") - held(sniper, "KeyS", "ArrowDown");
      let fire = sniper.taps.has("Space") || sniper.taps.has("KeyF");

      if (sniper.bot && runners.length) {
        const target = runners.find((r) => !r.finishTime && r.sim.hp > 0) ?? runners[0];
        if (target) {
          h = clamp((target.sim.x - s.x) * 0.85, 1);
          v = clamp(-(target.sim.z - s.z) * 0.85, 1);
          fire =
            t > 1.2 &&
            Math.hypot(target.sim.x - s.x, target.sim.z - s.z) < 1.35 &&
            s.delay <= 0;
        }
      }
      s.x = clamp(s.x + h * 11.2 * dt, 9.5);
      s.z = clamp(s.z - v * 11.2 * dt, 13.5);
      b.tiles[2] = Math.round(s.x * 100);
      b.tiles[3] = Math.round(s.z * 100);

      if (t > 1.0 && fire && s.delay <= 0) {
        s.delay = Math.max(.42,1.14-.09*runners.length);
        fx({ x: s.x, y: 0.7, z: s.z }, 0xff3311);
        for (const r of runners) {
          if (r.finishTime || r.sim.hp <= 0 || r.sim.guard > 0) continue;
          const behindWall = sniperWalls.some(
            ([wx, wz]) => Math.abs(r.sim.x - wx) < 1.85 && Math.abs(r.sim.z - wz) < 1.15,
          );
          if (!behindWall && Math.hypot(r.sim.x - s.x, r.sim.z - s.z) < 1.45) {
            r.sim.hp--;
            r.sim.guard = 1.15;
            if (r.sim.hp <= 0) {
              b.tiles[1]++;
              s.points++;
            }
            fx({ x: r.sim.x, y: 1.0, z: r.sim.z }, 0xff4400);
          }
        }
      }
    }

    for (const r of runners) {
      if (r.finishTime || r.sim.hp <= 0) continue;
      const s = r.sim;
      s.guard -= dt;
      s.delay -= dt;
      r.cool -= dt;
      let h = held(r, "KeyD", "ArrowRight") - held(r, "KeyA", "ArrowLeft");
      let v = held(r, "KeyW", "ArrowUp") - held(r, "KeyS", "ArrowDown");
      let dash = r.taps.has("ShiftLeft") || r.taps.has("ShiftRight");

      if (r.bot) {
        v = 1;
        h = Math.sin(t * 1.9 + r.id * 3) * 0.85;
        dash = Math.random() < 0.02;
      }
      if (dash && r.cool <= 0) {
        r.cool = 1.5;
        s.delay = 0.14;
      }
      const len = Math.max(1, Math.hypot(h, v));
      const spd = s.delay > 0 ? 7.8 : 3.9;
      const nx = clamp(s.x + (h / len) * spd * dt, 9.2);
      const nz = clamp(s.z - (v / len) * spd * dt, 13.8);
      const hitW = (x: number, z: number) =>
        sniperWalls.some(([wx, wz]) => Math.abs(x - wx) < 1.7 && Math.abs(z - wz) < 0.78);
      if (!hitW(nx, s.z)) s.x = nx;
      if (!hitW(s.x, nz)) s.z = nz;
      if (h || v) s.angle = Math.atan2(h, -v);
      r.face = s.angle;
      if (s.z <= -12.5) {
        r.finishTime = t;
        b.tiles[0]++;
        r.sim.points += 3;
        fx({ x: s.x, y: 1.4, z: s.z }, 0x33ffee);
      }
    }

    const activeRunners = runners.filter((r) => !r.finishTime && r.sim.hp > 0);
    for (const p of players) {
      if (p.team === 2) p.metric = b.tiles[0] > 0 ? 100 : -100;
      else p.metric = b.tiles[0] > 0 ? -100 : 100;
    }
    if (b.tiles[0]>0 || activeRunners.length === 0) {
      const loser = b.tiles[0] > 0 ? 2 : 1;
      for (const p of players) if (p.team === loser) p.sim.hp = 0;
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  if (game === "boss_tag") {
    for (const p of players) {
      const s = p.sim;
      s.delay -= dt;
      p.cool -= dt;
      s.guard-=dt;
      if (p.team === 1) s.points += dt; // survival time!
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");

      if (p.bot) {
        if (p.team === 2) {
          const prey = players
            .filter((q) => q.team === 1)
            .sort(
              (a, c) =>
                Math.hypot(a.sim.x - s.x, a.sim.z - s.z) -
                Math.hypot(c.sim.x - s.x, c.sim.z - s.z),
            )[0];
          if (prey) {
            h = prey.sim.x - s.x;
            v = -(prey.sim.z - s.z);
          }
        } else {
          const hunter = players
            .filter((q) => q.team === 2)
            .sort(
              (a, c) =>
                Math.hypot(a.sim.x - s.x, a.sim.z - s.z) -
                Math.hypot(c.sim.x - s.x, c.sim.z - s.z),
            )[0];
          if (hunter) {
            h = s.x - hunter.sim.x - s.x * 0.1;
            v = -(s.z - hunter.sim.z) + s.z * 0.1;
          }
        }
        dash = Math.random() < 0.02;
      }

      if (dash && p.cool <= 0) {
        p.cool = 1.45;
        s.delay = 0.13;
      }
      const len = Math.max(1, Math.hypot(h, v));
      const base = p.team === 2 ? 6.45 : 6.0;
      const spd = s.delay > 0 ? 10.4 : base;
      const nx = clamp(s.x + (h / len) * spd * dt, 10.6);
      const nz = clamp(s.z - (v / len) * spd * dt, 7.2);
      const hitW = (x: number, z: number) =>
        tagWalls.some(([wx, wz]) => Math.abs(x - wx) < 1.35 && Math.abs(z - wz) < 1.35);
      if (!hitW(nx, s.z)) s.x = nx;
      else if(p.bot && !hitW(s.x,s.z+spd*dt))s.z=clamp(s.z+spd*dt,7.2);
      if (!hitW(s.x, nz)) s.z = nz;
      else if(p.bot && !hitW(s.x+spd*dt,s.z))s.x=clamp(s.x+spd*dt,10.6);
      if (h || v) s.angle = Math.atan2(h, -v);
      p.face = s.angle;
    }

    if (t > 2.5) {
      for (const stalker of players) {
        if (stalker.team !== 2 || stalker.sim.guard>0) continue;
        for (const surv of players) {
          if (surv.team !== 1) continue;
          if (Math.hypot(stalker.sim.x - surv.sim.x, stalker.sim.z - surv.sim.z) < 1.15) {
            surv.team = 2;
            surv.sim.guard=1.3;
            stalker.sim.guard=.6;
            if(stalker.sim.levels[0]===2)stalker.sim.points += 5;

            fx({ x: surv.sim.x, y: 1.2, z: surv.sim.z }, 0xff2244);
            break;
          }
        }
      }
    }
    const survivors = players.filter((p) => p.team === 1).length;
    b.tiles[0] = survivors;
    b.tiles[1] = players.length - survivors;
    for (const p of players) p.metric = p.team === 1 ? -100 : 100 - p.sim.points;
    // arena.ts checks t1Alive === 0 and immediately ends the round!
    return [];
  }

  if (game === "team_paint") {
    const hitWall = (x: number, z: number) =>
      paintWalls.some(([wx, wz]) => Math.abs(x - wx) < 1.25 && Math.abs(z - wz) < 1.25);

    for (const p of players) {
      const s = p.sim;
      s.guard -= dt;
      s.delay -= dt;
      s.clock -= dt;
      s.charge -= dt;
      let strafe = Number(p.keys.has("KeyD")) - Number(p.keys.has("KeyA"));
      let fwd =
        Number(p.keys.has("KeyW") || p.keys.has("ArrowUp")) -
        Number(p.keys.has("KeyS") || p.keys.has("ArrowDown"));
      const turnKeys =
        Number(p.keys.has("KeyQ") || p.keys.has("ArrowLeft")) -
        Number(p.keys.has("KeyE") || p.keys.has("ArrowRight"));
      let fire = p.taps.has("KeyF") || p.keys.has("KeyF");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");

      if (p.bot) {
        const enemy = players
          .filter((q) => q.team !== p.team)
          .sort(
            (a, c) =>
              Math.hypot(a.sim.x - s.x, a.sim.z - s.z) -
              Math.hypot(c.sim.x - s.x, c.sim.z - s.z),
          )[0];
        if (enemy) {
          const d = Math.atan2(enemy.sim.x - s.x, enemy.sim.z - s.z) - s.angle;
          const turn = Math.atan2(Math.sin(d), Math.cos(d));
          s.angle += clamp(turn * 4, 3.0) * dt;
          fwd = 0.85;
          strafe = Math.sin(t * 2 + p.id);
          fire = true;
          if(s.ammo?.left===0)[fwd,strafe]=reposition(p,t);
        }
      } else {
        if (Number.isFinite(p.aim) && p.aim !== 0) {
          s.angle -= p.aim;
          p.aim = 0;
        }
        if (turnKeys) s.angle += turnKeys * dt * 2.8;
      }

      if (dash && s.clock <= 0) {
        s.clock = 1.5;
        s.charge = 0.14;
      }
      const dx = Math.sin(s.angle),
        dz = Math.cos(s.angle);
      const mx = fwd * dx - strafe * dz,
        mz = fwd * dz + strafe * dx,
        len = Math.max(1, Math.hypot(mx, mz));
      const spd = (s.charge > 0 ? 10.4 : 6.2) * teamPace(p.team, red, blue);
      const nx = clamp(s.x + (mx / len) * spd * dt, 10.2);
      const nz = clamp(s.z + (mz / len) * spd * dt, 6.3);
      if (!hitWall(nx, s.z)) s.x = nx;
      if (!hitWall(s.x, nz)) s.z = nz;

      const gx = Math.max(0, Math.min(15, Math.floor(s.x / 1.3) + 8));
      const gz = Math.max(0, Math.min(9, Math.floor(s.z / 1.3) + 5));
      b.tiles[gz * 16 + gx] = p.team;

      if (fire && s.delay <= 0 && shoot(s,7)) {
        s.delay = 0.24;
        shots.push({
          owner: p.id,
          x: s.x + dx * 0.55,
          z: s.z + dz * 0.55,
          dx: dx * 22,
          dz: dz * 22,
          ttl: 0.85,
        });
      }
      p.face = s.angle;
    }

    for (let i = shots.length - 1; i >= 0; i--) {
      const sh = shots[i];
      const owner = players.find((o) => o.id === sh.owner);
      const team = owner?.team ?? 1;
      sh.ttl -= dt;
      sh.x += sh.dx * dt;
      sh.z += sh.dz * dt;
      const gx = Math.max(0, Math.min(15, Math.floor(sh.x / 1.3) + 8));
      const gz = Math.max(0, Math.min(9, Math.floor(sh.z / 1.3) + 5));
      b.tiles[gz * 16 + gx] = team;
      if (gx > 0) b.tiles[gz * 16 + gx - 1] = team;
      if (gx < 15) b.tiles[gz * 16 + gx + 1] = team;

      if (
        sh.ttl <= 0 ||
        Math.abs(sh.x) > 10.5 ||
        Math.abs(sh.z) > 6.5 ||
        hitWall(sh.x, sh.z)
      ) {
        shots.splice(i, 1);
        continue;
      }
      const victim = players.find(
        (q) =>
          q.team !== team &&
          q.sim.guard <= 0 &&
          Math.hypot(q.sim.x - sh.x, q.sim.z - sh.z) < 0.72,
      );
      if (victim) {
        victim.sim.x = victim.team === 1 ? -9.2 : 9.2;
        victim.sim.z = (victim.sim.slot-2)*1.3;
        victim.sim.guard = 1.4;
        if (owner) owner.sim.points++;
        fx({ x: sh.x, y: 1.0, z: sh.z }, team === 1 ? 0xff4b3e : 0x35a7ff);
        shots.splice(i, 1);
      }
    }
    let t1 = 0,
      t2 = 0;
    for (let i = 0; i < 160; i++) {
      if (b.tiles[i] === 1) t1++;
      else if (b.tiles[i] === 2) t2++;
    }
    b.tiles[160] = t1;
    b.tiles[161] = t2;
    for (const p of players) p.metric = -(p.team === 1 ? t1 : t2);
    return [];
  }

  // team_bomb (Saperzy — destroyed tiles become real pits you must jump over!)
  const tileIntact = (x: number, z: number) => {
    if (Math.abs(x) <= 1.25 && Math.abs(z) <= 6.5) return true; // neutral center strip
    if (Math.abs(x) > 9.7 || Math.abs(z) > 6.5) return false;
    const isRight = x > 0;
    const col = Math.floor((Math.abs(x) - 1.25) / 2.1);
    const row = Math.floor((z + 6.2) / 3.1);
    if (col < 0 || col > 3 || row < 0 || row > 3) return false;
    const idx = (isRight ? 16 : 0) + row * 4 + col;
    return b.tiles[idx] === 1;
  };

  for (const p of players) {
    const s = p.sim;
    s.delay -= dt;
    p.cool -= dt;
    let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
    let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
    let act = p.taps.has("KeyF");
    let jump = p.taps.has("Space");
    let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");

    if (p.bot) {
      if (s.progress === 0) {
        const free = b.ore.find((o) => o.index === 0);
        if (free) {
          h = free.x - s.x;
          v = -(free.z - s.z);
          act = Math.hypot(h, v) < 1.4;
        }
      } else {
        const enemySide = p.team === 1 ? 5.2 : -5.2;
        h = enemySide - s.x;
        v = -s.z + Math.sin(t + p.id) * 2.5;
        act = Math.abs(s.x - enemySide) < 2.2;
      }
      if (!tileIntact(s.x + h * 0.5, s.z - v * 0.5) && s.y <= 0.72) jump = true;
    }

    if (dash && p.cool <= 0) {
      p.cool = 1.4;
      s.delay = 0.13;
    }
    if (jump && s.y <= 0.72 && tileIntact(s.x, s.z)) s.vy = 9.0;
    s.vy -= 23 * dt;
    s.y += s.vy * dt;

    const len = Math.max(1, Math.hypot(h, v));
    const spd = (s.delay > 0 ? 10.4 : s.progress ? 5.6 : 6.4) * teamPace(p.team, red, blue);
    s.x = clamp(s.x + (h / len) * spd * dt, 9.5);
    s.z = clamp(s.z - (v / len) * spd * dt, 6.2);
    if (h || v) s.angle = Math.atan2(h, -v);

    if (tileIntact(s.x, s.z) && s.y <= 0.68 && s.y > -0.3) {
      s.y = 0.68;
      s.vy = 0;
    }
    if (s.y < -2.6) {
      s.hp--;
      fx({ x: s.x, y: -1.5, z: s.z }, 0xff4400);
      if (s.hp > 0) {
        s.x = 0;
        s.z = rowOffset(p.sim.slot, p.team === 1 ? red : blue) * 1.8;
        s.y = 1.6;
        s.vy = 0;
        s.progress = 0;
      }
    }

    if (act && s.y > 0) {
      if (s.progress === 0) {
        const idx = b.ore.findIndex(
          (o) => o.index === 0 && Math.hypot(o.x - s.x, o.z - s.z) < 1.55,
        );
        if (idx >= 0) {
          b.ore.splice(idx, 1);
          s.progress = 1;
          fx({ x: s.x, y: 1.2, z: s.z }, 0xffdc42);
        }
      } else {
        s.progress = 0;
        b.ore.push({
          x: clamp(s.x + Math.sin(s.angle) * 1.5, 9.2),
          z: clamp(s.z + Math.cos(s.angle) * 1.5, 5.8),
          index: 95,
        });
      }
    }
    p.face = s.angle;
  }

  for (let i = b.ore.length - 1; i >= 0; i--) {
    const bomb = b.ore[i];
    if (bomb.index > 0) {
      bomb.index--;
      if (bomb.index === 0) {
        fx({ x: bomb.x, y: 0.8, z: bomb.z }, 0xff4400);
        for (const q of players) {
          const dx = q.sim.x - bomb.x,
            dz = q.sim.z - bomb.z,
            d = Math.hypot(dx, dz);
          if (d < 2.5 && q.sim.y < 1.8) {
            const nx = d > 0.01 ? dx / d : 1,
              nz = d > 0.01 ? dz / d : 0;
            q.sim.x = clamp(q.sim.x + nx * 1.9, 9.4);
            q.sim.z = clamp(q.sim.z + nz * 1.9, 6.1);
            q.sim.vy = Math.max(q.sim.vy, 5.2);
            q.stun = 0.42;
          }
        }
        for (let k = 0; k < 32; k++) {
          if (!b.tiles[k]) continue;
          const isRight = k >= 16;
          const local = k % 16;
          const tx = (isRight ? 1 : -1) * (2.3 + (local % 4) * 2.1);
          const tz = (Math.floor(local / 4) - 1.5) * 3.1;
          if (Math.hypot(tx - bomb.x, tz - bomb.z) < 2.65) {
            b.tiles[k] = 0;
            if (isRight) b.tiles[32]++;
            else b.tiles[33]++;
          }
        }
        b.ore.splice(i, 1);
      }
    }
  }
  const freeCount = b.ore.filter((o) => o.index === 0).length;
  if (freeCount < 2) {
    b.ore.push({
      x: 0,
      z: (roll(seed + freeCount, Math.floor(t * 2)) - 0.5) * 8.5,
      index: 0,
    });
  }
  for (const p of players) p.metric = -b.tiles[31 + p.team];
  return players.filter((p) => p.sim.hp <= 0);
}
