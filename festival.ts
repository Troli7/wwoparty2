export const festival = {
  ink: [
    "Wojna barw",
    "Maluj bruk, przebiegając po nim. Przejmuj także pola rywali. Liczy się kolor każdego pola w chwili zakończenia rundy.",
  ],
  mine: [
    "Kopalnia bursztynu",
    "Zbieraj kryształy i wracaj na środkową wagę, aby je sprzedać. Ciężki worek spowalnia. Wygrywa największy utarg.",
  ],
  ski: [
    "Biały wąwóz",
    "Zjedź między chorągwiami. Każda ominięta bramka odbiera serce. Masz cztery serca. Przeżyj i przejedź jak najwięcej bramek.",
  ],
  lunar: [
    "Miękkie lądowanie",
    "Posadź lądownik na złotym lądowisku z małą prędkością pionową i poziomą. Ląduj jak najwięcej razy, zanim skończy się czas.",
  ],
  bow: [
    "Królewski łuk",
    "Trafiaj w ruchomą tarczę. Podnieś lub opuść łuk i dobierz siłę strzału. Środek daje 3 punkty, krawędź 1.",
  ],
  forge: [
    "Kuźnia rytmu",
    "Gdy rozgrzana sztabka trafi w złotą linię, wciśnij klawisz jej toru. Idealne uderzenia dają więcej punktów, błędy zrywają serię.",
  ],
  curl: [
    "Lodowy ślizg",
    "Wyceluj kamień i dobierz siłę. Po każdym ślizgu punkty dostaje każdy kamień w tarczy. Wybijaj rywali. Liczy się suma z sześciu prób.",
  ],
  shield: [
    "Strażnik bramy",
    "Odbijaj kulę ruchomą tarczą i rozbijaj cegły. Strata kuli kosztuje życie. Zostań ostatnim obrońcą lub zniszcz najwięcej cegieł.",
  ],
  echo: [
    "Runy pamięci",
    "Zapamiętaj kolejność błysków. Po sygnale powtórz ją klawiszami. Każda poprawna runa daje punkt, pomyłka kończy próbę.",
  ],
  watch: [
    "Czerwony patrol",
    "Przemknij przez dziedziniec. Stój nieruchomo, gdy strażnik patrzy. Dotrzyj do końca, zawróć i pokonaj jak najwięcej odcinków.",
  ],
};
export type Festival = keyof typeof festival;
export const isFest = (g: string): g is Festival => Object.hasOwn(festival, g);
export const festTimes = {
  ink: 45,
  mine: 52,
  ski: 48,
  lunar: 55,
  bow: 48,
  forge: 46,
  curl: 48,
  shield: 55,
  echo: 54,
  watch: 48,
};
export const festControls: Record<Festival, [string, string][]> = {
  ink: [
    ["WASD", "Bieg"],
    ["Spacja", "Rozprysk"],
  ],
  mine: [
    ["WASD", "Bieg"],
    ["LPM", "Kradzież"],
  ],
  ski: [
    ["A / D", "Skręt"],
    ["S", "Kantowanie"],
  ],
  lunar: [
    ["A / D", "Silniki boczne"],
    ["W", "Ciąg"],
  ],
  bow: [
    ["W / S", "Kąt"],
    ["Spacja", "Przytrzymaj i puść"],
  ],
  forge: [["A S D F", "Uderz w tor"]],
  curl: [
    ["A / D", "Kierunek"],
    ["Spacja", "Przytrzymaj i puść"],
  ],
  shield: [
    ["A / D", "Tarcza"],
    ["Spacja", "Poszerzenie"],
  ],
  echo: [["A S D F", "Powtórz wzór"]],
  watch: [
    ["W / S", "Bieg"],
    ["Shift", "Sprint"],
  ],
};
export const festTips = {
  ink: "Rozprysk przejmuje także sąsiednie pola. Odnawia się co 3 sekundy.",
  mine: "Podejdź do rywala i naciśnij LPM, by zabrać jeden kryształ. Worek mieści pięć sztuk.",
  ski: "Omijaj skały na stoku i spychaj rywali ciałem! Bramki szybko się zwężają, a zjazd przyspiesza.",
  lunar:
    "Zielone wskazania prędkości oznaczają bezpieczne podejście. Uważaj na zapas paliwa.",
  bow: "Na żółtym pasku sprawdzisz naciąg. Obserwuj lot strzały i celuj z wyprzedzeniem.",
  forge:
    "Tory od lewej to A, S, D, F. Graj w rytm przesuwających się znaczników.",
  curl: "Masz 4 sekundy na rzut. Siła rośnie i maleje. Przy pełnym naciągu kamień przejedzie za daleko.",
  shield:
    "Trafienie przy brzegu tarczy zmienia kierunek. Poszerzenie działa przez 1,4 sekundy.",
  echo: "Cztery kamienie od lewej to A, S, D, F. Nie wciskaj klawiszy podczas pokazu.",
  watch:
    "Złote światło ostrzega przed czerwonym. Użyj LPM, by pchnąć rywala tuż przed czerwonym światłem!",
};
export function roll(seed: number, n: number) {
  let a = Math.imul(n + 71, 0x45d9f3b) ^ Math.imul(seed + 101, 0x27d4eb2d);
  a = Math.imul(a ^ (a >>> 16), 0x7feb352d);
  return ((a ^ (a >>> 15)) >>> 0) / 4294967296;
}
export const iceGoal = (seed: number, r: number) => ({
  x: (roll(seed, r) - 0.5) * 6,
  z: -5,
});
export const pad = (seed: number, i: number) => (roll(seed, i + 47) - 0.5) * 13;
export const target = (seed: number, t: number) =>
  4 + 2.55 * Math.sin(seed + t * 1.65) + 0.45 * Math.cos(t * 2.9 + seed);
