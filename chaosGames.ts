import { reposition } from "./combat";
import { shoot, roofBounds } from "./combat";
import type { Driver, Shot } from "./simulation";
import { clamp } from "./events";
import { roll, board } from "./festival";

export const chaosRules = {
  sumo: [
    "Wulkaniczne Sumo",
    "Zepchnij rywali z bazaltowej areny do lawy! Im częściej obrywasz, tym dalej lecisz. Używaj uderzenia LPM i uniku Shift.",
  ],
  sniper: [
    "Dachowa Zasadzka",
    "Strzelanina zza ramienia na dachach o zmierzchu! Strefuj WSAD, celuj myszą (kliknij ekran) lub Q/E, strzelaj LPM. Masz 4 życia!",
  ],
  blade: [
    "Wirujące Ostrza",
    "Przeskakuj niskie czerwone lasery (Spacja) i ślizgaj się pod wysokimi fioletowymi (Shift). Pchaj rywali (LPM) prosto w wiązki!",
  ],
  hex: [
    "Zapadnia",
    "Pięciopiętrowa wieża z pękających heksów! Płyty znikają niespełna sekundę po nadepnięciu. Przeskakuj wyrwy i odcinaj rywali.",
  ],
  crown: [
    "Korona Cienia",
    "Zdobądź Złotą Koronę na środku dziedzińca i uciekaj po skoczniach! Nosiciel zdobywa punkty co sekundę, reszta poluje ciosem LPM.",
  ],
  dodge: [
    "Zbijak Mistrzów",
    "Zbieraj kule energii (automatycznie lub LPM) i rzucaj w rywali (LPM)! Zgrany w czasie unik Shift odbija nadlatującą kulę. 3 życia.",
  ],
  tron: [
    "Świetlne Smugi",
    "Wyścig cyber-motocykli zza pleców! Zostawiasz za sobą zabójczą ścianę światła. Skręcaj A/D, przyspieszaj W, przeskakuj smugi Spacją.",
  ],
  meteor: [
    "Deszcz Meteorów",
    "Płonące meteoryty uderzają w kanion, tworząc fale uderzeniowe! Skacz nad falami (Spacja) i spychaj rywali (LPM) w strefę uderzenia.",
  ],
  grapple: [
    "Most Linowy",
    "Wyścig w widoku zza pleców po moście nad przepaścią! Omijaj wahadła i wyrwy, przeskakuj dziury (Spacja) i spychaj rywali (LPM). 3 życia.",
  ],
  gladiator: [
    "Arena Gladiatorów",
    "Walka w Koloseum! Tnij mieczem (LPM), paruj ciosy tarczą (Spacja — ogłusza atakującego!), doskakuj Shiftem i unikaj kolców. 5 żyć.",
  ],
} as const;

export type ChaosGame = keyof typeof chaosRules;
export const isChaos = (g: string): g is ChaosGame => Object.hasOwn(chaosRules, g);

export const chaosTimes: Record<ChaosGame, number> = {
  sumo: 55,
  sniper: 55,
  blade: 50,
  hex: 55,
  crown: 50,
  dodge: 55,
  tron: 55,
  meteor: 52,
  grapple: 55,
  gladiator: 55,
};

export const chaosControls: Record<ChaosGame, [string, string][]> = {
  sumo: [
    ["WASD", "Ruch"],
    ["LPM", "Potężny cios"],
    ["Shift", "Unik"],
    ["Spacja", "Skok"],
  ],
  sniper: [
    ["WASD", "Strefowanie"],
    ["Mysz / Q E", "Celowanie"],
    ["LPM", "Strzał"],
    ["Spacja / Shift", "Skok / Unik"],
  ],
  blade: [
    ["WASD", "Ruch"],
    ["Spacja", "Skok nad niskim"],
    ["Shift", "Ślizg pod wysokim"],
    ["LPM", "Pchnięcie"],
  ],
  hex: [
    ["WASD", "Bieg"],
    ["Spacja", "Skok"],
    ["Shift", "Zryw"],
  ],
  crown: [
    ["WASD", "Bieg"],
    ["LPM", "Kradzież / Cios"],
    ["Spacja", "Skok na podest"],
    ["Shift", "Unik"],
  ],
  dodge: [
    ["WASD", "Bieg"],
    ["LPM", "Rzuć kulą"],
    ["Shift", "Odbicie / Unik"],
  ],
  tron: [
    ["A / D", "Skręt"],
    ["W", "Dopalacz"],
    ["Spacja", "Skok nad smugą"],
  ],
  meteor: [
    ["WASD", "Bieg"],
    ["Spacja", "Skok nad falą"],
    ["LPM", "Pchnięcie"],
    ["Shift", "Unik"],
  ],
  grapple: [
    ["WASD", "Bieg"],
    ["Spacja", "Skok"],
    ["LPM", "Pchnięcie"],
    ["Shift", "Zryw"],
  ],
  gladiator: [
    ["WASD", "Ruch"],
    ["LPM", "Cios mieczem"],
    ["Spacja", "Parowanie"],
    ["Shift", "Doskok"],
  ],
};

export const chaosTips: Record<ChaosGame, string> = {
  sumo: "Uważaj na czerwone kręgi gejzerów — wybuchają po chwili i wyrzucają w górę. Im wyższy %, tym dalej lecisz!",
  sniper: "Kliknij na arenę, by płynnie celować myszą. Na środku dachu co 12 s pojawia się kryształ leczący +1 ♥.",
  blade: "Wiązki uruchamiają się po 1,5 s. Czerwone przeskakuj Spacją, a fioletowe mijaj ślizgiem Shift!",
  hex: "Masz pięć poziomów. Po 1,4 s płyty zaczną pękać. Skacz między heksami, by oszczędzać grunt pod nogami.",
  crown: "Wskocz Spacją na środkowy podest lub skorzystaj z turkusowych skoczni.",
  dodge: "Przejdź obok wolnej kuli, by ją podnieść, a LPM rzuć! Shift w chwili trafienia odbija kulę z powrotem.",
  tron: "Dwie szanse. Smugi włączają się po 1,6 s. Masz skok co 2,4 s — użyj go, gdy rywal zamknie ci drogę!",
  meteor: "Po 15 s spadają dwa meteory naraz! Czerwony krąg wskazuje cel, a po wybuchu przeskocz falę.",
  grapple: "Upadek odbiera jedno z 3 żyć i cofa o kawałek. Przeskakuj czerwone belki. Turkusowe strzałki przyspieszają bieg!",
  gladiator: "Gdy krata na podłodze zaświeci się na żółto, za sekundę wysuną się kolce. Paruj Spacją ciosy rywali!",
};

