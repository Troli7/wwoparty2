import { rowOffset, teamPace } from "./capacity";
import type { Driver, Shot } from "./simulation";
import { clamp } from "./events";
import { roll, board } from "./festival";

export const partyTeamRules = {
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
    "Zbieraj deski ze środka tartaku i układaj je na moście swojej drużyny (8 przęseł do wygranej)! Pchaj rywali (LPM) w strefie drewna!",
  ],
  boss_dragon: [
    "Legowisko Smoka (1 vs Reszta)",
    "Jeden Smok zionie ogniem (LPM) i ciska kule ognia (Spacja) z murów zamku, a Rycerze strzelają do niego z 3 balist (LPM przy baliście)!",
  ],
  team_relay: [
    "Sztafeta Pochodni",
    "Bieg z płonącą pochodnią po owalnym torze przez punkty kontrolne! Przekazuj pochodnię partnerom (LPM) i spowalniaj rywali wślizgiem Shift!",
  ],
} as const;

export type PartyTeamGame = keyof typeof partyTeamRules;
export const isPartyTeam = (g: string): g is PartyTeamGame =>
  Object.hasOwn(partyTeamRules, g);

export const partyTeamTimes: Record<PartyTeamGame, number> = {
  team_basket: 58,
  team_heist: 58,
  team_bridge: 58,
  boss_dragon: 55,
  team_relay: 58,
};

export const partyTeamControls: Record<PartyTeamGame, [string, string][]> = {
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
    ["LPM", "Pchnięcie rywala"],
    ["Shift", "Zryw"],
  ],
  boss_dragon: [
    ["WASD", "Lot / Bieg"],
    ["LPM", "Ogień Smoka / Strzał z balisty"],
    ["Spacja", "Kula ognia / Skok"],
    ["Shift", "Unik"],
  ],
  team_relay: [
    ["WASD", "Bieg po torze"],
    ["LPM", "Podaj pochodnię / Pchnięcie"],
    ["Shift", "Zryw"],
  ],
};

export const partyTeamTips: Record<PartyTeamGame, string> = {
  team_basket: "Czerwoni rzucają do prawego kosza, Niebiescy do lewego. Przebiegnij z piłką 2 m. Zasięg 7,5 m. Obrońca w promieniu 1,5 m blokuje rzut z dystansu. Po koszu piłkę dostają rywale.",
  team_heist: "Gdy niesiesz sztabkę, biegniesz wolniej — osłaniaj kolegę z drużyny albo zakradnij się do wozu rywali!",
  team_bridge: "Wejście z deską na plac budowy twojej drużyny automatycznie dokłada kolejne przęsło mostu!",
  boss_dragon: "Po dwóch strzałach użyj innej balisty. Każda machina potrzebuje 0,7 s na naciągnięcie cięciwy. Smok ma 0,85 s ostrzeżenia przed zionięciem!",
  team_relay: "Podążaj za złotym punktem kontrolnym wokół stadionu! Naciśnij LPM, aby podać pochodnię koledze z przodu.",
};

