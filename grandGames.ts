import { reposition } from "./combat";
import { shoot, streetBounds } from "./combat";
import type { Driver, Shot } from "./simulation";
import { clamp } from "./events";
import { roll, board } from "./festival";

export const grandRules = {
  cannon: [
    "Krąg Armat",
    "Osiem armat wokół fortu celuje czerwonymi laserami i strzela salwami! Unikaj kul (Shift), skacz (Spacja) i spychaj rywali (LPM) pod lufy. 3 życia.",
  ],
  bumper: [
    "Zderzaki na Krawędzi",
    "Pojedynek opancerzonych samochodzików na podniebnej platformie! Taranuj rywali (Spacja — turbo taran) i wyrzuć ich za świecącą krawędź!",
  ],
  hotfloor: [
    "Ścieżka Lawy",
    "Wyścig zza pleców po rozgrzanym moście! Bezpieczne płyty błyszczą na turkusowo, reszta zapada się w lawę. Skacz (Spacja) i pchaj rywali (LPM)!",
  ],
  laser: [
    "Skarbiec Laserów",
    "Przez mroczny skarbiec suną ściany laserów! Przeskakuj niskie (Spacja), ślizgaj się pod wysokimi (Shift) i uciekaj w luki. 3 życia.",
  ],
  goldrush: [
    "Gorączka Złota",
    "Z nieba spadają złote skrzynie (+3 pkt) i przeklęte czerwone bomby! Uderzaj rywali (LPM), by wytrącić im złoto i zgarnąć skarb!",
  ],
  pinball: [
    "Młyn Kul",
    "Steampunkowa arena ze sprężystymi zderzakami i pędzącymi stalowymi kulami! Skacz nad kulami (Spacja) i spychaj rywali (LPM). 3 życia.",
  ],
  iceberg: [
    "Bieg po Krze",
    "Zjazd zza pleców przez lodowy wąwóz pod prąd toczących się gigantycznych kul śnieżnych! Omijaj kule, skacz (Spacja) i pchaj rywali (LPM).",
  ],
  duel: [
    "Rewolwerowcy Zmierzchu",
    "Westernowa strzelanina zza ramienia o zachodzie słońca! Strefuj WSAD, celuj myszą (kliknij ekran) lub Q/E, strzelaj LPM (6 naboi). 4 życia!",
  ],
  magnet: [
    "Wir Magnetyczny",
    "Potężny rdzeń Tesli na zmianę wciąga wszystkich do zabójczego środka (fiolet) i odrzuca ku przepaści (turkus)! Walcz z siłą i pchaj rywali (LPM)!",
  ],
  king: [
    "Wieża Króla",
    "Wspinaj się po spiralnej rampie zamku, przeskakując toczące się beczki (Spacja)! Zepchnij rywali (LPM) i utrzymaj złoty tron na szczycie!",
  ],
} as const;

export type GrandGame = keyof typeof grandRules;
export const isGrand = (g: string): g is GrandGame => Object.hasOwn(grandRules, g);

export const grandTimes: Record<GrandGame, number> = {
  cannon: 52,
  bumper: 55,
  hotfloor: 55,
  laser: 52,
  goldrush: 52,
  pinball: 52,
  iceberg: 55,
  duel: 55,
  magnet: 50,
  king: 55,
};

export const grandControls: Record<GrandGame, [string, string][]> = {
  cannon: [
    ["WASD", "Bieg"],
    ["Spacja", "Skok"],
    ["Shift", "Unik"],
    ["LPM", "Pchnięcie"],
  ],
  bumper: [
    ["WASD", "Jazda"],
    ["Spacja / Shift", "Turbo taran"],
  ],
  hotfloor: [
    ["WASD", "Bieg"],
    ["Spacja", "Skok"],
    ["LPM", "Pchnięcie"],
    ["Shift", "Zryw"],
  ],
  laser: [
    ["WASD", "Ruch"],
    ["Spacja", "Skok nad niskim"],
    ["Shift", "Ślizg pod wysokim"],
    ["LPM", "Pchnięcie"],
  ],
  goldrush: [
    ["WASD", "Bieg"],
    ["LPM", "Cios / Kradzież"],
    ["Shift", "Zryw"],
  ],
  pinball: [
    ["WASD", "Bieg"],
    ["Spacja", "Skok"],
    ["Shift", "Unik"],
    ["LPM", "Pchnięcie"],
  ],
  iceberg: [
    ["WASD", "Bieg"],
    ["Spacja", "Skok"],
    ["LPM", "Pchnięcie"],
    ["Shift", "Zryw"],
  ],
  duel: [
    ["WASD", "Strefowanie"],
    ["Mysz / Q E", "Celowanie"],
    ["LPM", "Rewolwer"],
    ["Spacja / Shift", "Skok / Przewrót"],
  ],
  magnet: [
    ["WASD", "Bieg"],
    ["Shift", "Zryw przeciw sile"],
    ["LPM", "Pchnięcie"],
  ],
  king: [
    ["WASD", "Wspinaczka"],
    ["Spacja", "Skok nad beczką"],
    ["LPM", "Zepchnięcie"],
    ["Shift", "Zryw"],
  ],
};

export const grandTips: Record<GrandGame, string> = {
  cannon: "Czerwone wiązki przez sekundę wskazują tor kuli. Zejdź z linii ognia lub wepchnij w nią rywala!",
  bumper: "Zderzenia z dużą prędkością mocno odbijają! Zbieraj rozpęd i wybijaj rywali poza krawędź.",
  hotfloor: "Zapamiętaj, które pasy świecą na turkusowo! Upadek w lawę cofa o 2 rzędy i zabiera życie.",
  laser: "Zwracaj uwagę na wysokość wiązki: czerwone przeskocz Spacją, fioletowe omiń ślizgiem Shift!",
  goldrush: "Czerwone skrzynie wybuchają przy otwarciu lub uderzeniu! Poluj na złote skrzynie i uderzaj bogatych rywali.",
  pinball: "Z czasem pojawia się coraz więcej kul. Trzymaj się z dala od sprężystych słupków, gdy kula pędzi obok!",
  iceberg: "Białe tory na śniegu wskazują nadciągające kule śnieżne. Użyj turkusowych pasów przyspieszenia!",
  duel: "Po 6 strzałach przemieść się o 2,6 m i przeładuj. Przeskakuj pociski. Chowaj się za beczkami i wozem!",
  magnet: "Dwie szanse. Fioletowy rdzeń wciąga do środka, turkusowy wypycha na krawędź! Zachowaj Shift na zmianę biegunów.",
  king: "Biegnij w górę po spirali (A/D lub W/S wzdłuż muru). Każdy skok nad beczką przybliża cię do tronu!",
};