export const roofCover = [
  [-10,-3],[10,3],[-7.6,8.1],[7.6,-8.1],
  [-5.6, -4.4],
  [5.6, -4.4],
  [-5.6, 4.4],
  [5.6, 4.4],
  [0, -6.0],
  [0, 6.0],
];

export const crownDeck = { radius: 2.45, height: 1.55 };
export const crownPillars = [
  [-6.1, 0], [6.1, 0], [-2.7, -5.3], [2.7, 5.3],
  [-4.8, -3.4],
  [4.8, -3.4],
  [-4.8, 3.4],
  [4.8, 3.4],
];

export const crownPads = [
  [-4, 0], [4, 0], [0, -4], [0, 4],
  [-7.6, -5.6],
  [7.6, -5.6],
  [-7.6, 5.6],
  [7.6, 5.6],
];

export const tronHalf = 25, tronTrailLimit = 1500;
export const hexSide = 9, hexCount = hexSide ** 2, hexFloors = 5, hexStep = 4.5;
export const hexHeight = (layer: number) => layer * hexStep;
export function hexTilePos(layer: number, idx: number) {
  const gx = (idx % hexSide) - 4;
  const gz = Math.floor(idx / hexSide) - 4;
  const x = gx * 2.02 + (gz % 2 ? 0.505 : -0.505);
  const z = gz * 1.75;
  return { x, y: hexHeight(layer), z };
}

export function bridgeFeature(seg: number) {
  if (seg < 3 || seg > 52) return "";
  return seg % 12 === 3 ? "boost" : seg % 12 === 8 ? "beam" : seg % 12 === 10 ? "narrow" : "";
}
export function bridgeGap(seed: number, seg: number) {
  if (seg < 3 || seg > 53 || bridgeFeature(seg) || bridgeFeature(seg-1) === "narrow" || bridgeFeature(seg+1) === "narrow") return 0;
  const r = roll(seed + 77, seg);
  if (r < 0.2) return 1;
  if (r < 0.4) return 2;
  if (r < 0.55) return 3;
  return 0;
}

const bridgeSpans = [
  [[0, 6.4]], [[1.6, 3.1]], [[-1.6, 3.1]], [[-2.15, 1.9], [2.15, 1.9]], [[0, 2.8]],
];
export function bridgePlanks(seed: number, seg: number) {
  return bridgeSpans[bridgeFeature(seg) === "narrow" ? 4 : bridgeGap(seed, seg)];
}
export function bridgeSolid(seed: number, x: number, z: number) {
  return bridgePlanks(seed, Math.floor(-z / 3)).some(([cx, w]) => Math.abs(x-cx) <= w/2);
}

export function pendulumX(seed: number, idx: number, t: number) {
  return Math.sin(t * (2.95 + (idx % 3) * 0.55) + seed + idx * 1.7) * 2.95;
}

export function sumoArenaR(t: number) {
  return Math.max(3.4, 7.8 - Math.max(0, t) * 0.088);
}

export function sumoGeyser(seed: number, t: number, arenaR: number) {
  const cycle = 3.4;
  const gCycle = t % cycle;
  const gWave = Math.floor(t / cycle);
  const ga = gWave * 2.1 + seed;
  return {
    gx: Math.sin(ga) * (arenaR * 0.52),
    gz: Math.cos(ga * 1.3) * (arenaR * 0.52),
    warn: gCycle > 1.6,
    active: gCycle > 2.55,
  };
}

export function bladeAngles(t: number) {
  return {
    lowA: t * 1.55 + t * t * 0.042,
    highA: -t * 1.28 - t * t * 0.032 + 1.4,
  };
}

export function meteorState(seed: number, t: number) {
  const interval = t > 18 ? 1.05 : 1.38;
  const wave = Math.floor(t / interval);
  const wavePhase = (t % interval) / interval;
  const spots = [meteorSpot(seed, wave)];
  if (t > 15) spots.push(meteorSpot(seed + 99, wave));
  return { wave, wavePhase, spots, ringR: wavePhase > 0.72 ? (wavePhase - 0.72) * 32 : -1 };
}

export const sword = { reach: 2.35, halfArc: 1.08, duration: 0.22, flash: 0.24 };
export function gladiatorSpikes(t: number) {
  const phase = t % 3.6;
  return { up: phase > 2.55, warn: phase > 1.85 && phase <= 2.55 };
}

export function meteorSpot(seed: number, wave: number) {
  return {
    x: (roll(seed, wave * 3 + 1) - 0.5) * 14,
    z: (roll(seed, wave * 3 + 2) - 0.5) * 11.5,
  };
}

export function initChaosBoard(seed: number, g: ChaosGame) {
  const b = board();
  if (g === "hex") {
    b.tiles = Array(hexCount * hexFloors).fill(0);
  }
  if (g === "dodge") {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6 + roll(seed, i);
      b.ore.push({ x: Math.cos(a) * 4.4, z: Math.sin(a) * 3.2, index: i });
    }
  }
  if (g === "tron") {
    b.ore = [];
  }
  if (g === "meteor") {
    b.ore = [];
  }
  if (g === "crown") {
    // tiles[0] = holder player id (-1 = free at center)
    b.tiles = [-1];
  }
  return b;
}