const dragonHealth=(n:number)=>n===1?10:6+n*13;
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
  if (g === "team_basket") {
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
    // tiles: [redSegments(0..8), blueSegments(0..8)]
    b.tiles = [0, 0];
    for (let i = 0; i < 6; i++) {
      b.ore.push({
        x: (i - 2.5) * 2.6,
        z: (roll(seed + i, 3) - 0.5) * 2.4,
        index: i,
      });
    }
  } else if (g === "boss_dragon") {
    // tiles: [knightsHits, dragonHits, dragonHp, dragonMaxHp, breathWarnTicks, breathX*100]
    b.tiles = [0, 0, 24, 24, 0, 0];
  } else if (g === "team_relay") {
    // tiles: [redLaps, blueLaps, redHolderId, blueHolderId]
    b.tiles = [0, 0, -1, -1];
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

  if (g === "team_basket" || g === "team_heist") {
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
  } else if (g === "team_relay") {
    const start = relayCheckpoint(0);
    s.x = start.x + row * 0.9;
    s.z = start.z + (team === 1 ? -0.8 : 0.8);
    s.angle = Math.PI / 2;
  }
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
        s.delay = 0.13;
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
        s.delay = 0.13;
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
      if ((hit || s.delay > 0) && s.clock <= 0 && p.stun <= 0) {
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
    if (b.ore.length < 4 && Math.floor(t * 60) % 45 === 0) {
      b.ore.push({
        x: (roll(seed + Math.floor(t * 7), b.ore.length) - 0.5) * 14,
        z: (roll(seed + b.ore.length, Math.floor(t * 5)) - 0.5) * 2.6,
        index: b.ore.length,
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

      const myBuildZ = p.team === 1 ? -5.8 : 5.8;

      if (p.bot) {
        if (s.progress > 0) {
          h = -s.x * 0.4;
          v = -(myBuildZ - s.z);
        } else if (b.ore.length) {
          const plank = [...b.ore].sort(
            (a, c) =>
              Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(c.x - s.x, c.z - s.z),
          )[0];
          h = plank.x - s.x;
          v = -(plank.z - s.z);
        }
        shove = Math.random() < 0.03;
      }

      if (dash && p.cool <= 0 && p.stun <= 0) {
        p.cool = 1.5;
        s.delay = 0.13;
      }
      const len = Math.max(1, Math.hypot(h, v));
      const spd = (p.stun > 0 ? 1.4 : s.delay > 0 ? 9.4 : s.progress > 0 ? 4.3 : 6.0) * teamPace(p.team, red, blue);
      s.x = clamp(s.x + (h / len) * spd * dt, 9.2);
      s.z = clamp(s.z - (v / len) * spd * dt, 6.2);
      if (h || v) s.angle = Math.atan2(h, -v);

      if (s.progress === 0) {
        const idx = b.ore.findIndex((o) => Math.hypot(o.x - s.x, o.z - s.z) < 1.25);
        if (idx >= 0) {
          b.ore.splice(idx, 1);
          s.progress = 1;
          fx({ x: s.x, y: 1.1, z: s.z }, 0xffc900);
        }
      } else if (Math.abs(s.z - myBuildZ) < 1.35) {
        s.progress = 0;
        b.tiles[p.team - 1] = Math.min(goalSegs, (b.tiles[p.team - 1] ?? 0) + 1);
        fx({ x: s.x, y: 1.2, z: myBuildZ }, 0x33ffee);
      }

      if (shove && s.clock <= 0 && p.stun <= 0 && t > 1.2) {
        s.clock = 0.85;
        for (const q of players) {
          if (q.team === p.team) continue;
          const dx = q.sim.x - s.x,
            dz = q.sim.z - s.z,
            d = Math.hypot(dx, dz);
          if (d < 1.85 && d > 0.01) {
            q.stun = 0.55;
            q.sim.x = clamp(q.sim.x + (dx / d) * 1.6, 9.0);
            q.sim.z = clamp(q.sim.z + (dz / d) * 1.6, 6.0);
            if (q.sim.progress > 0) {
              q.sim.progress = 0;
              b.ore.push({ x: q.sim.x, z: q.sim.z, index: b.ore.length });
            }
            fx({ x: q.sim.x, y: 1.0, z: q.sim.z }, 0xffc900);
          }
        }
      }
      p.face = s.angle;
      p.metric = -(b.tiles[p.team - 1] ?? 0) * 100;
    }

    if ((b.tiles[0] ?? 0) >= goalSegs || (b.tiles[1] ?? 0) >= goalSegs) {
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
    // Fire breath countdown & hit
    if (b.tiles[4] > 0) {
      b.tiles[4]--;
      if (b.tiles[4] === 12) {
        // Flame cone erupts!
        const bx = (b.tiles[5] ?? 0) / 100;
        fx({ x: bx, y: 1.0, z: 0 }, 0xff4400);
        for (const k of knights) {
          if (k.sim.guard <= 0 && k.sim.y<1.6 && Math.abs(k.sim.x - bx) < 2.6 && k.sim.z < 4.5) {
            k.sim.hp--;
            k.sim.guard = 1.4;
            b.tiles[1]++;
            fx({ x: k.sim.x, y: 1.1, z: k.sim.z }, 0xff4400);
          }
        }
      }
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
        // DRAGON along upper ridge z = -5.6
        if (p.bot && knights.length) {
          const target = knights[Math.floor(t / 3) % knights.length];
          h = clamp((target.sim.x - s.x) * 0.75, 1);
          act = Math.abs(target.sim.x - s.x) < 2.2 && b.tiles[4] === 0 && s.delay <= 0;
          space = s.clock <= 0;
        }
        s.x = clamp(s.x + h * 6.8 * dt, 8.6);
        s.z = -5.6;
        s.y = 2.6 + Math.sin(t * 3) * 0.3;
        s.angle = 0;
        if (t > 1.2 && act && b.tiles[4] === 0 && s.delay <= 0) {
          s.delay = 2.6;
          b.tiles[4] = 62; // 0.85s orange telegraph + 0.2s eruption!
          b.tiles[5] = Math.round(s.x * 100);
        }
        if (t > 1.2 && space && s.clock <= 0) {
          s.clock = Math.max(.85,2.1-.14*knights.length);
          shots.push({
            owner: p.id,
            x: s.x,
            z: -4.2,
            dx: h * 3,
            dz: 11.5,
            ttl: 1.4,
          });
        }
        b.tiles[2] = Math.max(0, s.hp);
      } else {
        // KNIGHT
        if (p.bot) {
          const bx = (b.tiles[5] ?? 0) / 100;
          if (b.tiles[4] > 0 && Math.abs(s.x - bx) < 3.0) {
            h = s.x >= bx ? 1 : -1;
            v = -0.5;
          } else {
            const bal = ballistas[(p.id+Math.floor(s.progress/2)) % ballistas.length];
            h = bal[0] - s.x;
            v = -(bal[1] - s.z);
            act = Math.hypot(h, v) < 1.7 && s.delay <= 0;
          }
        }
        if (dash && p.cool <= 0) {
          p.cool = 1.4;
          s.charge = 0.14;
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

    for (let i = shots.length - 1; i >= 0; i--) {
      const sh = shots[i];
      const owner = players.find((q) => q.id === sh.owner);
      sh.ttl -= dt;
      sh.x += sh.dx * dt;
      sh.z += sh.dz * dt;
      if (sh.ttl <= 0) {
        shots.splice(i, 1);
        continue;
      }
      if (owner?.team === 2) {
        // Dragon fireball hitting knights
        const hitK = knights.find(
          (k) => k.sim.hp > 0 && k.sim.guard <= 0 && k.sim.y<1.6 && Math.hypot(k.sim.x - sh.x, k.sim.z - sh.z) < 1.05,
        );
        if (hitK) {
          hitK.sim.hp--;
          hitK.sim.guard = 1.35;
          b.tiles[1]++;
          fx({ x: hitK.sim.x, y: 1.0, z: hitK.sim.z }, 0xff4400);
          shots.splice(i, 1);
        }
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

  // team_relay (Sztafeta Pochodni)
  for (const teamId of [1, 2]) {
    const idx = teamId === 1 ? 2 : 3;
    if (b.tiles[idx] === -1 || !players.some((p) => p.id === b.tiles[idx])) {
      const first = players.find((p) => p.team === teamId);
      if (first) b.tiles[idx] = first.id;
    }
  }

  for (const p of players) {
    const s = p.sim;
    s.delay -= dt;
    s.clock -= dt;
    p.stun -= dt;
    p.cool -= dt;
    let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
    let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
    let act = p.taps.has("KeyF");
    let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");

    const torchIdx = p.team === 1 ? 2 : 3;
    const hasTorch = b.tiles[torchIdx] === p.id;
    const cp = relayCheckpoint(b.tiles[p.team - 1] ?? 0);

    if (p.bot) {
      const target = hasTorch ? cp : relayCheckpoint((b.tiles[p.team - 1] ?? 0) + 1);
      h = target.x - s.x;
      v = -(target.z - s.z);
      dash = hasTorch && p.cool <= 0 && Math.random() < 0.15;
      act = !hasTorch && s.clock <= 0 && Math.random() < 0.035;
    }

    if (dash && p.cool <= 0 && p.stun <= 0) {
      p.cool = 1.4;
      s.delay = 0.14;
    }
    const len = Math.max(1, Math.hypot(h, v));
    const spd = (p.stun > 0 ? 1.8 : s.delay > 0 ? 9.6 : hasTorch ? 6.0 : 5.5) * (hasTorch ? 1 : teamPace(p.team, red, blue));
    s.x = clamp(s.x + (h / len) * spd * dt, 10.2);
    s.z = clamp(s.z - (v / len) * spd * dt, 6.8);
    if (h || v) s.angle = Math.atan2(h, -v);

    // Score checkpoint when torch carrier reaches it
    if (hasTorch && Math.hypot(s.x - cp.x, s.z - cp.z) < 1.7) {
      b.tiles[p.team - 1]++;
      fx({ x: cp.x, y: 1.2, z: cp.z }, p.team === 1 ? 0xff4b3e : 0x35a7ff);
    }

    // Pass torch to teammate OR slow down enemy with F
    if (act && s.clock <= 0 && p.stun <= 0) {
      s.clock = 0.7;
      if (hasTorch) {
        const mate = players
          .filter((q) => q !== p && q.team === p.team)
          .sort(
            (a, c) =>
              Math.hypot(a.sim.x - cp.x, a.sim.z - cp.z) -
              Math.hypot(c.sim.x - cp.x, c.sim.z - cp.z),
          )[0];
        if (mate && Math.hypot(mate.sim.x - s.x, mate.sim.z - s.z) < 6.5) {
          b.tiles[torchIdx] = mate.id;
          fx({ x: mate.sim.x, y: 1.5, z: mate.sim.z }, 0xffdc42);
        }
      } else {
        for (const q of players) {
          if (q.team === p.team) continue;
          if (Math.hypot(q.sim.x - s.x, q.sim.z - s.z) < 1.85) {
            q.stun = 0.5;
            fx({ x: q.sim.x, y: 1.0, z: q.sim.z }, 0xffc900);
          }
        }
      }
    }
    p.face = s.angle;
    p.metric = -(b.tiles[p.team - 1] ?? 0) * 100;
  }

  if ((b.tiles[0] ?? 0) >= 24 || (b.tiles[1] ?? 0) >= 24) {
    if (b.tiles[0] === b.tiles[1]) {
      for (const p of players) { p.metric = -2400; p.sim.hp = 0; }
      return players;
    }
    const loser = (b.tiles[0] ?? 0) >= 24 ? 2 : 1;
    for (const p of players) if (p.team === loser) p.sim.hp = 0;
    return players.filter((p) => p.sim.hp <= 0);
  }
  return [];
}