export const duelCover = [
  [-10,3],[10,-3],[-2.8,-7.3],[2.8,7.3],
  [-5.4, -3.8],
  [5.4, -3.8],
  [-5.4, 3.8],
  [5.4, 3.8],
  [0, 0],
];

export const pinballBumpers = [
  [-4.2, -3.2],
  [4.2, -3.2],
  [-4.2, 3.2],
  [4.2, 3.2],
];

export function hotRowSafe(seed: number, row: number) {
  if (row <= 1 || row >= 30) return 0b1111; // all 4 lanes safe at start & finish
  const r = roll(seed + 41, row);
  // 2 safe lanes out of 4
  const a = Math.floor(r * 4);
  const b = (a + 1 + Math.floor(roll(seed + 83, row) * 2)) % 4;
  return (1 << a) | (1 << b);
}

export function cannonTiming(t: number) {
  const cycle = t > 22 ? 1.38 : 1.75;
  const wave = Math.floor(t / cycle);
  const wp = (t % cycle) / cycle;
  const count = t > 24 ? 5 : t > 10 ? 4 : 3;
  return { cycle, wave, wp, count };
}

export function hotFloorState(t: number) {
  const cycle = 2.05;
  const phase = (t % cycle) / cycle;
  return { phase, warn: t > 1.5 && phase > 0.52 && phase <= 0.72, drop: t > 1.5 && phase > 0.72 };
}

export function laserWallAt(seed: number, wave: number) {
  // type: 0 = low (jump), 1 = high (slide/shift), 2 = left-gap, 3 = right-gap
  const type = Math.floor(roll(seed + 19, wave) * 4);
  return { type, speed: Math.min(18.5, 10.5 + wave * 0.48) };
}

export function laserState(seed: number, t: number) {
  const interval = t > 20 ? 1.42 : 1.68;
  const wave = Math.floor(t / interval);
  const wt = t % interval;
  const wInfo = laserWallAt(seed, wave);
  return { wInfo, wallZ: -14 + wt * wInfo.speed };
}

export function magnetPolarity(t: number) {
  return Math.floor(t / 3.2) % 2;
}

export const kingBarrelCount = 6;
export function kingBarrel(seed: number, k: number, t: number) {
  const summitAngle = Math.PI * 3.8;
  return summitAngle - ((t * 1.95 + k * 2.05 + seed) % (summitAngle + 1));
}

export function snowballAt(seed: number, idx: number, t: number) {
  const lane = Math.floor(roll(seed + 13, idx) * 5) - 2; // -2..+2 => x = lane * 2.1
  const speed = 15.5 + (idx % 3) * 3.4;
  const startZ = -170 - (idx % 7) * 16;
  const z = startZ + ((t * speed + idx * 14) % 190);
  return { x: lane * 2.05, z, r: 1.05 };
}

export function initGrandBoard(seed: number, g: GrandGame) {
  const b = board();
  if (g === "cannon") {
    // tiles: active cannon indices (up to 4) + telegraph phase
    b.tiles = [0, 0, 0, 0];
  } else if (g === "goldrush") {
    // ore: chests { x, z, index: 1=gold, 2=bomb, 3=droppedCoin }
    for (let i = 0; i < 6; i++) {
      b.ore.push({
        x: (roll(seed + i, 1) - 0.5) * 15,
        z: (roll(seed + i, 2) - 0.5) * 11,
        index: i % 3 === 0 ? 2 : 1,
      });
    }
  } else if (g === "pinball") {
    // ore: balls { x, z, index: packed vx,vz } — store balls in shots instead!
    b.tiles = [0];
  } else if (g === "king") {
    // tiles[0] = king player id (-1 = none)
    b.tiles = [-1];
  }
  return b;
}