export function spawnChaos(g: ChaosGame, s: Driver["sim"], i: number, n: number) {
  const a = (i * Math.PI * 2) / Math.max(1, n);
  s.x = 5.2 * Math.sin(a);
  s.z = 5.2 * Math.cos(a);
  s.y = 0.68;
  s.angle = a + Math.PI;
  s.hp = 3;
  s.vx = 0;
  s.vy = 0;
  s.points = 0;
  s.progress = 0;
  s.charge = 0;
  s.guard = 1.1; // fair startup grace
  s.delay = 0;
  s.clock = 0;
  s.fall = false;
  s.origin = 0;
  s.levels = [];

  if (g === "sumo") {
    s.x = 4.2 * Math.sin(a);
    s.z = 4.2 * Math.cos(a);
    s.hp = 1;
    s.charge = 0;
  } else if (g === "sniper") {
    const spots = [
      [-8.6, 0],
      [8.6, 0],
      [-8.6, -6.5],
      [8.6, 6.5],
      [-8.6, 6.5],
      [8.6, -6.5],
      [-2.8, 0],
      [2.8, 0],
      [3.0, 6.4], [-3.0, -6.4],
    ];
    const [sx, sz] = spots[i % spots.length];
    s.x = sx;
    s.z = sz;
    s.angle = Math.atan2(-sx, -sz);
    s.hp = 4;
  } else if (g === "blade") {
    s.x = 4.8 * Math.sin(a);
    s.z = 4.8 * Math.cos(a);
    s.hp = 3;
    s.guard = 1.6;
  } else if (g === "hex") {
    const ring = [22, 58, 38, 42, 30, 50, 32, 48, 39, 41];
    const pos = hexTilePos(hexFloors - 1, ring[i % ring.length]);
    s.x = pos.x;
    s.z = pos.z;
    s.y = pos.y + 0.68;
    s.hp = 1;
  } else if (g === "crown") {
    const spots = [
      [0, 6.4],
      [0, -6.4],
      [-8.0, 0],
      [8.0, 0],
      [-8.0, -3.5],
      [8.0, 3.5],
      [-8.0, 3.5],
      [8.0, -3.5],
      [-3.6, 6.4], [3.6, -6.4],
    ];
    const [cx, cz] = spots[i % spots.length];
    s.x = cx;
    s.z = cz;
    s.angle = Math.atan2(-cx, -cz);
    s.hp = 10;
    s.progress = 0;
  } else if (g === "dodge") {
    s.x = 6.8 * Math.sin(a);
    s.z = 5.0 * Math.cos(a);
    s.hp = 3;
    s.progress = 0;
  } else if (g === "tron") {
    s.x = tronHalf * 0.64 * Math.sin(a);
    s.z = tronHalf * 0.64 * Math.cos(a);
    s.angle = a + Math.PI * 0.72;
    s.hp = 2;
    s.y = 0.5;
  } else if (g === "meteor") {
    s.x = 5.0 * Math.sin(a);
    s.z = 5.0 * Math.cos(a);
    s.hp = 3;
    s.guard = 1.5;
  } else if (g === "grapple") {
    s.x = (i - (n - 1) / 2) * Math.min(1.15, 5.85 / (n - 1));
    s.z = 2;
    s.angle = Math.PI;
    s.hp = 3;
  } else if (g === "gladiator") {
    s.x = 5.6 * Math.sin(a);
    s.z = 5.6 * Math.cos(a);
    s.hp = 5;
  }
}

const dt = 1 / 60;

