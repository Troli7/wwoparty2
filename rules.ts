import { events, duration } from "./events";
export const rules = {
  ...events,
  beacon: [
    "Ostatnie światło",
    "Utrzymaj się w ruchomym kręgu latarni. Poza światłem tracisz ciepło, w środku powoli je odzyskujesz. Przy zerze odpadasz. Przeżyj najdłużej, a przy końcu czasu zachowaj najwięcej ciepła.",
  ],
  pulse: [
    "Echo głębin",
    "Przeskakuj miedziane fale rozchodzące się od rozbłysków. Każde trafienie odbiera jedno z trzech żyć. Przetrwaj do końca z największą liczbą żyć.",
  ],
  vault: [
    "Pęknięta krypta",
    "Biegnij na turkusowe płyty ze złotymi rombami. Czerwone płyty spadają, gdy znika pasek czasu. Bezpieczna strefa przenosi się po każdym zawaleniu. Trzecia wpadka eliminuje.",
  ],
  castle: [
    "Oblężenie",
    "Unikaj czerwonych pól. Każde trafienie zabiera jedno z trzech żyć. Shift pozwala zrobić unik. Przetrwaj jak najdłużej!",
  ],
  mill: [
    "Tartak",
    "Zbieraj złote koła i przeskakuj ostrza spacją. Trafienie odbiera jedno koło. Wygrywa największa zdobycz.",
  ],
  beach: [
    "Gorący ładunek",
    "Dotknij rywala, by oddać bombę. Przekazanie nie resetuje zapalnika. Gdy licznik nad głową spadnie do zera, nosiciel odpada. Użyj zielonych portali, piętrowych podestów (Spacja — skok) i osłon. Zostań ostatni na wyspie.",
  ],
  ice: [
    "Ostatnia kra",
    "Wypchnij rywali z kurczącego się lodu. Użyj ciosu lub szarży i zostań na krze do końca.",
  ],
  lava: [
    "Stalowy sprint",
    "Biegniesz automatycznie. Przeskakuj belki, omijaj podwójne blokady i łap turkusowe przyspieszenia. Pierwszy na mecie wygrywa.",
  ],
};
export type Game = keyof typeof rules;
export type Phase =
  | "lobby"
  | "council"
  | "intro"
  | "countdown"
  | "play"
  | "results"
  | "awards"
  | "final";
export const seconds = {
  ...duration,
  castle: 46,
  mill: 45,
  beach: 110,
  ice: 48,
  lava: 48,
  beacon: 48,
  pulse: 48,
  vault: 48,
};
export const finish = 204;
export const track = Array.from({ length: 31 }, (_, i) => ({
  x: 9 + i * 6.35,
  second:
    i % 4 === 1 && i > 8
      ? [0, 1, -1, 0, -1, 1, 1, 0, -1, 1, 0, -1, 0, 1][i % 14] === 0
        ? 2.4
        : 0
      : null,
  lane: [0, 1, -1, 0, -1, 1, 1, 0, -1, 1, 0, -1, 0, 1][i % 14] * 2.4,
  kind: i % 4 === 0 || i % 4 === 3 ? "bar" : i % 4 === 1 ? "crate" : "boost",
}));
export const raceSpeed = 7.1;
export const gates = [
  { x: -3.35, z: 2.55 },
  { x: 3.35, z: -2.55 },
];

// Preserve existing deck numbers when new event modules are registered.
const additions: Game[] = ["death_chairs", "liars_court", "echo_hunt"];
export const games = (Object.keys(rules) as Game[])
  .filter(g => g !== "supper" && !additions.includes(g))
  .concat(additions);