export function spawnGrand(g: GrandGame, s: Driver["sim"], i: number, n: number) {
  const a = (i * Math.PI * 2) / Math.max(1, n);
  s.x = 5.0 * Math.sin(a);
  s.z = 5.0 * Math.cos(a);
  s.y = 0.68;
  s.angle = a + Math.PI;
  s.hp = 3;
  s.vx = 0;
  s.vy = 0;
  s.points = 0;
  s.progress = 0;
  s.charge = 0;
  s.guard = 1.25; // fair startup grace
  s.delay = 0;
  s.clock = 0;
  s.fall = false;
  s.origin = 0;
  s.levels = [];

  if (g === "cannon") {
    s.x = 4.6 * Math.sin(a);
    s.z = 4.6 * Math.cos(a);
    s.hp = 3;
  } else if (g === "bumper") {
    s.x = 4.4 * Math.sin(a);
    s.z = 4.4 * Math.cos(a);
    s.hp = 1;
    s.y = 0.5;
  } else if (g === "hotfloor") {
    s.x = (i - (n - 1) / 2) * Math.min(1.5, 7.6 / (n - 1));
    s.z = 2;
    s.angle = Math.PI;
    s.hp = 3;
  } else if (g === "laser") {
    const cols = Math.ceil(n / 2);
    s.x = (i % cols - (cols - 1) / 2) * 2.1;
    s.z = i < cols ? 3.2 : 4.8;
    s.angle = Math.PI;
    s.hp = 3;
  } else if (g === "goldrush") {
    s.x = 6.2 * Math.sin(a);
    s.z = 4.6 * Math.cos(a);
    s.hp = 10;
  } else if (g === "pinball") {
    // Explicit safe spawns clear of pinballBumpers (±4.2, ±3.2)
    const spots = [
      [0, 5.4],
      [0, -5.4],
      [-6.8, 0],
      [6.8, 0],
      [-2.2, 5.4],
      [2.2, -5.4],
      [-6.8, 2.2],
      [6.8, -2.2],
      [-6.8, -2.2], [6.8, 2.2],
    ];
    const [px, pz] = spots[i % spots.length];
    s.x = px;
    s.z = pz;
    s.angle = Math.atan2(-px, -pz);
    s.hp = 3;
  } else if (g === "iceberg") {
    s.x = (i - (n - 1) / 2) * Math.min(1.6, 8.6 / (n - 1));
    s.z = 2;
    s.angle = Math.PI;
    s.hp = 3;
  } else if (g === "duel") {
    // Explicit 100%-clear spawns far from duelCover ([±5.4, ±3.8], [0, 0]) and walls (±10.4, ±8.2)
    const spots = [
      [-8.6, 0],
      [8.6, 0],
      [0, 6.4],
      [0, -6.4],
      [-8.6, -6.2],
      [8.6, 6.2],
      [-8.6, 6.2],
      [8.6, -6.2],
      [-4.3, 6.6], [4.3, -6.6],
    ];
    const [dx, dz] = spots[i % spots.length];
    s.x = dx;
    s.z = dz;
    s.angle = Math.atan2(-dx, -dz);
    s.hp = 4;

  } else if (g === "magnet") {
    s.x = 5.4 * Math.sin(a);
    s.z = 5.4 * Math.cos(a);
    s.hp = 2;
  } else if (g === "king") {
    // Spiral climb: s.charge = spiral angle (0 = bottom, 4*PI = summit!)
    const startAngle = 0;
    s.charge = startAngle;
    s.origin = (i - (n - 1) / 2) * Math.min(0.52, 2.25 / Math.max(1, n - 1));
    s.x = 0;
    s.z = 6.5 + s.origin;
    s.y = 0.68 + startAngle * 0.65;
    s.angle = startAngle + Math.PI / 2;
    s.hp = 10;
  }
}

const dt = 1 / 60;

