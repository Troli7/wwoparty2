import type { Driver } from "./simulation";
import { board, roll } from "./festival";

export const fppRules = {
  driftshaft: [
    "FPP · Szyb 9",
    "Pędzisz wagonikiem. Wybierz wolny tor, przeskocz niską belkę albo schyl się pod kratą. Złote kryształy dają 3 dodatkowe punkty. Zderzenie hamuje wagonik.",
  ],
  sunflight: [
    "FPP · Ponad chmurami",
    "Przeprowadź szybowiec przez świetlne obręcze. Przelot daje 2 pkt, sam środek 5. Użyj hamulca, żeby precyzyjniej ustawić lot.",
  ],
  fireflies: [
    "FPP · Nocny jarmark",
    "Strącaj ruchome lampiony. Turkusowy daje 2 pkt, złoty 5, czerwony z krzyżem odbiera 4. Po sześciu strzałach następuje przeładowanie.",
  ],
  sanctum: [
    "FPP · Rabusie świątyni",
    "Zbieraj fioletowe relikty i odnoś je do złotego ołtarza na środku. Każda dostawa daje kwadrat liczby reliktów. Uniesiesz trzy. Dotknij zrywem rywala, by ukraść jeden.",
  ],
  ronin: [
    "FPP · Strażnik bramy nocy",
    "Odbijaj pociski tarczą. Wybierz stronę i wciśnij blok tuż przed uderzeniem. Idealna kontra daje 5 pkt, zwykła 2. Seria pięciu odbić daje premię.",
  ],
} as const;
export type Fpp = keyof typeof fppRules;
export const isFpp = (id: string): id is Fpp => Object.hasOwn(fppRules, id);
export const fppTimes = {
  driftshaft: 58,
  sunflight: 55,
  fireflies: 50,
  sanctum: 65,
  ronin: 52,
};
export const fppTips = {
  driftshaft:
    "Betonowe zapory omijaj bokiem. Do skoku i schylenia używaj krótkich naciśnięć.",
  sunflight:
    "Sterowanie ma bezwładność. Zacznij kontrować przed środkiem obręczy.",
  fireflies:
    "Kliknij, aby przejąć mysz. Możesz też celować klawiaturą. Przytrzymaj strzał, by strzelać seriami.",
  sanctum:
    "Kliknij, aby obracać kamerę myszą. Strzałka wskazuje ołtarz. Po kradzieży masz chwilową ochronę.",
  ronin:
    "Trzymaj A lub D dla bocznych ataków. Puść oba, by bronić środka. Blok trwa 0,32 s.",
};
export const fppControls: Record<Fpp, [string, string][]> = {
  driftshaft: [
    ["A / D", "Zmień tor"],
    ["Spacja", "Skok"],
    ["Shift", "Schyl się"],
  ],
  sunflight: [
    ["A / D", "Skręt"],
    ["W / S", "Góra / dół"],
    ["Spacja", "Hamulec"],
  ],
  fireflies: [
    ["Mysz / WASD", "Celuj"],
    ["LPM", "Strzał"],
  ],
  sanctum: [
    ["WASD", "Bieg"],
    ["Mysz / Q E", "Obrót"],
    ["Shift", "Zryw"],
  ],
  ronin: [
    ["A / D", "Lewa / prawa"],
    ["Spacja / LPM", "Blok"],
  ],
};
const limit = (x: number, max: number) => Math.max(-max, Math.min(max, x));
const dt = 1 / 60;
type Pilot = Driver["sim"];
export function spawnFpp(g: Fpp, s: Pilot, i: number, n: number) {
  if (g === "sanctum") {
    s.angle = (i * 2 * Math.PI) / n;
    s.x = -8 * Math.sin(s.angle);
    s.z = 8 * Math.cos(s.angle);
  }
  if (g === "fireflies") s.hp = 6;
  if (g === "sunflight") s.y = 6;
}
export function railGate(seed: number, i: number) {
  const lane = Math.floor(3 * roll(seed, i)) - 1;
  return {
    lane,
    kind: i < 3 ? i : Math.floor(3 * roll(seed, 300 + i)),
    distance: 32 + i * 22,
  };
}
export function hoop(seed: number, i: number) {
  return {
    x: (roll(seed, i) - 0.5) * 12,
    y: 3 + roll(seed, i + 200) * 6,
    distance: 36 + i * 21,
  };
}
export function lantern(seed: number, i: number, t: number) {
  const wave = Math.floor(t / 4);
  const phase = roll(seed, i + 120) * 6.28;
  return {
    x: ((i % 4) - 1.5) * 4.3 + 1.6 * Math.sin(phase + t * (1.1 + t * 0.024)),
    y: 1.75 + Math.floor(i / 4) * 3.2 + Math.cos(phase + t * 1.6) * 1.12,
    z: -12 - (i % 3),
    value:
      (i + wave + seed) % 8 === 0 ? 5 : (i + wave + seed) % 4 === 1 ? -4 : 2,
  };
}
export function relic(seed: number, i: number) {
  const a = (i * Math.PI) / 5 + roll(seed, 10) * 0.6,
    r = 4.4 + roll(seed, i) * 3.1;
  return { x: r * Math.sin(a), z: r * Math.cos(a) };
}
export function volley(seed: number, i: number) {
  return {
    time: 2.4 + i * 1.48 - 0.009 * i * i + roll(seed, i) * 0.18,
    side: Math.floor(3 * roll(seed, 100 + i)) - 1,
  };
}
export function simulateFpp<P extends Driver>(
  game: Fpp,
  players: P[],
  t: number,
  seed: number,
  field: ReturnType<typeof board>,
  fx: (pos: Pilot, c: number) => void,
): P[] {
  if (game === "sanctum" && !field.tiles.length)
    field.tiles = Array(10).fill(0);
  for (const p of players) {
    const s = p.sim,
      key = (a: string, b: string) => Number(p.keys.has(a) || p.keys.has(b));
    const dx = key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft");
    const up = key("KeyW", "ArrowUp") - key("KeyS", "ArrowDown");
    const tap = (k: string) => p.taps.has(k);
    const bot = p.bot,
      skill = roll(seed, s.slot + 843);
    s.clock = Math.max(0, s.clock - dt);
    s.delay = Math.max(0, s.delay - dt);
    s.guard = Math.max(0, s.guard - dt);
    p.cool = Math.max(0, p.cool - dt);
    const score = (n: number) => {
      s.points = Math.max(0, s.points + n);
      s.origin = n;
      s.guard = 0.42;
    };
    if (game === "driftshaft") {
      const gate = railGate(seed, s.progress),
        d = gate.distance + s.z;
      const speed = (11 + t * 0.105) * (s.delay > 0 ? 0.48 : 1);
      const smart =
        roll(seed, s.slot * 400 + s.progress + 800) < 0.56 + skill * 0.21;
      if (bot && d < 16) s.angle = smart ? gate.lane : 0;
      if (!bot)
        s.angle = limit(
          s.angle +
            Number(tap("KeyD") || tap("ArrowRight")) -
            Number(tap("KeyA") || tap("ArrowLeft")),
          1,
        );
      s.x += limit(s.angle * 2.7 - s.x, dt * 9);
      if (!s.clock && !s.charge) {
        const react = bot && smart && d < speed * 0.39 && d > 0;
        if (bot ? react && gate.kind === 1 : tap("Space")) s.clock = 0.8;
        else if (
          bot ? react && gate.kind === 2 : tap("ShiftLeft") || tap("ShiftRight")
        )
          s.charge = 0.78;
      }
      s.charge = Math.max(0, s.charge - dt);
      s.y =
        0.68 +
        Math.sin((s.clock * Math.PI) / 0.8) * 1.45 -
        (s.charge > 0 ? 0.72 : 0);
      s.z -= speed * dt;
      if (-s.z >= gate.distance) {
        const aligned = Math.abs(s.x - gate.lane * 2.7) < 1;
        const pass =
          gate.kind === 0
            ? aligned
            : gate.kind === 1
              ? s.y > 1.45
              : s.charge > 0;
        score(pass ? (aligned ? 5 : 2) : -1);
        if (!pass) s.delay = 1.2;
        s.progress++;
      }
    } else if (game === "sunflight") {
      const ring = hoop(seed, s.progress);
      const err = 2.3 - skill * 0.88;
      const steer = (delta: number, i: number) =>
        limit(
          (delta +
            err * (roll(seed, i + s.progress * 100 + s.slot) - 0.5) * 2) *
            1.6,
          1,
        );
      const brake = !bot && p.keys.has("Space");
      const drag = brake ? 0.22 : 0.09;
      s.vx +=
        ((bot ? steer(ring.x - s.x, 50) : dx) * (brake ? 3 : 11.6) - s.vx) * drag;
      s.vy +=
        ((bot ? steer(ring.y - s.y, 70) : up) * (brake ? 3 : 7) - s.vy) * drag;
      s.x = limit(s.x + s.vx * dt, 8);
      s.y = 6 + limit(s.y - 6 + s.vy * dt, 4.7);
      s.z -= (12 + t * 0.115) * dt;
      if (-s.z >= ring.distance) {
        const r = Math.hypot(s.x - ring.x, s.y - ring.y);
        score(r < 0.74 ? 5 : r < 2.1 ? 2 : 0);
        s.progress++;
      }
    } else if (game === "fireflies") {
      const goal = lantern(seed, s.progress % 8, t);
      s.angle = limit(
        bot ? Math.atan2(goal.x, -goal.z) : s.angle + p.aim + dx * dt * 1.12,
        0.84,
      );
      s.vy = limit(
        bot
          ? Math.atan2(goal.y - 2, Math.hypot(goal.x, goal.z))
          : s.vy + (p.pitch ?? 0) + up * dt * 0.87,
        0.57,
      );
      if (!s.hp && !s.delay) s.hp = 6;
      if (!s.delay && (bot || tap("KeyF") || p.keys.has("KeyF"))) {
        s.delay = --s.hp === 0 ? 1.55 : bot ? 0.94 - skill * 0.32 : 0.28;
        s.clock = 0.16;
        s.progress++;
        const rayX = Math.sin(s.angle) * Math.cos(s.vy),
          rayY = Math.sin(s.vy),
          rayZ = -Math.cos(s.angle) * Math.cos(s.vy);
        let nearest = Infinity,
          hit = -1,
          value = 0;
        for (let i = 0; i < 8; i++) {
          if ((s.levels[i] ?? 0) > t) continue;
          const l = lantern(seed, i, t);
          const along = l.x * rayX + (l.y - 2) * rayY + l.z * rayZ;
          const radiusSq = 0.86 ** 2;
          const missSq = l.x ** 2 + (l.y - 2) ** 2 + l.z ** 2 - along ** 2;
          if (along <= 0 || missSq > radiusSq) continue;
          const depth = along - Math.sqrt(radiusSq - missSq);
          if (depth < nearest) {
            nearest = depth;
            hit = i;
            value = l.value;
          }
        }
        if (
          hit >= 0 &&
          (!bot || roll(seed, s.slot * 250 + s.progress) > 0.28)
        ) {
          s.levels[hit] = t + 1.35;
          score(value);
        }
      }
    } else if (game === "ronin") {
      const v = volley(seed, s.progress),
        remain = v.time - t;
      const reaction =
        roll(seed, 500 + s.slot * 120 + s.progress) * (0.63 - skill * 0.17);
      s.angle = bot ? v.side : dx;
      if (
        !s.delay &&
        (bot ? remain < reaction && remain > 0 : tap("Space") || tap("KeyF"))
      ) {
        s.clock = 0.32;
        s.delay = 0.57;
      }
      if (remain <= 0) {
        if (s.clock > 0 && s.angle === v.side) {
          s.charge++;
          score((s.clock > 0.2 ? 5 : 2) + (s.charge % 5 === 0 ? 5 : 0));
        } else {
          s.charge = 0;
          score(0);
        }
        s.progress++;
      }
    } else {
      let x = dx,
        z = up;
      if (bot) {
        let best = Infinity,
          tx = 0,
          tz = 0;
        if (s.charge < 3 && t < 62)
          field.tiles.forEach((until, i) => {
            const a = relic(seed, i),
              dist = Math.hypot(s.x - a.x, s.z - a.z);
            if (until <= t && dist < best) {
              best = dist;
              tx = a.x;
              tz = a.z;
            }
          });
        s.angle = Math.atan2(tx - s.x, s.z - tz);
        x = 0;
        z = 1;
      } else
        s.angle +=
          p.aim +
          (Number(p.keys.has("KeyE")) - Number(p.keys.has("KeyQ"))) * dt * 2.65;
      if (
        !p.cool &&
        (bot ? s.charge === 3 : tap("ShiftLeft") || tap("ShiftRight"))
      ) {
        s.delay = 0.23;
        p.cool = 2.7;
      }
      const speed =
        ((s.delay ? 13 : 4.7 - s.charge * 0.32) * dt) /
        Math.max(1, Math.hypot(x, z));
      const a = Math.sin(s.angle),
        b = Math.cos(s.angle);
      s.x = limit(s.x + (x * b + z * a) * speed, 9);
      s.z = limit(s.z + (x * a - z * b) * speed, 9);
      p.face = Math.PI - s.angle;
      if (s.delay && s.charge < 3 && !s.clock) {
        const victim = players.find(
          (q) =>
            q !== p &&
            q.sim.charge > 0 &&
            !q.sim.clock &&
            Math.hypot(q.sim.x - s.x, q.sim.z - s.z) < 1.45,
        );
        if (victim) {
          victim.sim.charge--;
          s.charge++;
          victim.sim.clock = 1.8;
          s.clock = 0.5;
          fx(s, 0xcf69ff);
        }
      }
      field.tiles.forEach((until, i) => {
        const r = relic(seed, i);
        if (
          s.charge < 3 &&
          until <= t &&
          Math.hypot(s.x - r.x, s.z - r.z) < 0.98
        ) {
          field.tiles[i] = t + 5;
          s.charge++;
          fx(s, 0x985aff);
        }
      });
      if (s.charge && Math.hypot(s.x, s.z) < 1.65) {
        score(s.charge ** 2);
        s.charge = 0;
        fx(s, 0xffcb49);
      }
    }
    p.aim = 0;
    p.pitch = 0;
    p.metric = -s.points;
  }
  return [];
}
