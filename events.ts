import { fppRules, fppControls, fppTips, fppTimes } from "./fpp";
import { festival, festTimes, festTips, festControls, roll } from "./festival";
import {
  chaosRules,
  chaosTimes,
  chaosTips,
  chaosControls,
} from "./chaosGames";
import {
  teamRules,
  teamTimes,
  teamTips,
  teamControls,
} from "./teamGames";
import {
  grandRules,
  grandTimes,
  grandTips,
  grandControls,
} from "./grandGames";
import {
  partyRules,
  partyTimes,
  partyTips,
  partyControls,
} from "./partyGames";
import {
  partyTeamRules,
  partyTeamTimes,
  partyTeamTips,
  partyTeamControls,
} from "./partyTeamGames";
export const events = {
  supper:["Ostatnia Wieczerza","Trzy próby po 45 sekund. Uciekaj przez bramy, utrzymaj się na pękającym stole, a potem zdobądź koronę na szczycie wieży. Liczy się suma punktów z trzech prób."],
  ...festival,
  ...chaosRules,
  ...teamRules,
  ...grandRules,
  ...fppRules,
  ...partyRules,
  ...partyTeamRules,
  traffic: [
    "Godzina szczytu",
    "Przenieś przesyłkę przez sześć pasów ruchu do złotej strefy. Po dostawie zawróć. Wygrywa największa liczba dostaw, potem dystans do celu.",
  ],
  stack: [
    "Krzywa konstrukcja",
    "Spuszczaj skrzynie z suwnicy na własną wieżę. Przesunięty ciężar może zrzucić kilka pięter naraz. Liczy się wysokość na koniec rundy.",
  ],
  depot: [
    "Magazyn 13",
    "Dynamiczna strzelanina zza ramienia! Poruszaj się WSAD, celuj myszą lub Q/E, strzelaj LPM, skacz spacją i rób unik Shiftem. Zbieraj bonusy i wysadzaj beczki!",
  ],
  rally: [
    "Ostatni zakręt",
    "Pokonaj górską trasę. Trzymaj się asfaltu i omijaj zapory. Kontrolowany poślizg ładuje przyspieszenie. Wygrywa pierwszy na mecie.",
  ],
  deep: [
    "Głębia",
    "Pilotuj łódź między skałami i minami. Kadłub wytrzyma dwa uderzenia. Liczy się przebyty dystans. Po trzecim zderzeniu odpadasz.",
  ],
  wings: [
    "Bombardowanie",
    "Strąć rywali nad archipelagiem. Masz cztery życia. Krawędzie mapy przenoszą cię na drugą stronę. Przeżyj, a przy remisie zdobądź więcej trafień.",
  ],
  climb: [
    "Zerwana lina",
    "Wspinaj się po ruchomych pomostach. Pod tobą wzbiera woda, a stare deski znikają. Wygrywa ostatni gracz lub najwyżej zdobyty pomost.",
  ],
};
export type EventId = keyof typeof events;
export const isEvent = (s: string): s is EventId => Object.hasOwn(events, s);
export const guides: Record<EventId, [string, string][]> = {
  supper:[["WASD","Ruch"],["Spacja","Skok"],["LPM","Odepchnij"]],
  ...festControls,
  ...chaosControls,
  ...teamControls,
  ...grandControls,
  ...fppControls,
  ...partyControls,
  ...partyTeamControls,
  traffic: [
    ["WASD", "Bieg"],
    ["Shift", "Zryw"],
  ],
  stack: [
    ["Spacja", "Zrzuć"],
    ["A / D", "Korekta lotu"],
  ],
  depot: [
    ["WASD", "Ruch / Strefowanie"],
    ["Mysz / Q E", "Celowanie"],
    ["LPM", "Strzał"],
    ["Spacja / Shift", "Skok / Unik"],
  ],
  rally: [
    ["A / D", "Skręt"],
    ["Spacja", "Drift"],
    ["S", "Hamulec"],
  ],
  deep: [
    ["W / S", "Ster głębokości"],
    ["Spacja", "Dopalacz"],
  ],
  wings: [
    ["A / D", "Obrót"],
    ["W", "Przyspiesz"],
    ["Spacja", "Ogień"],
    ["Shift", "Unik"],
  ],
  climb: [
    ["A / D", "Ruch"],
    ["Spacja", "Skok"],
  ],
};
export const tips = {
  supper:"Złote przejścia dają premię. Czerwone płyty za chwilę runą. Na schodach przeskakuj ostrza. Upadek kosztuje czas.",
  ...festTips,
  ...chaosTips,
  ...teamTips,
  ...grandTips,
  ...fppTips,
  ...partyTips,
  ...partyTeamTips,
  traffic: "Po uderzeniu wracasz na chodnik. Użyj LPM lub Shift, by zepchnąć rywali pod koła!",
  stack:
    "Lina kołysze się coraz szybciej. Nie czekaj zbyt długo, po 3,2 s chwytak sam puści.",
  depot:
    "Strefuj wokół osłon i celuj myszą (lub Q/E / strzałkami). Zbieraj złote skrzynki z potrójnym strzałem i tarczą!",
  rally:
    "Samochód sam przyspiesza. Puść spację po zakręcie, aby wykorzystać zgromadzony dopalacz.",
  deep: "Łódź zachowuje rozpęd. Po trafieniu masz chwilę ochrony. Przyspieszaj na prostych.",
  wings:
    "Wyprzedzaj cel. Podczas uniku nie możesz strzelać, ale przez moment jesteś odporny na ostrzał.",
  climb:
    "Możesz przenikać przez spód deski. Wyląduj na niej od góry, zanim dogoni cię woda.",
};
export const duration = {
  supper:135,
  ...festTimes,
  ...chaosTimes,
  ...teamTimes,
  ...grandTimes,
  ...fppTimes,
  ...partyTimes,
  ...partyTeamTimes,
  traffic: 52,
  stack: 48,
  depot: 60,
  rally: 62,
  deep: 55,
  wings: 60,
  climb: 50,
};
export const clamp = (n: number, v: number) => Math.max(-v, Math.min(v, n));
export const wrap = (v: number, r: number) =>
  ((((v + r) % (2 * r)) + 2 * r) % (2 * r)) - r;