export function simulateGrand<P extends Driver>(
  game: GrandGame,
  players: P[],
  shots: Shot[],
  t: number,
  seed: number,
  b: ReturnType<typeof board>,
  fx: (p: { x: number; y: number; z: number }, c: number) => void,
) {
  const held = (p: P, k: string, a: string) =>
    Number(p.keys.has(k) || p.keys.has(a));

  if (game === "cannon") {
    const { cycle, wave, wp, count } = cannonTiming(t);
    const activeCannons: number[] = [];
    for (let k = 0; k < count; k++) {
      activeCannons.push((Math.floor(roll(seed + k * 7, wave) * 8) + k * 2) % 8);
    }
    b.tiles = activeCannons;

    // Fire cannonballs at wp === 0.58
    if (wp >= 0.58 && wp - dt / cycle < 0.58 && t > 1.0) {
      for (const idx of activeCannons) {
        const ang = (idx * Math.PI * 2) / 8 + Math.sin(wave * 1.7 + seed) * 0.22;
        const cx = Math.sin(ang) * 9.8;
        const cz = Math.cos(ang) * 9.8;
        shots.push({
          owner: idx,
          x: cx,
          z: cz,
          dx: -Math.sin(ang) * 21.5,
          dz: -Math.cos(ang) * 21.5,
          ttl: 1.3,
        });
        fx({ x: cx, y: 1.1, z: cz }, 0xff6622);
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
      let jump = p.taps.has("Space");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");
      let shove = p.taps.has("KeyF");

      if (p.bot) {
        const threat = shots.find((sh) => Math.hypot(sh.x - s.x, sh.z - s.z) < 3.6);
        if (threat) {
          h = -(threat.dz);
          v = -(threat.dx);
          if (Math.hypot(threat.x - s.x, threat.z - s.z) < 1.8) jump = true;
        } else {
          h = Math.cos(t * 0.9 + p.id * 2) * 4.5 - s.x;
          v = -(Math.sin(t * 0.9 + p.id * 2) * 4.5 - s.z);
        }
      }
      if (dash && p.cool <= 0) {
        p.cool = 1.3;
        s.delay = 0.13;
      }
      if (jump && s.y <= 0.72) s.vy = 9.0;
      s.vy -= 23 * dt;
      s.y = Math.max(0.68, s.y + s.vy * dt);
      if (s.y <= 0.68) s.vy = 0;

      const len = Math.max(1, Math.hypot(h, v));
      const spd = s.delay > 0 ? 10.6 : 6.2;
      s.x += (h / len) * spd * dt;
      s.z -= (v / len) * spd * dt;
      const r = Math.hypot(s.x, s.z);
      if (r > 7.8) {
        s.x = (s.x / r) * 7.8;
        s.z = (s.z / r) * 7.8;
      }
      if (h || v) s.angle = Math.atan2(h, -v);

      if (shove && s.clock <= 0 && t > 1.0) {
        s.clock = 0.85;
        for (const q of players) {
          if (q === p) continue;
          const dx = q.sim.x - s.x,
            dz = q.sim.z - s.z,
            d = Math.hypot(dx, dz);
          if (d < 1.8 && d > 0.01) {
            q.sim.x = clamp(q.sim.x + (dx / d) * 1.7, 7.6);
            q.sim.z = clamp(q.sim.z + (dz / d) * 1.7, 7.6);
            fx({ x: q.sim.x, y: 1.0, z: q.sim.z }, 0xffc900);
          }
        }
      }
      p.face = s.angle;
      p.metric = -s.hp * 100 - t;
    }

    for (let i = shots.length - 1; i >= 0; i--) {
      const sh = shots[i];
      sh.ttl -= dt;
      sh.x += sh.dx * dt;
      sh.z += sh.dz * dt;
      if (sh.ttl <= 0 || Math.hypot(sh.x, sh.z) > 11.5) {
        shots.splice(i, 1);
        continue;
      }
      for (const p of players) {
        if (p.sim.guard <= 0 && p.sim.y < 1.35 && Math.hypot(p.sim.x - sh.x, p.sim.z - sh.z) < 0.9) {
          p.sim.hp--;
          p.sim.guard = 1.25;
          fx({ x: p.sim.x, y: 1.0, z: p.sim.z }, 0xff4400);
          shots.splice(i, 1);
          break;
        }
      }
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  if (game === "bumper") {
    const arenaR = Math.min(8.6 * b.space, Math.max(4.4, 8.6 - t * 0.068) + 8.6 * Math.max(0, b.space - 1));
    for (const p of players) {
      const s = p.sim;
      s.delay -= dt;
      p.cool -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let ram = p.taps.has("Space") || p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");

      if (p.bot) {
        const distC = Math.hypot(s.x, s.z);
        const q = players
          .filter((o) => o !== p)
          .sort(
            (a, c) =>
              Math.hypot(a.sim.x - s.x, a.sim.z - s.z) -
              Math.hypot(c.sim.x - s.x, c.sim.z - s.z),
          )[0];
        if (distC > arenaR * 0.68) {
          h = -s.x;
          v = s.z;
        } else if (q) {
          h = q.sim.x - s.x;
          v = -(q.sim.z - s.z);
          ram = Math.hypot(h, v) < 4.0 && p.cool <= 0;
        }
      }

      const len = Math.hypot(h, v);
      if (len > 0.01) {
        h /= len;
        v /= len;
        s.angle = Math.atan2(h, -v);
      }
      if (ram && p.cool <= 0 && t > 0.8) {
        p.cool = 1.65;
        s.delay = 0.22;
        s.vx += Math.sin(s.angle) * 9.5;
        s.origin += Math.cos(s.angle) * 9.5;
        fx({ x: s.x, y: 0.6, z: s.z }, 0x33ffee);
      }
      s.vx += (h * 7.2 - s.vx) * 0.085;
      s.origin += (-v * 7.2 - s.origin) * 0.085;
      s.x += s.vx * dt;
      s.z += s.origin * dt;

      if (Math.hypot(s.x, s.z) > arenaR + 0.4) {
        s.hp = 0;
        fx({ x: s.x, y: 0.2, z: s.z }, 0xff4400);
      }
      p.face = s.angle;
      p.metric = -t;
    }

    // Elastic bumper-to-bumper collisions!
    if (t > 0.8) {
      for (let i = 0; i < players.length; i++) {
        for (let j = i + 1; j < players.length; j++) {
          const a = players[i].sim,
            c = players[j].sim;
          const dx = c.x - a.x,
            dz = c.z - a.z,
            d = Math.hypot(dx, dz);
          if (d < 1.52 && d > 0.01) {
            const nx = dx / d,
              nz = dz / d;
            const overlap = (1.52 - d) * 0.5;
            a.x -= nx * overlap;
            a.z -= nz * overlap;
            c.x += nx * overlap;
            c.z += nz * overlap;
            const aRam = a.delay > 0 ? 1.55 : 1.0;
            const cRam = c.delay > 0 ? 1.55 : 1.0;
            const rvx = a.vx - c.vx,
              rvz = a.origin - c.origin;
            const approach = Math.max(4.5, rvx * nx + rvz * nz);
            a.vx -= nx * approach * 0.9 * cRam;
            a.origin -= nz * approach * 0.9 * cRam;
            c.vx += nx * approach * 0.9 * aRam;
            c.origin += nz * approach * 0.9 * aRam;
            fx({ x: (a.x + c.x) * 0.5, y: 0.7, z: (a.z + c.z) * 0.5 }, 0xffc900);
          }
        }
      }
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  if (game === "hotfloor") {
    const { drop: dropUnsafe } = hotFloorState(t);

    for (const p of players) {
      const s = p.sim;
      if (p.finishTime) continue;
      s.delay -= dt;
      s.clock -= dt;
      p.cool -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let jump = p.taps.has("Space");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");
      let shove = p.taps.has("KeyF");

      const row = Math.max(0, Math.floor(-s.z / 3.2));
      if (p.bot) {
        const mask = hotRowSafe(seed, row + 1);
        let bestLane = 1;
        for (let l = 0; l < 4; l++) {
          if (mask & (1 << l)) {
            if (Math.abs((l - 1.5) * 2.1 - s.x) < Math.abs((bestLane - 1.5) * 2.1 - s.x))
              bestLane = l;
          }
        }
        const goalX = (bestLane - 1.5) * 2.1;
        h = clamp((goalX - s.x) * 2.2, 1);
        v = dropUnsafe && !(hotRowSafe(seed, row + 1) & (1 << Math.max(0, Math.min(3, Math.round(s.x / 2.1 + 1.5))))) ? 0.2 : 1;
      }

      if (dash && p.cool <= 0) {
        p.cool = 1.4;
        s.delay = 0.13;
      }
      if (jump && s.y <= 0.72) s.vy = 9.0;
      s.vy -= 24 * dt;
      s.y += s.vy * dt;

      const spd = s.delay > 0 ? 10.6 : 6.4;
      s.x = clamp(s.x + h * 6.0 * dt, 4.1);
      s.z = Math.min(4.2, s.z - v * spd * dt);
      if (h || v) s.angle = Math.atan2(h, -v);

      if (shove && s.clock <= 0 && t > 1.0) {
        s.clock = 0.85;
        for (const q of players) {
          if (q === p) continue;
          const dx = q.sim.x - s.x,
            dz = q.sim.z - s.z,
            d = Math.hypot(dx, dz);
          if (d < 1.8 && d > 0.01) {
            q.sim.x = clamp(q.sim.x + (dx / d) * 1.6, 4.0);
            fx({ x: q.sim.x, y: 1.0, z: q.sim.z }, 0xffc900);
          }
        }
      }

      const lane = Math.max(0, Math.min(3, Math.round(s.x / 2.1 + 1.5)));
      const isSafeTile = !dropUnsafe || !!(hotRowSafe(seed, row) & (1 << lane));
      if (isSafeTile && s.y <= 0.68 && s.y > -0.45) {
        s.y = 0.68;
        s.vy = 0;
      }
      if (s.y < -3.0) {
        s.hp--;
        fx({ x: s.x, y: -1.5, z: s.z }, 0xff4400);
        if (s.hp > 0) {
          s.x = 0;
          s.z = Math.min(2.0, s.z + 6.4);
          s.y = 1.5;
          s.vy = 0;
        }
      }
      if (-s.z >= 96) {
        p.finishTime = t;
        fx({ x: s.x, y: 1.5, z: s.z }, 0x33ffee);
      }
      p.face = s.angle;
      p.metric = p.finishTime || 100 + Math.max(0, 96 + s.z);
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  if (game === "laser") {
    const { wInfo, wallZ } = laserState(seed, t);

    for (const p of players) {
      const s = p.sim;
      s.guard -= dt;
      s.delay -= dt;
      s.charge -= dt;
      s.clock -= dt;
      p.cool -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let jump = p.taps.has("Space");
      let slide = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");
      let shove = p.taps.has("KeyF");

      if (p.bot) {
        const goalX = wInfo.type === 2 ? -4.2 : wInfo.type === 3 ? 4.2 : Math.sin(t + p.id) * 2.5;
        h = clamp((goalX - s.x) * 1.6, 1);
        v = clamp((5.0 - s.z) * -0.5, 1);
        if (Math.abs(wallZ - s.z) < 1.6) {
          if (wInfo.type === 0) jump = true;
          if (wInfo.type === 1) slide = true;
        }
      }

      if (slide && p.cool <= 0) {
        p.cool = 0.85;
        s.charge = 0.38;
      }
      if (jump && s.y <= 0.72) s.vy = 9.2;
      s.vy -= 23 * dt;
      s.y = Math.max(0.68, s.y + s.vy * dt);
      if (s.y <= 0.68) s.vy = 0;

      const len = Math.max(1, Math.hypot(h, v));
      const spd = s.charge > 0 ? 7.6 : 6.2;
      s.x = clamp(s.x + (h / len) * spd * dt, 6.2);
      s.z = clamp(s.z - (v / len) * spd * dt, 6.5);
      if (h || v) s.angle = Math.atan2(h, -v);

      if (shove && s.clock <= 0 && t > 1.0) {
        s.clock = 0.9;
        for (const q of players) {
          if (q === p) continue;
          const dx = q.sim.x - s.x,
            dz = q.sim.z - s.z,
            d = Math.hypot(dx, dz);
          if (d < 1.8 && d > 0.01) {
            q.sim.x = clamp(q.sim.x + (dx / d) * 1.7, 6.2);
            fx({ x: q.sim.x, y: 1.0, z: q.sim.z }, 0xffc900);
          }
        }
      }

      if (t > 1.5 && s.guard <= 0 && Math.abs(wallZ - s.z) < 0.52) {
        const hit =
          (wInfo.type === 0 && s.y < 1.32) ||
          (wInfo.type === 1 && s.charge <= 0) ||
          (wInfo.type === 2 && s.x > -2.0) ||
          (wInfo.type === 3 && s.x < 2.0);
        if (hit) {
          s.hp--;
          s.guard = 1.25;
          fx({ x: s.x, y: s.y, z: s.z }, 0xff4400);
        }
      }
      p.face = s.angle;
      p.metric = -s.hp * 100 - t;
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  if (game === "goldrush") {
    // Keep 7 chests/coins active on the cove
    if (b.ore.length < Math.max(5, players.length - 1)) {
      const idx = Math.floor(t * 10) + b.ore.length;
      b.ore.push({
        x: (roll(seed + idx, 3) - 0.5) * 16,
        z: (roll(seed + idx, 7) - 0.5) * 11,
        index: roll(seed + idx, 11) < 0.28 ? 2 : 1,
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

      if (p.bot) {
        const goodChest = b.ore
          .filter((o) => o.index !== 2)
          .sort(
            (a, c) =>
              Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(c.x - s.x, c.z - s.z),
          )[0];
        if (goodChest) {
          h = goodChest.x - s.x;
          v = -(goodChest.z - s.z);
        }
        hit = Math.random() < 0.04;
        dash = Math.random() < 0.02;
      }

      if (dash && p.cool <= 0 && p.stun <= 0) {
        p.cool = 1.3;
        s.delay = 0.13;
      }
      const len = Math.max(1, Math.hypot(h, v));
      const spd = p.stun > 0 ? 1.4 : s.delay > 0 ? 10.6 : 6.5;
      s.x = clamp(s.x + (h / len) * spd * dt, 9.4);
      s.z = clamp(s.z - (v / len) * spd * dt, 6.8);
      if (h || v) s.angle = Math.atan2(h, -v);

      // Collect chest or coin
      const cIdx = b.ore.findIndex((o) => Math.hypot(o.x - s.x, o.z - s.z) < 1.15);
      if (cIdx >= 0) {
        const item = b.ore.splice(cIdx, 1)[0];
        if (item.index === 2) {
          // Cursed bomb chest!
          s.points = Math.max(0, s.points - 2);
          p.stun = 0.6;
          fx({ x: item.x, y: 0.9, z: item.z }, 0xff4400);
        } else {
          s.points += item.index === 1 ? 3 : 1;
          fx({ x: item.x, y: 0.9, z: item.z }, 0xffdc42);
        }
      }

      // Punch rivals to scatter their gold
      if (hit && s.clock <= 0 && p.stun <= 0 && t > 1.0) {
        s.clock = 0.7;
        for (const q of players) {
          if (q === p || q.sim.guard > 0) continue;
          if (Math.hypot(q.sim.x - s.x, q.sim.z - s.z) < 1.85) {
            q.stun = 0.45;
            q.sim.guard = 1.2;
            const drop = Math.min(2, q.sim.points);
            q.sim.points -= drop;
            for (let k = 0; k < drop; k++) {
              b.ore.push({
                x: clamp(q.sim.x + (k ? 1.6 : -1.6), 9.0),
                z: clamp(q.sim.z + (k ? 1.2 : -1.2), 6.4),
                index: 3,
              });
            }
            fx({ x: q.sim.x, y: 1.1, z: q.sim.z }, 0xffc900);
          }
        }
      }
      p.face = s.angle;
      p.metric = -s.points;
    }
    return [];
  }

  if (game === "pinball") {
    const wantedBalls = Math.min(9, 3 + Math.floor(t / 5.5));
    while (shots.length < wantedBalls) {
      const a = roll(seed + shots.length * 17, 5) * Math.PI * 2;
      const spd = 11.5 + (shots.length % 3) * 2.1;
      shots.push({
        owner: shots.length,
        x: Math.sin(a) * 6.5,
        z: Math.cos(a) * 6.5,
        dx: Math.cos(a) * spd,
        dz: -Math.sin(a) * spd,
        ttl: 99,
      });
    }
    for (const sh of shots) {
      sh.x += sh.dx * dt;
      sh.z += sh.dz * dt;
      const r = Math.hypot(sh.x, sh.z);
      if (r > 7.8) {
        const nx = sh.x / r,
          nz = sh.z / r;
        const dot = sh.dx * nx + sh.dz * nz;
        sh.dx -= 2 * dot * nx;
        sh.dz -= 2 * dot * nz;
        sh.x = nx * 7.75;
        sh.z = nz * 7.75;
      }
      for (const [bx, bz] of pinballBumpers) {
        const dx = sh.x - bx,
          dz = sh.z - bz,
          d = Math.hypot(dx, dz);
        if (d < 1.55 && d > 0.01) {
          const nx = dx / d,
            nz = dz / d;
          const spd = Math.min(19.5, Math.hypot(sh.dx, sh.dz) * 1.08);
          sh.dx = nx * spd;
          sh.dz = nz * spd;
          sh.x = bx + nx * 1.6;
          sh.z = bz + nz * 1.6;
          fx({ x: bx, y: 0.9, z: bz }, 0x33ffee);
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
      let jump = p.taps.has("Space");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");
      let shove = p.taps.has("KeyF");

      if (p.bot) {
        const near = [...shots].sort(
          (a, c) =>
            Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(c.x - s.x, c.z - s.z),
        )[0];
        if (near && Math.hypot(near.x - s.x, near.z - s.z) < 3.2) {
          h = s.x - near.x;
          v = -(s.z - near.z);
          if (Math.hypot(near.x - s.x, near.z - s.z) < 1.8) jump = true;
        } else {
          h = Math.sin(t + p.id * 2) * 3 - s.x;
          v = -(Math.cos(t + p.id * 2) * 3 - s.z);
        }
      }

      if (dash && p.cool <= 0) {
        p.cool = 1.3;
        s.delay = 0.13;
      }
      if (jump && s.y <= 0.72) s.vy = 9.0;
      s.vy -= 23 * dt;
      s.y = Math.max(0.68, s.y + s.vy * dt);
      if (s.y <= 0.68) s.vy = 0;

      const len = Math.max(1, Math.hypot(h, v));
      const spd = s.delay > 0 ? 10.6 : 6.2;
      s.x += (h / len) * spd * dt;
      s.z -= (v / len) * spd * dt;
      const r = Math.hypot(s.x, s.z);
      if (r > 7.8) {
        s.x = (s.x / r) * 7.8;
        s.z = (s.z / r) * 7.8;
      }
      // Bounce off bumpers
      for (const [bx, bz] of pinballBumpers) {
        const dx = s.x - bx,
          dz = s.z - bz,
          d = Math.hypot(dx, dz);
        if (d < 1.35 && d > 0.01) {
          s.x = bx + (dx / d) * 1.45;
          s.z = bz + (dz / d) * 1.45;
        }
      }
      if (h || v) s.angle = Math.atan2(h, -v);

      if (shove && s.clock <= 0 && t > 1.0) {
        s.clock = 0.85;
        for (const q of players) {
          if (q === p) continue;
          const dx = q.sim.x - s.x,
            dz = q.sim.z - s.z,
            d = Math.hypot(dx, dz);
          if (d < 1.8 && d > 0.01) {
            q.sim.x = clamp(q.sim.x + (dx / d) * 1.7, 7.6);
            q.sim.z = clamp(q.sim.z + (dz / d) * 1.7, 7.6);
            fx({ x: q.sim.x, y: 1.0, z: q.sim.z }, 0xffc900);
          }
        }
      }

      if (t > 1.5 && s.guard <= 0 && s.y < 1.32) {
        for (const sh of shots) {
          if (Math.hypot(sh.x - s.x, sh.z - s.z) < 0.98) {
            s.hp--;
            s.guard = 1.3;
            fx({ x: s.x, y: 1.0, z: s.z }, 0xff4400);
            break;
          }
        }
      }
      p.face = s.angle;
      p.metric = -s.hp * 100 - t;
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  if (game === "iceberg") {
    for (const p of players) {
      const s = p.sim;
      if (p.finishTime) continue;
      s.guard -= dt;
      s.delay -= dt;
      s.clock -= dt;
      p.cool -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let jump = p.taps.has("Space");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");
      let shove = p.taps.has("KeyF");

      if (p.bot) {
        v = 1;
        h = 0;
        for (let k = 0; k < 14; k++) {
          const sb = snowballAt(seed, k, t);
          if (sb.z < s.z && s.z - sb.z < 9 && Math.abs(sb.x - s.x) < 1.65) {
            h = s.x >= sb.x ? 1 : -1;
            break;
          }
        }
      }
      if (dash && p.cool <= 0) {
        p.cool = 1.35;
        s.delay = 0.14;
      }
      if (jump && s.y <= 0.72) s.vy = 9.0;
      s.vy -= 23 * dt;
      s.y = Math.max(0.68, s.y + s.vy * dt);
      if (s.y <= 0.68) s.vy = 0;

      const onBoost = Math.abs((-s.z % 24) - 12) < 1.2 && Math.abs(s.x) < 1.5;
      const spd = s.delay > 0 ? 11.2 : onBoost ? 10.4 : 6.9;
      s.x = clamp(s.x + h * 6.4 * dt, 5.2);
      s.z = Math.min(4.2, s.z - v * spd * dt);
      if (h || v) s.angle = Math.atan2(h, -v);

      if (shove && s.clock <= 0 && t > 1.0) {
        s.clock = 0.85;
        for (const q of players) {
          if (q === p) continue;
          const dx = q.sim.x - s.x,
            dz = q.sim.z - s.z,
            d = Math.hypot(dx, dz);
          if (d < 1.8 && d > 0.01) {
            q.sim.x = clamp(q.sim.x + (dx / d) * 1.7, 5.0);
            fx({ x: q.sim.x, y: 1.0, z: q.sim.z }, 0xffc900);
          }
        }
      }

      if (t > 1.5 && s.guard <= 0 && s.y < 1.55) {
        for (let k = 0; k < 14; k++) {
          const sb = snowballAt(seed, k, t);
          if (Math.hypot(sb.x - s.x, sb.z - s.z) < sb.r + 0.42) {
            s.hp--;
            s.guard = 1.4;
            s.z = Math.min(3.0, s.z + 5.5);
            fx({ x: s.x, y: 1.0, z: s.z }, 0xff4400);
            break;
          }
        }
      }
      if (-s.z >= 155) {
        p.finishTime = t;
        fx({ x: s.x, y: 1.5, z: s.z }, 0x33ffee);
      }
      p.face = s.angle;
      p.metric = p.finishTime || 100 + Math.max(0, 155 + s.z);
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  if (game === "duel") {
    const hitCov = (x: number, z: number) =>
      duelCover.some(([cx, cz]) => Math.abs(x - cx) < 1.25 && Math.abs(z - cz) < 1.25);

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
      let jump = p.taps.has("Space");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");

      if (p.bot) {
        const q = players
          .filter((o) => o !== p && o.sim.hp > 0)
          .sort(
            (a, c) =>
              Math.hypot(a.sim.x - s.x, a.sim.z - s.z) -
              Math.hypot(c.sim.x - s.x, c.sim.z - s.z),
          )[0];
        if (q) {
          const d = Math.atan2(q.sim.x - s.x, q.sim.z - s.z) - s.angle;
          const turn = Math.atan2(Math.sin(d), Math.cos(d));
          s.angle += clamp(turn * 4.2, 3.0) * dt;
          fwd = Math.hypot(q.sim.x - s.x, q.sim.z - s.z) > 6.5 ? 0.85 : -0.35;
          strafe = Math.sin(t * 2.0 + p.id * 1.7);
          fire = Math.abs(turn) < 0.2 && s.delay <= 0;
          if(s.ammo?.left===0)[fwd,strafe]=reposition(p,t);
        }
      } else {
        if (Number.isFinite(p.aim) && p.aim !== 0) {
          s.angle -= p.aim;
          p.aim = 0;
        }
        if (turnKeys) s.angle += turnKeys * dt * 2.85;
      }

      if (dash && s.clock <= 0) {
        s.clock = 1.5;
        s.charge = 0.15;
        s.guard = Math.max(s.guard, 0.18);
      }
      if (jump && s.y <= 0.72) s.vy = 8.4;
      s.vy -= 22 * dt;
      s.y = Math.max(0.68, s.y + s.vy * dt);
      if (s.y <= 0.68) s.vy = 0;

      const dx = Math.sin(s.angle),
        dz = Math.cos(s.angle);
      const mx = fwd * dx - strafe * dz,
        mz = fwd * dz + strafe * dx,
        len = Math.max(1, Math.hypot(mx, mz));
      const spd = s.charge > 0 ? 10.6 : 6.2;
      const nx = clamp(s.x + (mx / len) * spd * dt, streetBounds[0]);
      const nz = clamp(s.z + (mz / len) * spd * dt, streetBounds[1]);
      if (!hitCov(nx, s.z)) s.x = nx;
      if (!hitCov(s.x, nz)) s.z = nz;

      if (t > 0.8 && fire && s.delay <= 0 && shoot(s,6)) {
          shots.push({
            owner: p.id,
            x: s.x + dx * 0.6,
            z: s.z + dz * 0.6,
            dx: dx * 30,
            dz: dz * 30,
            ttl: 0.9,
          });
          s.delay = .34;
      }
      p.face = s.angle;
      p.metric = -s.points * 10 - s.hp;
    }

    for (let i = shots.length - 1; i >= 0; i--) {
      const sh = shots[i];
      sh.ttl -= dt;
      sh.x += sh.dx * dt;
      sh.z += sh.dz * dt;
      if (
        sh.ttl <= 0 ||
        Math.abs(sh.x) > streetBounds[0]+.5 ||
        Math.abs(sh.z) > streetBounds[1]+.5 ||
        hitCov(sh.x, sh.z)
      ) {
        shots.splice(i, 1);
        continue;
      }
      const victim = players.find(
        (q) =>
          q.id !== sh.owner &&
          q.sim.hp > 0 &&
          q.sim.guard <= 0 && q.sim.y<1.6 &&
          Math.hypot(q.sim.x - sh.x, q.sim.z - sh.z) < 0.74,
      );
      if (victim) {
        const owner = players.find((o) => o.id === sh.owner);
        if (owner) owner.sim.points++;
        victim.sim.hp--;
        victim.sim.guard = 1.25;
        fx({ x: victim.sim.x, y: 1.0, z: victim.sim.z }, 0xff4400);
        shots.splice(i, 1);
      }
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  if (game === "magnet") {
    const mode = magnetPolarity(t); // 0 = PULL (violet), 1 = PUSH (cyan)
    const forceDir = mode === 0 ? -1 : 1;
    const strength = t < 1.3 ? 0 : Math.min(6.2, 2.85 + Math.max(0, t - 1.3) * 0.085);

    for (const p of players) {
      const s = p.sim;
      s.delay -= dt;
      s.clock -= dt;
      p.cool -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");
      let shove = p.taps.has("KeyF");

      const r = Math.max(0.01, Math.hypot(s.x, s.z));
      if (p.bot) {
        const targetR = 4.9;
        const radial = (targetR - r) * 0.8 - forceDir * 0.65;
        h = (s.x / r) * radial - (s.z / r) * 0.45;
        v = -((s.z / r) * radial + (s.x / r) * 0.45);
        if (r < 2.6 || r > 7.2) dash = true;
      }

      if (dash && p.cool <= 0) {
        p.cool = 1.25;
        s.delay = 0.14;
      }
      const len = Math.max(1, Math.hypot(h, v));
      const spd = s.delay > 0 ? 11.2 : 6.4;
      s.guard-=dt;
      const pull=s.guard>0?0:forceDir*strength;
      s.x += ((h / len) * spd + (s.x / r) * pull) * dt;
      s.z += (-(v / len) * spd + (s.z / r) * pull) * dt;
      if (h || v) s.angle = Math.atan2(h, -v);

      if (shove && s.clock <= 0 && t > 1.0) {
        s.clock = 0.85;
        for (const q of players) {
          if (q === p) continue;
          const dx = q.sim.x - s.x,
            dz = q.sim.z - s.z,
            d = Math.hypot(dx, dz);
          if (d < 1.85 && d > 0.01) {
            q.sim.x += (dx / d) * 1.9;
            q.sim.z += (dz / d) * 1.9;
            fx({ x: q.sim.x, y: 1.0, z: q.sim.z }, 0xffc900);
          }
        }
      }

      const nr = Math.hypot(s.x, s.z);
      if (t > 1.3 && (nr < 1.65 || nr > 8.4 * b.space)) {
        if(--s.hp){
          const a=Math.atan2(s.x,s.z);
          s.x=5.1*Math.sin(a);s.z=5.1*Math.cos(a);s.guard=1.45;
        }
        fx({ x: s.x, y: 0.7, z: s.z }, 0xff4400);
      }
      p.face = s.angle;
      p.metric = -s.hp * 100 - t;
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  // king (Wieża Króla — 3D spiral tower climb with rolling barrels!)
  const summitAngle = Math.PI * 3.8;
  for (const p of players) {
    const s = p.sim;
    s.guard -= dt;
    s.delay -= dt;
    s.clock -= dt;
    p.cool -= dt;
    let climbIn =
      held(p, "KeyW", "ArrowUp") +
      held(p, "KeyD", "ArrowRight") -
      held(p, "KeyS", "ArrowDown") -
      held(p, "KeyA", "ArrowLeft");
    climbIn = clamp(climbIn, 1);
    let jump = p.taps.has("Space");
    let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");
    let shove = p.taps.has("KeyF");

    if (p.bot) {
      climbIn = s.charge < summitAngle ? 1 : 0;
      for (let k = 0; k < kingBarrelCount; k++) {
        const bAng = kingBarrel(seed, k, t);
        if (bAng > s.charge && bAng - s.charge < 0.48 && s.vy === 0) jump = true;
      }
    }
    if (dash && p.cool <= 0) {
      p.cool = 1.45;
      s.delay = 0.14;
    }
    const baseY = 0.68 + s.charge * 0.65;
    if (jump && s.y <= baseY + 0.08) s.vy = 9.0;
    s.vy -= 24 * dt;
    s.y += s.vy * dt;

    const angSpd = s.delay > 0 ? 1.55 : 0.92;
    s.charge = Math.max(0, Math.min(summitAngle, s.charge + climbIn * angSpd * dt));
    const newBaseY = 0.68 + s.charge * 0.65;
    if (s.y <= newBaseY) {
      s.y = newBaseY;
      s.vy = 0;
    }

    // Rolling barrel hit check
    if (t > 1.5 && s.guard <= 0 && s.y < newBaseY + 0.72) {
      for (let k = 0; k < kingBarrelCount; k++) {
        const bAng = kingBarrel(seed, k, t);
        if (Math.abs(bAng - s.charge) < 0.24) {
          s.charge = Math.max(0, s.charge - 1.15);
          s.guard = 1.25;
          fx({ x: s.x, y: s.y, z: s.z }, 0xff4400);
          break;
        }
      }
    }

    // Shove rivals back down the spiral
    if (shove && s.clock <= 0 && t > 1.0) {
      s.clock = 0.9;
      for (const q of players) {
        if (q === p) continue;
        if (Math.abs(q.sim.charge - s.charge) < 0.38) {
          q.sim.charge = Math.max(0, q.sim.charge - 0.95);
          fx({ x: q.sim.x, y: q.sim.y, z: q.sim.z }, 0xffc900);
        }
      }
    }

    // Summit throne bonus points!
    if (s.charge >= summitAngle - 0.25) {
      s.points += dt * 3;
      b.tiles[0] = p.id;
    }

    const atTop = s.charge >= summitAngle - 0.2;
    const rad = atTop ? 1.65 : 6.5 + s.origin;
    const angle = atTop ? summitAngle + s.slot * Math.PI * 2 / players.length : s.charge;
    s.x = Math.sin(angle) * rad;
    s.z = Math.cos(angle) * rad;
    s.angle = s.charge + Math.PI / 2;
    p.face = s.angle;
    p.metric = -(s.charge * 10 + s.points * 5);
  }
  return [];
}