export const flag = (seed: number, i: number) =>
  5.3 * Math.sin(i * 1.07 + seed) + (roll(seed, i) - 0.5) * 2.2;
export const skiHazard = (seed: number, i: number) => {
  const f = flag(seed, i);
  const side = roll(seed + 33, i) > 0.5 ? 1 : -1;
  return {
    x: Math.max(-6.8, Math.min(6.8, f + side * (2.5 + roll(seed + 9, i) * 2.2))),
    z: -(14 + i * 12 - 5.5),
  };
};
export const descent = (t: number) => 8.4 * t + 0.095 * t * t;
export const rune = (seed: number, n: number) => Math.floor(4 * roll(seed, n));
export const beats = (i: number) => 1.4 + 0.47 * i - 0.0011 * i * i;
export function memory(seed: number, t: number) {
  const r = Math.floor(t / 7.5),
    part = t % 7.5,
    count = 4 + r,
    until = count * 0.42 + 0.3;
  return {
    r,
    part,
    count,
    until,
    active:
      part < until && part % 0.42 < 0.3 && part < count * 0.42
        ? rune(seed, r * 20 + Math.floor(part / 0.42))
        : -1,
  };
}
export function patrol(seed: number, t: number) {
  let n = 0;
  while (true) {
    const green = 0.85 + roll(seed, n) * 1.35,
      stop = 0.75 + roll(seed, 99 + n) * 1.15;
    if (t < green) return 0;
    if (t < green + 0.36) return 1;
    if (t < green + 0.36 + stop) return 2;
    t -= green + 0.36 + stop;
    n++;
  }
}
export function board() {
  return {
    space: 1,
    tiles: [] as number[],
    ore: [] as { x: number; z: number; index: number }[],
  };
}
export function oreAt(seed: number, i: number) {
  const a = roll(seed, i) * 6.283,
    r = 4 + roll(seed, i + 321) * 2.9;
  return { x: r * Math.cos(a) * 1.4, z: r * Math.sin(a), index: i };
}
export const pulsePower = (t: number) => 0.5 - 0.5 * Math.cos(t * 2.85);
export function freshOre(
  seed: number,
  i: number,
  ore: ReturnType<typeof oreAt>[],
) {
  let pick = oreAt(seed, i),
    best = -1;
  for (let j = 0; j < 28; j++) {
    const o = oreAt(seed, i + j * 101);
    const dist = ore.reduce(
      (d, q) => Math.min(d, Math.hypot(o.x - q.x, o.z - q.z)),
      Infinity,
    );
    if (dist > best) {
      pick = o;
      best = dist;
    }
    if (best >= 2) break;
  }
  return pick;
}
export function initBoard(seed: number, g: string, count = 8) {
  const b = board();
  if (g === "ink") b.tiles = Array(160).fill(-1);
  if (g === "mine")
    for (let i = 0; i < Math.max(7, count + 3); i++) b.ore.push(freshOre(seed, i, b.ore));
  return b;
}