export const road = (s: number) =>
  5 * Math.sin(s * 0.046) + 2.5 * Math.sin(s * 0.083);
export const blocks = Array.from({ length: 25 }, (_, i) => ({
  s: 34 + i * 22,
  x: [0, 2.4, -2.5, 1.3, -1.7][i % 5],
}));
export const cavern = (x: number) =>
  2.25 * Math.sin(x * 0.31) + 1.04 * Math.sin(x * 0.46);
export const gap = (x: number) => 3.96 - Math.min(1.84, x * 0.0055);
export const mines = Array.from({ length: 35 }, (_, i) => 25 + i * 10.4);
export const mineY = (x: number, t: number, seed = 0) =>
  cavern(x) + 1.48 * Math.sin(t * 3.45 + x + seed);
export function plank(i: number, t: number, seed = 0) {
  return {
    x:
      i === 0
        ? 0
        : 4.3 * Math.sin(i * 1.25) + Math.sin(t * 3.1 + i + seed) * 1.45,
    y: i * 1.65,
    w: i === 0 ? 16 : Math.max(2.3, 4.9 - i * 0.085),
  };
}
export const flood = (t: number) => -4.5 + t * 1.25 + t * t * 0.025;
export const crates = [
  [-5, -4],
  [0, -5],
  [5, -3],
  [-3, 0],
  [3, 0],
  [-5, 4],
  [0, 5],
  [5, 3],
];
export const cars = Array.from({ length: 15 }, (_, i) => ({
  lane: i % 6,
  index: Math.floor(i / 6),
  length: i % 5 === 0 ? 4.1 : 2.9,
}));
export function car(i: number, t: number, seed = 0) {
  const { lane, index, length } = cars[i],
    dir = lane % 2 ? 1 : -1;
  return {
    x: wrap(
      index * (lane < 3 ? 10 : 15) +
        dir * (t * (8.2 + lane * 1.15) + 0.085 * t * t) +
        lane * 7 +
        roll(seed, lane) * 17,
      15,
    ),
    z: lane * 2.35 - 5.875,
    dir,
    length,
  };
}
export const towerX = (i: number, n: number) => (i - (n - 1) / 2) * 5.5;
export const beam = (t: number, seed = 0) =>
  2.2 * Math.sin(seed * 0.65 + t * 2.75 + 0.025 * t * t);
export const colors = [
  0x239fff, 0xf33b29, 0x83ce34, 0xffac20, 0xb766ff, 0x18d8c6, 0xff6997,
  0xf5ebca, 0x80d926, 0xf25c19,
];
export function barriers(seed: number) {
  return blocks.map((b, i) => ({
    ...b,
    x: i === 0 ? 0 : Math.round((roll(seed, i) - 0.5) * 6),
  }));
}
export const getCrates = (seed: number) =>
  crates.map(([x, z], i) => [
    x + (Math.abs(x) < 4 ? (roll(seed, i + 13) - 0.5) * 1.6 : 0),
    z + (Math.abs(x) < 4 ? (roll(seed, i + 62) - 0.5) * 1.7 : 0),
  ]);