export function simulateChaos<P extends Driver>(
  game: ChaosGame,
  players: P[],
  shots: Shot[],
  t: number,
  seed: number,
  b: ReturnType<typeof board>,
  fx: (p: { x: number; y: number; z: number }, c: number) => void,
) {
  const held = (p: P, k: string, a: string) =>
    Number(p.keys.has(k) || p.keys.has(a));

  if (game === "sumo") {
    const arenaR = sumoArenaR(t);
    const { gx, gz, warn: geyserWarn, active: geyserActive } = sumoGeyser(seed, t, arenaR);

    for (const p of players) {
      const s = p.sim;
      s.guard -= dt;
      s.delay -= dt;
      p.stun -= dt;
      p.cool -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let punch = p.taps.has("KeyF");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");
      let jump = p.taps.has("Space");

      if (p.bot) {
        const q = players
          .filter((o) => o !== p)
          .sort(
            (a, c) =>
              Math.hypot(a.sim.x - s.x, a.sim.z - s.z) -
              Math.hypot(c.sim.x - s.x, c.sim.z - s.z),
          )[0];
        const distCenter = Math.hypot(s.x, s.z);
        if (distCenter > arenaR * 0.68) {
          h = -s.x;
          v = s.z;
        } else if (geyserWarn && Math.hypot(s.x - gx, s.z - gz) < 2.2) {
          h = s.x - gx;
          v = -(s.z - gz);
        } else if (q) {
          h = q.sim.x - s.x;
          v = -(q.sim.z - s.z);
          const d = Math.hypot(h, v);
          punch = d < 1.9 && Math.random() < 0.07;
          dash = d < 3.5 && d > 1.7 && Math.random() < 0.02;
        }
      }

      const len = Math.hypot(h, v);
      if (len > 0.01 && p.stun <= 0) {
        h /= len;
        v /= len;
        s.angle = Math.atan2(h, -v);
      }
      if (dash && p.cool <= 0 && p.stun <= 0) {
        p.cool = 1.2;
        s.delay = 0.17;
        s.vx += Math.sin(s.angle) * 8.1;
        s.origin += Math.cos(s.angle) * 8.1;
      }
      if (jump && s.y <= 0.7 && p.stun <= 0) s.vy = 8.4;
      if (p.stun <= 0) {
        s.vx += (h * 6.0 - s.vx) * 0.13;
        s.origin += (-v * 6.0 - s.origin) * 0.13;
      } else {
        s.vx *= 0.965;
        s.origin *= 0.965;
      }
      s.x += s.vx * dt;
      s.z += s.origin * dt;
      s.vy -= 22 * dt;
      s.y = Math.max(0.68, s.y + s.vy * dt);
      if (s.y <= 0.68) s.vy = 0;

      if (geyserActive && Math.hypot(s.x - gx, s.z - gz) < 1.45 && s.y < 1.8) {
        s.vy = 10.2;
        s.charge += 0.22;
        fx({ x: s.x, y: s.y, z: s.z }, 0xff5500);
      }

      if (t > 0.8 && punch && s.guard <= 0 && p.stun <= 0) {
        s.guard = 0.48;
        for (const q of players) {
          if (q === p || q.stun > 0.18) continue;
          const dx = q.sim.x - s.x,
            dz = q.sim.z - s.z,
            d = Math.hypot(dx, dz);
          if (d < 2.0 && d > 0.01) {
            const mult = 1 + q.sim.charge * 0.48;
            const force = 9.5 * mult;
            q.sim.vx = (dx / d) * force;
            q.sim.origin = (dz / d) * force;
            q.sim.vy = 4.0;
            q.sim.charge += 0.3;
            q.stun = 0.26;
            fx({ x: q.sim.x, y: q.sim.y, z: q.sim.z }, 0xffc900);
          }
        }
      }

      if (Math.hypot(s.x, s.z) > arenaR + 0.4) {
        s.hp = 0;
        fx({ x: s.x, y: 0.2, z: s.z }, 0xff4400);
      }
      p.face = s.angle;
      p.metric = -t;
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  if (game === "sniper") {
    const medActive = t % 12 > 2.5;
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
          s.angle += clamp(turn * 4.0, 2.8) * dt;
          fwd = Math.hypot(q.sim.x - s.x, q.sim.z - s.z) > 7.5 ? 0.85 : -0.35;
          strafe = Math.cos(t * 1.8 + p.id * 1.9);
          fire = Math.abs(turn) < 0.18 && s.delay <= 0;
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
        s.clock = 1.65;
        s.charge = 0.18;
        s.guard = Math.max(s.guard, 0.18);
      }
      if (jump && s.y <= 0.7) s.vy = 8.4;
      s.vy -= 22 * dt;
      s.y = Math.max(0.68, s.y + s.vy * dt);
      if (s.y <= 0.68) s.vy = 0;

      const dx = Math.sin(s.angle),
        dz = Math.cos(s.angle);
      const mx = fwd * dx - strafe * dz,
        mz = fwd * dz + strafe * dx,
        len = Math.max(1, Math.hypot(mx, mz));
      const spd = s.charge > 0 ? 10.6 : 6.1;
      const nx = clamp(s.x + (mx / len) * spd * dt, roofBounds[0]);
      const nz = clamp(s.z + (mz / len) * spd * dt, roofBounds[1]);
      const hitCov = (x: number, z: number) =>
        roofCover.some(([cx, cz]) => Math.abs(x - cx) < 1.25 && Math.abs(z - cz) < 1.25);
      if (!hitCov(nx, s.z)) s.x = nx;
      if (!hitCov(s.x, nz)) s.z = nz;

      // Center medkit crystal
      if (medActive && Math.hypot(s.x, s.z) < 1.2 && s.hp < 4 && s.progress <= 0) {
        s.hp = Math.min(4, s.hp + 1);
        s.progress = 8;
        fx({ x: 0, y: 1.2, z: 0 }, 0x33ffee);
      }
      if (s.progress > 0) s.progress -= dt;

      if (fire && s.delay <= 0 && t > 0.6 && shoot(s,4)) {
        shots.push({
          owner: p.id,
          x: s.x + dx * 0.6,
          z: s.z + dz * 0.6,
          dx: dx * 32,
          dz: dz * 32,
          ttl: 0.9,
        });
        s.delay = 0.55;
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
        Math.abs(sh.x) > roofBounds[0]+.5 ||
        Math.abs(sh.z) > roofBounds[1]+.5 ||
        roofCover.some(([cx, cz]) => Math.abs(sh.x - cx) < 1.0 && Math.abs(sh.z - cz) < 1.0)
      ) {
        shots.splice(i, 1);
        continue;
      }
      const victim = players.find(
        (q) =>
          q.id !== sh.owner &&
          q.sim.hp > 0 &&
          q.sim.guard <= 0 && q.sim.y<1.6 &&
          Math.hypot(q.sim.x - sh.x, q.sim.z - sh.z) < 0.72,
      );
      if (victim) {
        const owner = players.find((o) => o.id === sh.owner);
        if (owner) owner.sim.points++;
        victim.sim.hp--;
        victim.sim.guard = 1.3;
        fx({ x: victim.sim.x, y: victim.sim.y, z: victim.sim.z }, 0xff4400);
        shots.splice(i, 1);
      }
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  if (game === "blade") {
    const { lowA, highA } = bladeAngles(t);
    for (const p of players) {
      const s = p.sim;
      s.guard -= dt;
      s.delay -= dt;
      s.charge -= dt;
      p.cool -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let jump = p.taps.has("Space");
      let duck = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");
      let shove = p.taps.has("KeyF");

      if (p.bot) {
        h = Math.cos(t * 0.8 + p.id) * 0.7 - s.x * 0.1;
        v = Math.sin(t * 0.8 + p.id) * 0.7 + s.z * 0.1;
        const lowDist = Math.abs(s.x * Math.sin(lowA + 0.22) - s.z * Math.cos(lowA + 0.22));
        const highDist = Math.abs(s.x * Math.sin(highA - 0.22) - s.z * Math.cos(highA - 0.22));
        if (lowDist < 0.75 && Math.random() < 0.35) jump = true;
        if (highDist < 0.75 && Math.random() < 0.35) duck = true;
        shove = Math.random() < 0.018;
      }

      if (duck && p.cool <= 0) {
        p.cool = 0.8;
        s.charge = 0.36;
      }
      if (jump && s.y <= 0.7) s.vy = 9.2;
      s.vy -= 23 * dt;
      s.y = Math.max(0.68, s.y + s.vy * dt);
      if (s.y <= 0.68) s.vy = 0;

      const len = Math.max(1, Math.hypot(h, v));
      const spd = s.charge > 0 ? 7.6 : 6.0;
      s.x = clamp(s.x + (h / len) * spd * dt, 7.5);
      s.z = clamp(s.z - (v / len) * spd * dt, 7.5);
      const r = Math.hypot(s.x, s.z);
      if (r > 7.5) {
        s.x = (s.x / r) * 7.5;
        s.z = (s.z / r) * 7.5;
      }
      if (r < 1.45 && r > 0.01) {
        s.x = (s.x / r) * 1.45;
        s.z = (s.z / r) * 1.45;
      }
      if (h || v) s.angle = Math.atan2(h, -v);

      if (shove && s.delay <= 0) {
        s.delay = 0.9;
        for (const q of players) {
          if (q === p) continue;
          const dx = q.sim.x - s.x,
            dz = q.sim.z - s.z,
            d = Math.hypot(dx, dz);
          if (d < 1.8 && d > 0.01) {
            q.sim.x = clamp(q.sim.x + (dx / d) * 1.6, 7.4);
            q.sim.z = clamp(q.sim.z + (dz / d) * 1.6, 7.4);
            fx({ x: q.sim.x, y: q.sim.y, z: q.sim.z }, 0xffc900);
          }
        }
      }

      if (t >= 1.5 && s.guard <= 0 && r > 1.35) {
        const hitLow =
          Math.abs(s.x * Math.sin(lowA) - s.z * Math.cos(lowA)) < 0.45 &&
          s.y < 1.32;
        const hitHigh =
          Math.abs(s.x * Math.sin(highA) - s.z * Math.cos(highA)) < 0.45 &&
          s.charge <= 0;
        if (hitLow || hitHigh) {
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

  if (game === "hex") {
    // Advance cracking tiles (~0.95s before drop)
    for (let i = 0; i < b.tiles.length; i++) {
      if (b.tiles[i] > 0) {
        b.tiles[i]++;
        if (b.tiles[i] > 57) b.tiles[i] = -1;
      }
    }
    for (const p of players) {
      const s = p.sim;
      p.cool -= dt;
      s.delay -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let jump = p.taps.has("Space");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");

      const layer = Math.max(0, Math.min(hexFloors - 1, Math.round((s.y - 0.68) / hexStep)));
      if (p.bot) {
        let bestX = 0,
          bestZ = 0,
          bestScore = -999;
        for (let idx = 0; idx < hexCount; idx++) {
          const st = b.tiles[layer * hexCount + idx];
          if (st !== 0) continue;
          const pos = hexTilePos(layer, idx);
          const d = Math.hypot(pos.x - s.x, pos.z - s.z);
          const sc = -d + (d > 1.1 && d < 3.2 ? 2.5 : 0);
          if (sc > bestScore) {
            bestScore = sc;
            bestX = pos.x;
            bestZ = pos.z;
          }
        }
        h = bestX - s.x;
        v = -(bestZ - s.z);
        if (Math.hypot(h, v) > 2.2 && s.vy === 0) jump = true;
      }

      if (dash && p.cool <= 0) {
        p.cool = 1.4;
        s.delay = 0.17;
      }
      const len = Math.max(1, Math.hypot(h, v));
      const spd = s.delay > 0 ? 9.6 : 6.0;
      s.x = clamp(s.x + (h / len) * spd * dt, 10);
      s.z = clamp(s.z - (v / len) * spd * dt, 8.5);
      if (h || v) s.angle = Math.atan2(h, -v);

      const prevY = s.y;
      s.vy -= 22 * dt;
      s.y += s.vy * dt;

      let grounded = false;
      for (let l = hexFloors - 1; l >= 0; l--) {
        const floorY = hexHeight(l) + 0.68;
        if (s.vy <= 0 && prevY >= floorY && s.y <= floorY) {
          let stood = -1;
          for (let idx = 0; idx < hexCount; idx++) {
            const tileIdx = l * hexCount + idx;
            if (b.tiles[tileIdx] === -1) continue;
            const pos = hexTilePos(l, idx);
            const dx = Math.abs(pos.x-s.x), dz = Math.abs(pos.z-s.z);
            if (dx <= 1.01 && dz + dx/Math.sqrt(3) <= 2.02/Math.sqrt(3)) {
              stood = tileIdx;
              break;
            }
          }
          if (stood >= 0) {
            s.y = floorY;
            s.vy = 0;
            grounded = true;
            if (t >= 1.4 && b.tiles[stood] === 0) b.tiles[stood] = 1;
            break;
          }
        }
      }
      if (grounded && jump) s.vy = 9.0;
      if (s.y < hexHeight(0) - 3) {
        s.hp = 0;
        fx({ x: s.x, y: -1.5, z: s.z }, 0xff4400);
      }
      p.face = s.angle;
      p.metric = -s.y * 10 - t;
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  if (game === "crown") {
    let holder = players.find((p) => p.sim.progress === 1);
    b.tiles[0] = holder ? holder.id : -1;
    for (const p of players) {
      const s = p.sim;
      s.guard -= dt;
      s.delay -= dt;
      p.stun -= dt;
      p.cool -= dt;
      const isCrown = s.progress === 1;
      if (isCrown) s.clock += dt;
      if (isCrown && s.clock >= 1) {
        s.clock -= 1;
        s.points++;
      }
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let hit = p.taps.has("KeyF");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");

      if (p.bot) {
        if (!holder) {
          h = -s.x;
          v = s.z;
        } else if (isCrown) {
          const near = players
            .filter((o) => o !== p)
            .sort(
              (a, c) =>
                Math.hypot(a.sim.x - s.x, a.sim.z - s.z) -
                Math.hypot(c.sim.x - s.x, c.sim.z - s.z),
            )[0];
          if (near) {
            h = s.x - near.sim.x - s.x * 0.18;
            v = -(s.z - near.sim.z) + s.z * 0.18;
          }
        } else {
          h = holder.sim.x - s.x;
          v = -(holder.sim.z - s.z);
          hit = Math.hypot(h, v) < 1.85;
          dash = Math.hypot(h, v) < 4.5 && Math.random() < 0.03;
        }
      }
      if (dash && p.cool <= 0 && p.stun <= 0) {
        p.cool = 1.35;
        s.delay = 0.17;
      }
      const onDeck = Math.hypot(s.x, s.z) <= crownDeck.radius;
      const feet = s.y - 0.68;
      const grounded = s.vy === 0 && (Math.abs(feet) < 0.001 ||
        (onDeck && Math.abs(feet - crownDeck.height) < 0.001));
      if (grounded && p.stun <= 0) {
        const pad = crownPads.find(([x,z]) => Math.hypot(s.x-x, s.z-z) < 1.05);
        if (pad) {
          s.vy = 11.6;
          s.vx = -s.x;
          s.origin = -s.z;
          fx({ x: pad[0], y: 0.5, z: pad[1] }, 0x33ffee);
        } else if (p.taps.has("Space") || (p.bot && !onDeck && Math.hypot(s.x,s.z) < 4.7)) {
          s.vy = 9.6;
        }
      }
      const len = Math.max(1, Math.hypot(h, v));
      const baseSpd = isCrown ? 5.75 : 6.45;
      const launched = !!(s.vx || s.origin);
      const spd = p.stun > 0 ? 1.5 : launched ? 2.4 : s.delay > 0 ? 10.4 : baseSpd;
      const nx = clamp(s.x + ((h / len) * spd + s.vx) * dt, 9.2);
      const nz = clamp(s.z + (-(v / len) * spd + s.origin) * dt, 7.2);
      const hitPillar = (x: number, z: number) =>
        crownPillars.some(([px, pz]) => Math.hypot(x - px, z - pz) < 1.25);
      if (!hitPillar(nx, s.z)) s.x = nx;
      if (!hitPillar(s.x, nz)) s.z = nz;
      if (p.bot && hitPillar(nx, nz)) {
        const side = Math.sign(h || 1) * 4 * dt;
        if (!hitPillar(s.x, s.z + side)) s.z = clamp(s.z + side, 7.2);
      }
      const deckY = crownDeck.height + 0.68;
      const floor = Math.hypot(s.x,s.z) <= crownDeck.radius && s.y >= deckY ? deckY : 0.68;
      s.vy -= 22 * dt;
      s.y += s.vy * dt;
      if (s.y <= floor) {
        s.y = floor;
        s.vy = s.vx = s.origin = 0;
      }
      if (h || v) s.angle = Math.atan2(h, -v);

      // Pick up free crown at center
      if (!holder && Math.abs(s.y - deckY) < 0.85 && Math.hypot(s.x, s.z) < 1.35) {
        s.progress = 1;
        s.guard = 1.1;
        s.points += 2;
        holder = p;
        b.tiles[0] = p.id;
        fx({ x: s.x, y: 1.5, z: s.z }, 0xffdc42);
      } else if (!isCrown && holder && holder.sim.guard <= 0 && p.stun <= 0) {
        const d = Math.hypot(holder.sim.x - s.x, holder.sim.z - s.z);
        if (Math.abs(s.y - holder.sim.y) < 1.25 && d < (hit ? 1.85 : 1.05)) {
          holder.sim.progress = 0;
          holder.stun = 0.55;
          s.progress = 1;
          s.guard = 1.25;
          s.points++;
          fx({ x: s.x, y: 1.5, z: s.z }, 0xffdc42);
          holder = p;
          b.tiles[0] = p.id;
        }
      }
      p.face = s.angle;
      p.metric = -(s.points * 10 + Math.floor(s.clock * 10));
    }
    return [];
  }

  if (game === "dodge") {
    for (const p of players) {
      const s = p.sim;
      s.guard -= dt;
      s.delay -= dt;
      p.cool -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let act = p.taps.has("KeyF") || p.taps.has("Space");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");

      if (p.bot) {
        if (s.progress === 0 && b.ore.length) {
          const near = [...b.ore].sort(
            (a, c) =>
              Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(c.x - s.x, c.z - s.z),
          )[0];
          h = near.x - s.x;
          v = -(near.z - s.z);
        } else {
          const q = players
            .filter((o) => o !== p && o.sim.hp > 0)
            .sort(
              (a, c) =>
                Math.hypot(a.sim.x - s.x, a.sim.z - s.z) -
                Math.hypot(c.sim.x - s.x, c.sim.z - s.z),
            )[0];
          if (q) {
            h = q.sim.x - s.x;
            v = -(q.sim.z - s.z);
            act = s.progress === 1 && s.clock <= 0 && Math.random() < 0.04;
          }
        }
      }
      s.clock -= dt;

      if (dash && p.cool <= 0) {
        p.cool = 1.3;
        s.delay = 0.2;
        s.guard = Math.max(s.guard, 0.28);
      }
      const len = Math.max(1, Math.hypot(h, v));
      const spd = s.delay > 0 ? 10.6 : 6.4;
      s.x = clamp(s.x + (h / len) * spd * dt, 9.4);
      s.z = clamp(s.z - (v / len) * spd * dt, 7.2);
      if (h || v) s.angle = Math.atan2(h, -v);

      // Auto-pickup free ball when walking over it with empty hands
      if (s.progress === 0) {
        const idx = b.ore.findIndex(
          (o) => Math.hypot(o.x - s.x, o.z - s.z) < 1.15,
        );
        if (idx >= 0) {
          b.ore.splice(idx, 1);
          s.progress = 1;
          fx({ x: s.x, y: 1.1, z: s.z }, 0x33ffee);
        }
      } else if (act && s.clock <= 0) {
        s.progress = 0;
        s.clock = 0.65;
        shots.push({
          owner: p.id,
          x: s.x + Math.sin(s.angle) * 0.75,
          z: s.z + Math.cos(s.angle) * 0.75,
          dx: Math.sin(s.angle) * 20,
          dz: Math.cos(s.angle) * 20,
          ttl: 1.85,
        });
      }
      p.face = s.angle;
      p.metric = -s.hp * 100 - s.points;
    }

    for (let i = shots.length - 1; i >= 0; i--) {
      const sh = shots[i];
      sh.ttl -= dt;
      sh.x += sh.dx * dt;
      sh.z += sh.dz * dt;
      if (Math.abs(sh.x) > 9.6) {
        sh.dx *= -0.85;
        sh.x = clamp(sh.x, 9.6);
      }
      if (Math.abs(sh.z) > 7.4) {
        sh.dz *= -0.85;
        sh.z = clamp(sh.z, 7.4);
      }
      if (sh.ttl <= 0) {
        b.ore.push({ x: sh.x, z: sh.z, index: b.ore.length });
        shots.splice(i, 1);
        continue;
      }
      const victim = players.find(
        (q) =>
          q.id !== sh.owner &&
          q.sim.hp > 0 &&
          Math.hypot(q.sim.x - sh.x, q.sim.z - sh.z) < 0.85,
      );
      if (victim) {
        if (victim.sim.delay > 0) {
          sh.dx = -sh.dx * 1.15;
          sh.dz = -sh.dz * 1.15;
          sh.owner = victim.id;
          fx({ x: sh.x, y: 1, z: sh.z }, 0x33ffee);
        } else if (victim.sim.guard <= 0) {
          victim.sim.hp--;
          victim.sim.guard = 1.25;
          if (victim.sim.hp <= 0 && victim.sim.progress === 1) {
            victim.sim.progress = 0;
            b.ore.push({ x: clamp(victim.sim.x, 8.8), z: clamp(victim.sim.z, 6.6), index: b.ore.length });
          }
          const owner = players.find((o) => o.id === sh.owner);
          if (owner) owner.sim.points++;
          fx({ x: victim.sim.x, y: 1, z: victim.sim.z }, 0xff4400);
          b.ore.push({ x: sh.x, z: sh.z, index: b.ore.length });
          shots.splice(i, 1);
        }
      }
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  if (game === "tron") {
    const tickNum = Math.floor(t * 60);
    for (const p of players) {
      const s = p.sim;
      s.clock -= dt;
      p.cool -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let boost = held(p, "KeyW", "ArrowUp");
      let jump = p.taps.has("Space");

      if (p.bot) {
        const aheadX = s.x + Math.sin(s.angle) * 2.8;
        const aheadZ = s.z + Math.cos(s.angle) * 2.8;
        const wallDanger = Math.abs(aheadX) > tronHalf - 2.4 || Math.abs(aheadZ) > tronHalf - 2.4;
        const trailDanger =
          t > 1.6 &&
          b.ore.some((o) => {
            const owner = o.index % 16;
            const born = Math.floor(o.index / 16);
            if (owner === p.id && tickNum - born < 26) return false;
            return Math.hypot(o.x - aheadX, o.z - aheadZ) < 1.5;
          });
        if (wallDanger || trailDanger) {
          h = s.x * Math.cos(s.angle) - s.z * Math.sin(s.angle) > 0 ? 1 : -1;
          if (trailDanger && p.cool <= 0) jump = true;
        } else {
          h = 0.22 * Math.sin(t * 1.1 + p.id * 2.3);
        }
        boost = !wallDanger && !trailDanger ? 1 : 0;
      }

      s.angle -= h * dt * 2.95;
      if (jump && p.cool <= 0) {
        p.cool = 2.4;
        s.vy = 9.5;
      }
      s.vy -= 25 * dt;
      s.y = Math.max(0.5, s.y + s.vy * dt);
      if (s.y <= 0.5) s.vy = 0;

      const spd = boost ? 11.2 : 8.0;
      s.x += Math.sin(s.angle) * spd * dt;
      s.z += Math.cos(s.angle) * spd * dt;

      const crash=()=>{
        s.hp--;
        fx({x:s.x,y:s.y,z:s.z},0xff4400);
        if(s.hp>0){
          const a=s.slot*2*Math.PI/players.length;
          s.x=Math.sin(a)*tronHalf*.68;s.z=Math.cos(a)*tronHalf*.68;s.angle=a+Math.PI*.72;
          s.guard=1.6;
        }
      };
      s.guard-=dt;
      // Drop continuous ribbon trail every 2 ticks AFTER 1.6s grace period
      if (t >= 1.6 && tickNum % 2 === 0 && s.y < 0.72) {
        b.ore.push({ x: s.x, z: s.z, index: p.id + tickNum * 16 });
        if (b.ore.length > tronTrailLimit) b.ore.shift();
      }

      if (Math.abs(s.x) > tronHalf - 0.2 || Math.abs(s.z) > tronHalf - 0.2) {
        crash();
      } else if (t >= 1.6 && s.y < 0.88 && s.guard<=0) {
        for (let k = 0; k < b.ore.length; k++) {
          const node = b.ore[k];
          const owner = node.index % 16;
          const born = Math.floor(node.index / 16);
          if (owner === p.id && tickNum - born < 26) continue;
          if (Math.hypot(node.x - s.x, node.z - s.z) < 0.58) {
            crash();
            break;
          }
        }
      }
      p.face = s.angle;
      p.metric = -s.hp * 100 - t;
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  if (game === "meteor") {
    const { wave, wavePhase, spots, ringR } = meteorState(seed, t);

    if (wavePhase > 0.72 && !b.ore.some((o) => o.index === wave)) {
      for (const sp of spots) {
        b.ore.push({ x: sp.x, z: sp.z, index: wave });
        fx({ x: sp.x, y: 0.4, z: sp.z }, 0xff4400);
      }
      while (b.ore.length > 10) b.ore.shift();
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
        const sp = spots[0];
        const dSpot = Math.hypot(s.x - sp.x, s.z - sp.z);
        if (dSpot < 3.8) {
          h = s.x - sp.x;
          v = -(s.z - sp.z);
        } else {
          h = Math.sin(t + p.id * 2) * 5 - s.x;
          v = -(Math.cos(t + p.id * 2) * 4 - s.z);
        }
        if (ringR > 0 && Math.abs(dSpot - ringR) < 1.15) jump = true;
      }

      if (dash && p.cool <= 0) {
        p.cool = 1.3;
        s.delay = 0.17;
      }
      if (jump && s.y <= 0.7) s.vy = 9.0;
      s.vy -= 23 * dt;
      s.y = Math.max(0.68, s.y + s.vy * dt);
      if (s.y <= 0.68) s.vy = 0;

      const len = Math.max(1, Math.hypot(h, v));
      const spd = s.delay > 0 ? 10.4 : 6.2;
      s.x = clamp(s.x + (h / len) * spd * dt, 9.2);
      s.z = clamp(s.z - (v / len) * spd * dt, 7.5);
      if (h || v) s.angle = Math.atan2(h, -v);

      if (shove && s.clock <= 0) {
        s.clock = 0.9;
        for (const q of players) {
          if (q === p) continue;
          const dx = q.sim.x - s.x,
            dz = q.sim.z - s.z,
            d = Math.hypot(dx, dz);
          if (d < 1.8 && d > 0.01) {
            q.sim.x = clamp(q.sim.x + (dx / d) * 1.8, 9.2);
            q.sim.z = clamp(q.sim.z + (dz / d) * 1.8, 7.5);
            fx({ x: q.sim.x, y: q.sim.y, z: q.sim.z }, 0xffc900);
          }
        }
      }

      if (t >= 1.5 && s.guard <= 0) {
        for (const sp of spots) {
          const dSpot = Math.hypot(s.x - sp.x, s.z - sp.z);
          const directHit = wavePhase > 0.72 && wavePhase < 0.78 && dSpot < 2.2;
          const ringHit =
            ringR > 0.8 && Math.abs(dSpot - ringR) < 0.55 && s.y < 1.3;
          if (directHit || ringHit) {
            s.hp--;
            s.guard = 1.25;
            fx({ x: s.x, y: s.y, z: s.z }, 0xff4400);
            break;
          }
        }
      }
      p.face = s.angle;
      p.metric = -s.hp * 100 - t;
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  if (game === "grapple") {
    const wind = Math.sin(t * 1.45 + seed) * 1.65;
    for (const p of players) {
      const s = p.sim;
      if (p.finishTime) continue;
      s.delay -= dt;
      s.clock -= dt;
      s.guard -= dt;
      p.cool -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let jump = p.taps.has("Space");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");
      let shove = p.taps.has("KeyF");

      const seg = Math.floor(-s.z / 3);
      const grounded = !s.fall && s.vy === 0 && s.y === 0.68 && bridgeSolid(seed, s.x, s.z);
      if (p.bot) {
        v = 1;
        const curGap = bridgeGap(seed, seg);
        const nextGap = bridgeGap(seed, seg + 1);
        const remaining = (seg+1)*3 + s.z;
        const toAxe = Math.ceil(-s.z/18)*18+s.z;
        const needsJump = remaining < 1.3 && nextGap && !bridgeSolid(seed,s.x,s.z-1.4);
        if (needsJump || (seg >= 4 && toAxe > 2.2 && toAxe < 2.65)) jump = true;
        const activeGap = s.y > 0.7 || jump ? bridgeGap(seed, Math.floor((-s.z+2.6)/3)) : curGap || nextGap;
        const goalX =
          activeGap === 1
            ? 1.75
            : activeGap === 2
              ? -1.75
              : activeGap === 3
                ? (p.id % 2 ? 1.9 : -1.9)
                : Math.sin(p.id + t) * 0.7;
        h = clamp((goalX - s.x) * 2.4, 1);
        if ((bridgeFeature(seg+1) === "beam" && remaining < 1.2) ||
            bridgeFeature(seg) === "beam" && remaining > 1.5) jump = true;
      }

      if (dash && !s.fall && p.cool <= 0) {
        p.cool = 1.4;
        s.delay = 0.17;
      }
      if (grounded && bridgeFeature(seg) === "boost" && Math.abs(s.x) < 1.25)
        s.delay = Math.max(s.delay, 0.38);
      if (jump && grounded) s.vy = 9.0;
      s.vy -= 24 * dt;
      s.y += s.vy * dt;

      const spd = s.delay > 0 ? 10.8 : 6.9;
      s.x += (h * 5.8 + (seg >= 2 ? wind : 0)) * dt;
      if (!s.fall) s.z = Math.min(4.5, s.z - v * spd * dt);
      const nextSeg = Math.floor(-s.z / 3);
      if (bridgeFeature(nextSeg) === "beam" && s.y < 1.5 && s.y >= 0.67 &&
          Math.abs(s.z + nextSeg*3 + 1.5) < 0.36) {
        s.z = -nextSeg*3 - 1.5 + (v >= 0 ? 0.37 : -0.37);
        s.delay = 0;
      }
      if (h || v) s.angle = Math.atan2(h, -v);

      if (shove && !s.fall && s.clock <= 0 && t > 1.0) {
        s.clock = 0.85;
        for (const q of players) {
          if (q === p) continue;
          const dx = q.sim.x - s.x,
            dz = q.sim.z - s.z,
            d = Math.hypot(dx, dz);
          if (d < 1.75 && d > 0.01) {
            q.sim.x += (dx / d) * 1.55;
            fx({ x: q.sim.x, y: q.sim.y, z: q.sim.z }, 0xffc900);
          }
        }
      }

      const pIdx = Math.round(-s.z / 18);
      if (pIdx >= 1 && pIdx <= 9 && Math.abs(-s.z - pIdx * 18) < 0.75) {
        const px = pendulumX(seed, pIdx, t);
        if (!s.fall && s.guard <= 0 && Math.abs(s.x - px) < 0.92 && s.y < 2.2) {
          s.x += (s.x >= px ? 1 : -1) * 2.0;
          fx({ x: s.x, y: s.y, z: s.z }, 0xff4400);
        }
      }

      if (!s.fall && s.y <= 0.68) {
        if (bridgeSolid(seed, s.x, s.z)) {
          s.y = 0.68;
          s.vy = 0;
        } else s.fall = true;
      }
      if (s.y < -3.5) {
        s.hp--;
        fx({ x: s.x, y: -2, z: s.z }, 0xff4400);
        if (s.hp > 0) {
          // Respawn cleanly 2 segments back on safe ground
          s.z = Math.min(2, s.z + 6);
          s.x = bridgePlanks(seed, Math.floor(-s.z / 3))[0][0];
          s.fall = false;
          s.delay = 0;
          s.y = 1.4;
          s.vy = 0;
          s.guard = 1.2;
        }
      }
      if (!s.fall && -s.z >= 165) {
        p.finishTime = t;
        fx({ x: s.x, y: 1.5, z: s.z }, 0x33ffee);
      }
      p.face = s.angle;
      p.metric = p.finishTime || 100 + Math.max(0, 165 + s.z);
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  // Resolve stances before hits so a same-tick parry works in either player order.
  const attacks: P[] = [];
  const { up: spikesUp } = gladiatorSpikes(t);
  for (const p of players) {
    const s = p.sim;
    s.guard -= dt;
    s.delay -= dt;
    s.charge -= dt;
    s.clock -= dt;
    s.origin -= dt;
    s.progress = Math.max(0, s.progress - dt);
    p.stun -= dt;
    p.cool -= dt;
    let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
    let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
    let slash = p.taps.has("KeyF");
    let parry = p.taps.has("Space");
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
        h = q.sim.x - s.x;
        v = -(q.sim.z - s.z);
        const d = Math.hypot(h, v);
        slash = d < 2.15 && Math.random() < 0.07;
        parry = d < 2.4 && Math.random() < 0.04;
        dash = d > 2.6 && d < 5 && Math.random() < 0.02;
      }
    }

    if (parry && s.progress <= 0 && s.clock <= 0 && p.stun <= 0) {
      s.charge = 0.38;
      s.clock = 1.25;
    }
    if (dash && p.cool <= 0 && p.stun <= 0) {
      p.cool = 1.25;
      s.origin = 0.17;
    }

    const len = Math.max(1, Math.hypot(h, v));
    const spd = p.stun > 0 ? 0.5 : s.charge > 0 ? 2.6 : s.origin > 0 ? 10.8 : 6.1;
    // Keep vertical velocity at zero so an impact cannot trigger jump audio.
    const recoilZ = s.levels[0] ?? 0;
    s.x += ((h / len) * spd + s.vx) * dt;
    s.z += (-(v / len) * spd + recoilZ) * dt;
    s.vx *= 0.88;
    s.levels[0] = recoilZ * 0.88;
    const r = Math.hypot(s.x, s.z);
    if (r > 7.8) {
      s.x = (s.x / r) * 7.8;
      s.z = (s.z / r) * 7.8;
    }
    if ((h || v) && p.stun <= 0 && !s.progress) s.angle = Math.atan2(h, -v);
    if (t > 0.8 && slash && s.delay <= 0 && p.stun <= 0 && s.charge <= 0) {
      s.delay = 0.48;
      s.progress = sword.duration;
      attacks.push(p);
    }

    if (t >= 1.5 && spikesUp && r > 4.6 && r < 6.4 && s.guard <= 0) {
      s.hp--;
      s.guard = 1.15;
      fx({ x: s.x, y: 0.7, z: s.z }, 0xff4400);
    }
    p.face = s.angle;
  }
  for (const p of attacks) {
    const s = p.sim;
    if (s.hp <= 0 || p.stun > 0) continue;
    for (const q of players) {
      const target = q.sim;
      if (q === p || target.hp <= 0) continue;
      const dx = target.x - s.x, dz = target.z - s.z;
      const d = Math.hypot(dx, dz);
      if (d > sword.reach || d < 0.001 ||
          dx * Math.sin(s.angle) + dz * Math.cos(s.angle) < d * Math.cos(sword.halfArc)) continue;
      if (target.charge > 0) {
        p.stun = 0.95;
        s.progress = 0;
        s.vx = -dx / d * 10;
        s.levels[0] = -dz / d * 10;
        target.clock = 1.25 + sword.flash;
        target.delay = 0;
        fx({ x: target.x, y: 1.2, z: target.z }, 0x33ffee);
        break;
      }
      if (target.guard > 0) continue;
      target.hp--;
      target.guard = 0.95;
      target.vx = dx / d * 12;
      target.levels[0] = dz / d * 12;
      s.points++;
      fx({ x: target.x, y: 1.1, z: target.z }, 0xff4400);
    }
  }
  for (const p of players) p.metric = -p.sim.hp * 100 - p.sim.points;
  return players.filter((p) => p.sim.hp <= 0);
}