export const hats = [
  "Kaptur",
  "Korona",
  "Rogi",
  "Cylinder",
  "Uszy lisa",
  "Kapelusz maga",
  "Hełm straży",
  "Górnik",
  "Trójgraniasty",
  "Kowboj",
  "Kapitan",
  "Baretka",
  "Samuraj",
  "Uszy królika",
  "Nimb",
  "Dyniowy hełm",
];
export const sawAngle = (t: number) => t * 2.15 + t * t * 0.062;
export function cog(index: number) {
  const a = index * 2.39,
    r = 3.5 + (index % 5) * 0.94;
  return { x: 1.28 * r * Math.sin(a), z: 0.89 * r * Math.cos(a) };
}
export const sawX = (t: number) => 3.6 * Math.sin(t * 1.55);
export const scale = 1.4;
export const field = 6.4 * scale;
export const pillars = [
  [0, 0],
  [-4, 0],
  [4, 0],
  [0, 4.7],
  [0, -4.7],
];
export const beachDecks = [
  { x: -3.8, z: -3.2, rampDir: 1 },
  { x: 3.8, z: 3.2, rampDir: -1 },
] as const;
export const scarves = [
  "Skóra",
  "Karmazyn",
  "Morski",
  "Bursztyn",
  "Ametyst",
  "Kość",
];
export function light(t: number, space = 1) {
  const a = t * 0.68 + 0.008 * t * t;
  return {
    x: 5.7 * space * Math.sin(a),
    z: 5.1 * space * Math.sin(a * 1.55),
    r: Math.max(1.35, 2.85 - 0.032 * t),
  };
}
export function ripple(t: number) {
  const n = Math.floor(t / 1.32),
    a = n * 2.4;
  return {
    x: 4.3 * Math.sin(a),
    z: 4.3 * Math.cos(a),
    r: ((t % 1.32) - 0.34) * (14.5 + t * 0.18),
  };
}
export function crypt(t: number, seed = 0) {
  let n = 0,
    limit = 2.45;
  while (t >= limit + 0.55) {
    t -= limit + 0.55;
    n++;
    limit = Math.max(1.35, 2.45 - n * 0.084);
  }
  const cells = [
    [0, 2],
    [2, 1],
    [1, -2],
    [-2, -1],
    [-1, 2],
    [2, 0],
    [0, -2],
    [-2, 1],
    [1, 1],
    [2, -2],
    [-1, -1],
    [-2, 2],
    [1, 0],
    [-1, -2],
    [-2, 0],
    [1, 2],
    [2, -1],
    [-2, 1],
  ];
  const [x, z] = cells[(n + seed) % cells.length];
  return {
    x: x * 2.2,
    z: z * 2.2,
    n,
    drop: t >= limit,
    remaining: Math.max(0, 1 - t / limit),
    fall: Math.max(0, t - limit),
    limit,
  };
}
export function safe(x: number, z: number, c: ReturnType<typeof crypt>) {
  return Math.abs(x - c.x) < 2.2 && Math.abs(z - c.z) < 2.2;
}
export function fuseTime(count: number) {
  return count === 2 ? 21 : count === 3 ? 15 : 10;
}
export const suits = [
  "Wędrowiec",
  "Gwardzista",
  "Korsarz",
  "Alchemik",
  "Rycerz",
  "Łowca",
  "Admirał",
];
export const packs = [
  "Plecak",
  "Bez dodatku",
  "Peleryna",
  "Skrzydła kruka",
  "Białe skrzydła",
  "Kołczan",
  "Butla parowa",
  "Lutnia",
];
export const playerColors: [string, number][] = [
  ["Domyślny", -1],
  ["Błękitny", 0x197acc],
  ["Szkarłatny", 0xc52724],
  ["Szmaragdowy", 0x538632],
  ["Złoty", 0xe89a20],
  ["Ametystowy", 0xa05ace],
  ["Turkusowy", 0x24adad],
  ["Malinowy", 0xd66a89],
  ["Kość słoniowa", 0xe9dfca],
  ["Obsydian", 0x2f3545],
  ["Ognisty", 0xf25c19],
  ["Limonkowy", 0x80d926],
  ["Granatowy", 0x2842b8],
];
export const defaultSlotColors = [
  0x197acc, 0xc52724, 0x538632, 0xe89a20, 0xa05ace, 0x24adad, 0xd66a89,
  0xe9dfca, 0x80d926, 0xf25c19,
];
export function resolveColor(slotId: number, pick = 0) {
  const entry = playerColors[pick];
  if (entry && entry[1] >= 0) return entry[1];
  return defaultSlotColors[((slotId % defaultSlotColors.length) + defaultSlotColors.length) % defaultSlotColors.length];
}
export const trails = [
  "Brak",
  "Iskry",
  "Płatki śniegu",
  "Złoty pył",
  "Fioletowy dym",
  "Płomienie",
  "Konfetti",
];
export const victories = [
  "Skoki radości",
  "Taniec",
  "Salto",
  "Siłacz",
  "Wirujący bąk",
  "Ukłon mistrza",
  "Okrzyk bojowy",
];
export const springs = [
  [-5, -5.7],
  [5, -5.7],
  [-4.5, 5],
  [4.5, 5],
];
export const lobbyRadius = 12.5;
export function tokenAt(i: number) {
  const a = i * 2.39,
    r = 5.5 + (i % 4);
  return { x: r * Math.sin(a), z: r * Math.cos(a) };
}
