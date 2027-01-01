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
import {
  actionRules,
  actionTimes,
  actionTips,
  actionControls,
} from "./actionGames";
import {
  tacticsRules,
  tacticsTimes,
  tacticsTips,
  tacticsControls,
} from "./tacticsGames";
export const events = {
  supper:["Ostatnia Wieczerza","Trzy próby po 45 sekund. Uciekaj przez bramy, utrzymaj się na pękającym stole, a potem zdobądź koronę na szczycie wieży. Liczy się suma punktów z trzech prób."],
  ...festival,
  ...chaosRules,
  ...teamRules,
  ...grandRules,
  ...fppRules,
  ...partyRules,
  ...partyTeamRules,
  ...actionRules,
  ...tacticsRules,
  death_chairs: [
    "Muzyczne Krzesła Śmierci",
    "Krąż wokół krzeseł. Kiedy gramofon zamilknie i zapali się STOP, zajmij wolne miejsce. Możesz odepchnąć stojącego rywala. Kto zostanie bez krzesła, odpada!",
  ],
  liars_court: [
    "Sąd Kłamców",
    "Zagraj 1–3 zakryte karty jako wskazaną figurę lub sprawdź poprzednika. Joker pasuje zawsze. Przyłapany kłamca lub fałszywy oskarżyciel traci życie. Pozbądź się kart jako pierwszy!",
  ],
  echo_hunt: [
    "Łowcy Echa",
    "W ciemności trop rywali po falach dźwięku. Jeden bełt eliminuje. Po 45 s globalne echo zdradza pozycje, po 60 s arena się kurczy. Po 90 s ocalali walczą w świetle przez maks. 15 s.",
  ],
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
    "Dynamiczna strzelanina zza ramienia w wielkim magazynie! Każdy ma 3 życia. Poruszaj się WSAD, celuj myszą lub Q/E, strzelaj LPM, skacz spacją i rób unik Shiftem.",
  ],
  rally: [
    "Ostatni zakręt",
    "Pokonaj górską trasę. Trzymaj się asfaltu i omijaj zapory. Kontrolowany poślizg ładuje przyspieszenie. Wygrywa pierwszy na mecie.",
  ],
  deep: [
    "Głębia",
    "Pilotuj łódź między skałami i minami. Kadłub wytrzyma dwa uderzenia. Liczy się przebyty dystans. Po trzecim zderzeniu odpadasz.",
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
  ...actionControls,
  ...tacticsControls,
  death_chairs: [["WASD", "Ruch"], ["LPM", "Usiądź"], ["Spacja", "Odepchnij"]],
  liars_court: [["LPM", "Wybierz karty"], ["Zagraj", "Wyłóż"], ["Sprawdzam", "Odkryj blef"]],
  echo_hunt: [["WASD", "Ruch"], ["Shift", "Skradanie"], ["LPM", "Strzał"], ["PPM", "Kamień"], ["Spacja", "Skok"]],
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
  ...actionTips,
  ...tacticsTips,
  death_chairs: "Popychaj dopiero po sygnale STOP. Siedzący gracze są bezpieczni.",
  liars_court: "Ostatnie zagranie też można sprawdzić. Po 90 s liczą się życia, potem mniej kart.",
  echo_hunt: "Rzut kamieniem imituje krok. Twój strzał zdradza pozycję, więc od razu zmień kryjówkę.",
  traffic: "Po uderzeniu wracasz na chodnik. Użyj LPM lub Shift, by zepchnąć rywali pod koła!",
  stack:
    "Lina kołysze się coraz szybciej. Nie czekaj zbyt długo, po 3,2 s chwytak sam puści.",
  depot:
    "Strefuj wokół osłon i celuj myszą (lub Q/E / strzałkami). Zbieraj złote skrzynki z potrójnym strzałem i tarczą!",
  rally:
    "Samochód sam przyspiesza. Puść spację po zakręcie, aby wykorzystać zgromadzony dopalacz.",
  deep: "Łódź zachowuje rozpęd. Po trafieniu masz chwilę ochrony. Przyspieszaj na prostych.",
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
  ...actionTimes,
  ...tacticsTimes,
  death_chairs: 90,
  liars_court: 90,
  echo_hunt: 105, // Includes the optional 15-second sudden death.
  traffic: 52,
  stack: 48,
  depot: 60,
  rally: 62,
  deep: 55,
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
export const flood = (t: number) => -5.0 + t * 0.92 + t * t * 0.016;
export const crates = [
  [-8.6, -6.2],
  [0, -7.2],
  [8.6, -5.8],
  [-4.4, -1.8],
  [4.4, 1.8],
  [-8.6, 5.8],
  [0, 7.2],
  [8.6, 6.2],
  [-9.5, 0],
  [9.5, 0],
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
