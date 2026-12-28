import type { Driver, Shot } from "./simulation";
import { roll, board } from "./festival";

// Keep the helpers importable without initializing events.ts, which consumes partyRules.
const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

export const partyRules = {
  glass_bridge: ["Szklany Most", "10 par szklanych szyb nad przepaścią — w każdej parze jedna jest hartowana, a druga pęka pod ciężarem! Skacz Spacją, przepychaj rywali LPM i dotrzyj na drugą stronę zanim minie 90 sekund!"],
  corsairs:["Korsarze Mgły","Zatop konkurencję! Obracaj okręt, strzelaj z dziobu i zbieraj skrzynie naprawcze. Uważaj na odrzut oraz wir w centrum."],
  smuggle:["Skarb przypływu","Zbieraj kryształy i zanoś je do świecącej przystani. Co 10 sekund zmienia się port. Cios wybija ładunek, a ciężki worek spowalnia."],
  seesaw: [
    "Chwiejna Kładka",
    "Platforma nad oceanem przechyla się pod ciężarem graczy! Utrzymaj równowagę, przesuwaj środek ciężkości i zepchnij rywali (LPM) do wody!",
  ],
  spotlight: [
    "Reflektor Więzienny",
    "Nocna ucieczka z dziedzińca! Omijaj krążące reflektory za skrzyniami, zbieraj złote klucze (+2 pkt) i pchnij rywali (LPM) prosto w światło!",
  ],
  keyboard: ["Klawiatura", "Biegnij po klawiszach i wpisuj kolejne litery swojego słowa. Wygrywa gracz z największą liczbą słów!"],
  captain_says: ["Kapitan Mówi", "Powtórz końcowy sygnał kapitana. Uważaj na zmyłki! Błędna flaga lub brak odpowiedzi zatopi beczkę."],
  blind_maze: ["Niewidomy Labirynt", "Zapamiętaj turkusową ścieżkę i dotrzyj pierwszy do złotej bramy. Pułapka cofa na start. LPM odpycha rywali."],
  dalgona: ["Dalgona", "Wybierz puszkę, wytnij kształt igłą i wypchnij go z ciastka. Trzecia rysa łamie ciastko!"],
  roulette: [
    "Komnata Zapadni",
    "Dwie szanse! 16 zapadni nad lawą! Obserwuj świecące ostrzeżenia i uciekaj na bezpieczne płyty przed otwarciem zapadni. Pchnięcie LPM działa!",
  ],
  boulder: [
    "Ucieczka przed Głazem",
    "Za tobą toczy się kolosalny głaz! Biegnij korytarzem świątyni, przeskakuj kłody (Spacja), unikaj strzał i spowalniaj rywali (LPM)!",
  ],
  pendulum: [
    "Zegar Zagłady",
    "Walcz na tarczy wielkiego zegara! Przeskakuj długą i krótką wskazówkę (Spacja), unikaj spadających kół zębatych i spychaj rywali (LPM). 3 życia.",
  ],
  crates: [
    "Lawina Skrzyń",
    "Z góry spadają ciężkie skrzynie na oznaczone pola! Unikaj zmiażdżenia i wspinaj się (Spacja) na ułożone skrzynie po złote gwiazdy. 3 życia.",
  ],
  fishing: [
    "Połów na Krze",
    "Celuj spławikiem (WASD) nad cieniami ryb w przerębli i wyciągaj je (Spacja / LPM)! Złote ryby dają +3 pkt, zwykłe +1, a czerwone kraby -1.",
  ],
  balloon: [
    "Walka Balonów",
    "Pilotuj podniebny ślizgacz z trzema balonami! Przebijaj balony lotkami (LPM), unikaj ostrzału zrywem (Shift) i chowaj się za filarami!",
  ],
  maze: [
    "Labirynt Minotaura",
    "Kamienny labirynt z ruchomymi bramami i patrolującym Minotaurem! Zbieraj relikwie (+2 pkt), omijaj strażnika i zwab go na rywali!",
  ],
} as const;

export type PartyGame = keyof typeof partyRules;
export const isParty = (g: string): g is PartyGame => Object.hasOwn(partyRules, g);

export const partyTimes: Record<PartyGame, number> = {
  glass_bridge: 90,
  corsairs: 60, smuggle: 55,
  seesaw: 55,
  spotlight: 55,
  keyboard: 55,
  captain_says: 55,
  blind_maze: 68,
  dalgona: 50,
  roulette: 52,
  boulder: 52,
  pendulum: 52,
  crates: 52,
  fishing: 50,
  balloon: 55,
  maze: 55,
};

export const partyControls: Record<PartyGame, [string, string][]> = {
  glass_bridge: [["WASD", "Ruch"], ["Spacja", "Skok na szybę"], ["LPM", "Pchnięcie"]],
  corsairs:[["A / D","Ster"],["W / S","Żagle / hamulec"],["LPM","Armata"],["Shift","Podmuch"]],
  smuggle:[["WASD","Bieg"],["LPM","Cios"],["Shift","Zryw"]],
  seesaw: [
    ["WASD", "Balans i bieg"],
    ["Spacja", "Skok"],
    ["LPM", "Pchnięcie"],
    ["Shift", "Zryw"],
  ],
  spotlight: [
    ["WASD", "Skradanie"],
    ["LPM", "Pchnięcie w światło"],
    ["Shift", "Zryw"],
  ],
  keyboard: [["WASD", "Bieg"], ["LPM / Spacja", "Wpisz literę"], ["Shift", "Zryw"]],
  captain_says: [["A / ←", "Czerwona flaga"], ["D / →", "Biała flaga"]],
  blind_maze: [["WASD", "Bieg"], ["LPM", "Pchnięcie"]],
  dalgona: [["Mysz", "Igła"], ["Przytrzymaj LPM", "Cięcie / Wypchnij"], ["A / D lub Q / E", "Obrót ciastka"]],
  roulette: [
    ["WASD", "Bieg"],
    ["LPM", "Pchnięcie"],
    ["Shift", "Zryw"],
  ],
  boulder: [
    ["WASD", "Ucieczka"],
    ["Spacja", "Skok nad kłodą"],
    ["LPM", "Szturchnięcie"],
    ["Shift", "Zryw"],
  ],
  pendulum: [
    ["WASD", "Ruch"],
    ["Spacja", "Skok nad wskazówką"],
    ["LPM", "Pchnięcie"],
  ],
  crates: [
    ["WASD", "Ruch"],
    ["Spacja", "Skok na skrzynię"],
    ["LPM", "Pchnięcie"],
  ],
  fishing: [
    ["WASD", "Przesuń spławik"],
    ["Spacja / LPM", "Złap rybę!"],
  ],
  balloon: [
    ["WASD", "Lot ślizgaczem"],
    ["LPM", "Lotka"],
    ["Shift", "Unik"],
  ],
  maze: [
    ["WASD", "Bieg"],
    ["Shift", "Sprint przez bramy"],
    ["LPM", "Pchnięcie"],
  ],
};

export const partyTips: Record<PartyGame, string> = {
  glass_bridge: "Zła szyba pęka i zostawia dziurę — druga w parze jest wtedy bezpieczna! Pchnij rywala LPM na nieznaną taflę. Po 90 s pękają wszystkie szyby naraz!",
  corsairs:"Masz 5 punktów kadłuba. Zielone skrzynie naprawiają jeden. Przy remisie liczą się trafienia.",
  smuggle:"Worek mieści 4 kryształy. Dostawa pełnego worka daje dodatkowe 2 pkt. Niezłożony ładunek przepada.",
  seesaw: "Im więcej osób stanie na jednej stronie, tym szybciej zsuwa się cała kładka!",
  spotlight: "Złote skrzynie dają cień, ale uważaj — 1,85 sekundy w świetle reflektora eliminuje z gry.",
  keyboard: "Jasna zieleń wskazuje następną literę. Zła litera nie kasuje słowa.",
  captain_says: "Obserwuj obie ręce. Kapitan może zmienić flagę po 0,35 s. Każda fala wymaga nowego naciśnięcia.",
  blind_maze: "Ścieżka błyska dopiero po starcie na 0,5 s! Później szukaj gasnących śladów rywali.",
  dalgona: "Wybierz jedną z 4 zakrytych puszek. Zwolnij LPM, gdy rośnie czerwone naprężenie! 3. rysa łamie ciastko. Ukończenie Parasola daje +30 pkt premii!",
  roulette: "Otwiera się 8, 10, 12, a potem 14 z 16 płyt. Ostrzeżenie skraca się z 1,7 do 0,85 s. Uciekaj na zielone!",
  boulder: "Tempo głazu szybko rośnie. Skacz nad kłodami i nie daj się przyblokować!",
  pendulum: "Długa wskazówka idzie zgodnie z zegarem, krótka przeciwnie. Po 20 s spadają dwa koła zębate naraz!",
  crates: "Wskakuj na ułożone skrzynie, żeby zgarnąć wiszące wysoko złote gwiazdy (+3 pkt).",
  fishing: "Ustaw spławik tuż przed płynącą rybą i naciśnij Spację lub LPM, zanim zrobi to rywal!",
  balloon: "Filary zatrzymują lotki. LPM przebija balony, a Shift służy wyłącznie do uniku.",
  maze: "Po 8,5 s pościgu Minotaur odpoczywa przez 2 s. Gdy świeci złoty krąg, możesz bezpiecznie przebiec obok!",
};

export const glassPairs = 10, glassStep = 4.8, glassStartZ = 2, glassFirstZ = -4.2,
  glassFinishZ = -51.2, glassLaneX = 1.9, glassPaneW = 2.6, glassPaneD = 3.2;
export const glassBalconies = [
  { near: 5.2, far: -1, half: 4.6 },
  { near: glassFinishZ + 2.4, far: glassFinishZ - 5.5, half: 5 },
];
export function glassBridgeSafe(seed: number): number[] {
  return Array.from({ length: glassPairs }, (_, i) => Number(roll(seed, 931 + i) >= .5));
}
export function glassPaneCenter(pair: number, side: 0 | 1) {
  return { x: side === 0 ? -glassLaneX : glassLaneX, z: glassFirstZ - pair * glassStep };
}
function glassPaneAt(x: number, z: number) {
  const pair = Math.round((glassFirstZ - z) / glassStep);
  if (pair < 0 || pair >= glassPairs) return -1;
  const side = x < 0 ? 0 : 1, c = glassPaneCenter(pair, side);
  return Math.abs(x - c.x) <= glassPaneW / 2 + .12 && Math.abs(z - c.z) <= glassPaneD / 2 + .12
    ? pair * 2 + side : -1;
}

export const spotlightCrates = [
  [-4.8, -3.4],
  [4.8, -3.4],
  [-4.8, 3.4],
  [4.8, 3.4],
  [0, 0],
];

export const seaArena = { x: 16, z: 12, whirlpool: 2.2 };
export const balloonArena = { x: 15, z: 11 };
export const balloonCover = [
  { x: 0, z: 0, r: 1.65 },
  ...[-1, 1].flatMap(side => [
    { x: side * 9, z: 0, r: 1.25 },
    { x: side * 4.8, z: -5.2, r: 1.45 },
    { x: side * 4.8, z: 5.2, r: 1.45 },
  ]),
];

export const mazeWalls = [
  [-5.5, -3.5],
  [5.5, -3.5],
  [-5.5, 3.5],
  [5.5, 3.5],
  [0, -4.5],
  [0, 4.5],
  [-8.5, 0],
  [8.5, 0],
];

export function molePos(idx: number) {
  const gx = (idx % 3) - 1;
  const gz = Math.floor(idx / 3) - 1;
  return { x: gx * 4.8, z: gz * 3.6 };
}

export const keyboardPitch = 2.25;
export const keyboardKeys = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"].flatMap((row, r) =>
  [...row].map((ch, i) => ({ ch, x: (i - (row.length - 1) / 2) * keyboardPitch, z: (r - 1) * keyboardPitch })),
);
const words = ("ZAMEK SMOK KORONA BURZA DUCH WIEZA KLUCZ OGIEN MIECZ WILK SKARB MOST KRUK WODA ZLOTO GROM TRON BOMBA MGLA RUNA FALA TARCZA STRZAL KRYPTA LASER WALKA LAWA PLAN BAZA BRAMA KROL SKOK RUCH ZRYW PIRAT OKRET KOTWICA ARMATA KAPITAN SZTORM PERLA WIOSLO JASKRA RYBA WYSPA MAPA LATARKA CISZA PLAMY").split(" ");
export function keyboardWord(seed: number, playerId: number, wordIdx: number) {
  return words[Math.floor(roll(seed + playerId * 179, wordIdx) * words.length)];
}

export function dalgonaTinOrder(seed: number, playerId: number): number[] {
  const order = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) {
    const j = Math.floor(roll(seed + playerId * 179, i) * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

export function dalgonaSeat(i: number) {
  const side = i % 2 ? 1 : -1;
  return { x: [0, -3.4, 3.4, -6.8, 6.8][Math.floor(i / 2)], side, tableZ: side * 3.2 };
}

export const mazeStart = 18;
const mazeRows = 18;
export const mazePitch = 2 * mazeStart / mazeRows;
export const mazeCells = Array.from({ length: 7 * mazeRows }, (_, i) => ({
  x: (i % 7 - 3) * mazePitch, z: mazeStart - (Math.floor(i / 7) + .5) * mazePitch,
}));
// Each row joins the entry column to the next row's entry by at most one lateral step.
function mazeRoute(seed: number) {
  const columns = [1 + Math.floor(roll(seed, 17) * 5)];
  for (let r = 0; r < mazeRows; r++) {
    const x = columns[r], v = roll(seed, 30 + r);
    columns.push(x + (x === 0 ? 1 : x === 6 ? -1 : v < .45 ? -1 : v < .9 ? 1 : 0));
  }
  return columns;
}
export function blindMazeGrid(seed: number): number[] {
  return routeGrid(mazeRoute(seed));
}
function routeGrid(route: number[]) {
  return mazeCells.map((_, i) => {
    const r = Math.floor(i / 7);
    return Number(i % 7 === route[r] || i % 7 === route[r + 1]);
  });
}

export function captainBob(x: number, z: number, t: number) {
  return .09 * Math.sin(t * 2.4 + x + z);
}
export function captainState(seed: number, t: number) {
  let wave = 1, elapsed = t, wait = 4.5, window = 2;
  while (elapsed >= wait + window + .45) {
    elapsed -= wait + window + .45;
    wave++;
    wait = .65 + roll(seed, wave * 3) * .55;
    window = Math.max(.85, 2 - (wave - 1) * .075);
  }
  const real = roll(seed, wave * 3 + 1) < .5 ? 1 : 2;
  const bluff = roll(seed, wave * 3 + 2) < Math.min(.65, .3 + (wave - 1) * .023);
  const age = elapsed - wait;
  const phase = age < 0 ? 0 : age >= window ? 3 : bluff && age < .35 ? 1 : 2;
  return { wave, phase, age, window, real, bluff, shown: phase === 0 ? 0 : phase === 1 ? 3 - real : real };
}

export const rouletteSize = { x: 4.5, z: 3.4 };
export const rouletteCells = Array.from({length: 16}, (_, i) => ({
  x: (i % 4 - 1.5) * rouletteSize.x, z: (Math.floor(i / 4) - 1.5) * rouletteSize.z,
}));
export function rouletteZones(seed: number, round: number) {
  const zones = rouletteCells.map((_, i) => i);
  for (let i = zones.length - 1; i > 0; i--) {
    const j = Math.floor(roll(seed + 11 * i, round) * (i + 1));
    [zones[i], zones[j]] = [zones[j], zones[i]];
  }
  return zones.slice(0, Math.min(14, 8 + 2 * Math.floor(round / 4)));
}

export function rouletteState(seed: number, t: number) {
  let round = 0, elapsed = t - 2.5, warning = 1.7;
  while (elapsed >= warning + 1.5) {
    elapsed -= warning + 1.5;
    warning = Math.max(.85, 1.7 - ++round * .06);
  }
  const phase = elapsed / warning;
  const dropped = phase >= 1 && elapsed < warning + 1;
  return { round, phase, warning, dropped, bad: rouletteZones(seed, round) };
}
function rouletteZone(x: number, z: number) {
  return Math.floor(z / rouletteSize.z + 2) * 4 + Math.floor(x / rouletteSize.x + 2);
}
export function zoneCenter(idx: number) {
  return rouletteCells[idx];
}

export function rockZ(t:number){
  const u=Math.max(0,t-3.6);
  return 7.5-u*5.75-u*u*.056;
}
export function boulderLogZ(seed: number, idx: number) {
  return -14 - idx * 13 - Math.floor(roll(seed, idx) * 3);
}

export function boulderLogLane(seed: number, idx: number) {
  // 0 = full low log (jump), 1 = left wall, 2 = right wall
  return Math.floor(roll(seed + 53, idx) * 3);
}

export function spotlightBeam(seed: number, idx: number, t: number) {
  const rate = idx === 0 ? 0.88 : idx === 1 ? -0.78 : 0.68;
  const a = t * (rate + Math.sign(rate) * t * 0.004) + seed + idx * 2.1;
  return {
    x: Math.sin(a) * (idx === 2 ? 4.4 : 6.2) + Math.cos(a * 1.45) * 1.8,
    z: Math.cos(a * (idx === 2 ? 1.15 : 0.85)) * 4.7,
    r: 2.35,
  };
}

export function clockHands(t: number) {
  return {
    longA: t * 1.18 + t * t * 0.016,
    shortA: -t * 0.88 - t * t * 0.012 + 1.5,
  };
}

export function clockGears(seed: number, t: number) {
  const gearCycle = 1.85;
  const gWave = Math.floor(t / gearCycle);
  const gp = (t % gearCycle) / gearCycle;
  const count = t > 20 ? 2 : 1;
  const list: { gx: number; gz: number }[] = [];
  for (let k = 0; k < count; k++) {
    const ga = roll(seed + 7 + k * 31, gWave) * Math.PI * 2;
    const gr = 2.1 + roll(seed + 19 + k * 47, gWave) * 5.0;
    list.push({ gx: Math.sin(ga) * gr, gz: Math.cos(ga) * gr });
  }
  return { gp, list };
}

export const ports=[[0,-6.2],[8.6,0],[0,6.2],[-8.6,0]];
export function initPartyBoard(seed: number, g: PartyGame) {
  const b = board();
  if (g === "glass_bridge") {
    b.tiles = Array(21).fill(0);
    return b;
  }
  if (g === "dalgona") {
    b.tiles = [0];
    return b;
  }
  if (g === "keyboard" || g === "captain_says" || g === "blind_maze") {
    b.tiles = g === "captain_says" ? [0, 0, 0, 1, 0, 0] : g === "blind_maze" ? Array(mazeCells.length).fill(0) : [];
    return b;
  }
  if(g==="corsairs"||g==="smuggle"){
    const count=g==="smuggle"?14:3;
    for(let i=0;i<count;i++){
      const a=i*2*Math.PI/count;
      const r=i%2?.62:1;
      const x=g==="corsairs"?seaArena.x*.74:7, z=g==="corsairs"?seaArena.z*.74:5;
      b.ore.push({x:x*r*Math.sin(a),z:z*r*Math.cos(a),index:0});
    }
  }else if (g === "seesaw") {
    // tiles: [tiltX*1000, tiltZ*1000]
    b.tiles = [0, 0];
  } else if (g === "spotlight") {
    // ore: golden keys
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI * 2) / 4 + 0.4;
      b.ore.push({ x: Math.cos(a) * 6.8, z: Math.sin(a) * 4.8, index: i });
    }
  } else if (g === "crates") {
    // tiles[0..24]: height of each 5x5 cell (0..3), tiles[25]: warning cell (-1 or 0..24), tiles[26]: warnTicks, ore[0]: star pos
    b.tiles = Array(27).fill(0);
    b.tiles[25] = -1;
    b.ore = [{ x: 0, z: 0, index: 1 }];
  } else if (g === "fishing") {
    // ore: 7 fish { x, z, index: kind(1=silver,2=gold,3=crab) + dir*8 }
    for (let i = 0; i < 7; i++) {
      const kind = i % 5 === 0 ? 3 : i % 3 === 0 ? 2 : 1;
      const dir = i % 2 ? 1 : -1;
      b.ore.push({
        x: (roll(seed + i, 1) - 0.5) * 14,
        z: (roll(seed + i, 2) - 0.5) * 9,
        index: kind + (dir > 0 ? 8 : 0),
      });
    }
  } else if (g === "maze") {
    // tiles[0..1]: minotaur x*100, z*100; tiles[2]: gateState, tiles[3]: resting
    b.tiles = [0, 0, 0, 0];
    for (let i = 0; i < 5; i++) {
      const spots = [
        [-7.8, -5.2],
        [7.8, -5.2],
        [-7.8, 5.2],
        [7.8, 5.2],
        [0, 0],
      ];
      b.ore.push({ x: spots[i][0], z: spots[i][1], index: i });
    }
  }
  return b;
}

export function spawnParty(g: PartyGame, s: Driver["sim"], i: number, n: number) {
  const a = (i * Math.PI * 2) / Math.max(1, n);
  s.x = 4.6 * Math.sin(a);
  s.z = 4.6 * Math.cos(a);
  s.y = 0.68;
  s.angle = a + Math.PI;
  s.hp = 3;
  s.vx = 0;
  s.vy = 0;
  s.points = 0;
  s.progress = 0;
  s.charge = 0;
  s.guard = 1.3;
  s.delay = 0;
  s.clock = 0;
  s.fall = false;
  s.origin = 0;
  s.levels = [];

  if (g === "glass_bridge") {
    const cols = Math.min(5, n), row = Math.floor(i / cols);
    s.x = (i % cols - (Math.min(cols, n - row * cols) - 1) / 2) * 1.7;
    s.z = glassStartZ - .6 + row * 2.8;
    s.angle = Math.PI;
    s.guard = 0;
    s.hp = 1;
  } else if (g === "dalgona") {
    const { x, side, tableZ } = dalgonaSeat(i);
    s.x = x;
    s.z = tableZ + side * 1.65;
    s.angle = side > 0 ? Math.PI : 0;
    s.origin = -1;
    s.hp = 3;
  } else if (g === "keyboard") {
    s.x = (i - (n - 1) / 2) * 1.6;
    s.z = 3.95;
    s.levels = [-1];
    s.angle = Math.PI;
  } else if (g === "captain_says") {
    const cols = Math.min(5, n);
    s.x = (i % cols - (Math.min(cols, n - Math.floor(i / cols) * cols) - 1) / 2) * 3.6;
    s.z = i < cols ? 1 : 5;
    s.angle = Math.PI;
    s.hp = 1;
  } else if (g === "blind_maze") {
    s.x = (i - (n - 1) / 2) * 1.25;
    s.z = mazeStart + 1;
    s.angle = Math.PI;
  } else if(g==="corsairs"){
    s.x=(seaArena.x-1.6)*Math.sin(a);s.z=(seaArena.z-1.6)*Math.cos(a);s.hp=5;
  }else if (g === "seesaw") {
    s.x = 3.6 * Math.sin(a);
    s.z = 3.6 * Math.cos(a);
    s.hp = 1;
  } else if (g === "spotlight") {
    const spots = [
      [-8.2, 0],
      [8.2, 0],
      [0, 5.6],
      [0, -5.6],
      [-8.2, -5.4],
      [8.2, 5.4],
      [-8.2, 5.4],
      [8.2, -5.4],
      [-4.2, 5.4], [4.2, -5.4],
    ];
    const [sx, sz] = spots[i % spots.length];
    s.x = sx;
    s.z = sz;
    s.angle = Math.atan2(-sx, -sz);
    s.hp = 1;
    s.charge = 0; // exposure seconds (eliminated at 3.0s)
  } else if (g === "roulette") {
    s.x = 4.5 * Math.sin(a);
    s.z = 3.5 * Math.cos(a);
    s.hp = 2;
  } else if (g === "boulder") {
    s.x = (i - (n - 1) / 2) * Math.min(1.6, 7.6 / (n - 1));
    s.z = -1.5;
    s.angle = Math.PI;
    s.hp = 1;
  } else if (g === "pendulum") {
    s.x = 5.0 * Math.sin(a);
    s.z = 5.0 * Math.cos(a);
    s.hp = 3;
  } else if (g === "crates") {
    const cols = Math.ceil(n / 2);
    s.x = (i % cols - (cols - 1) / 2) * 2.4;
    s.z = (i < cols ? -3.0 : 3.0);
    s.hp = 3;
  } else if (g === "fishing") {
    // s.x, s.z = bobber position on lagoon!
    const cols = Math.ceil(n / 2);
    s.x = (i % cols - (cols - 1) / 2) * 2.8;
    s.z = (i < cols ? -2.2 : 2.2);
    s.hp = 10;
  } else if (g === "balloon") {
    s.x = (balloonArena.x - 1) * Math.sin(a);
    s.z = (balloonArena.z - 1) * Math.cos(a);
    s.hp = 3; // 3 balloons!
    s.y = 0.6;
  } else if (g === "maze") {
    const spots = [
      [-9.2, -5.5],
      [9.2, 5.5],
      [-9.2, 5.5],
      [9.2, -5.5],
      [-2.6, -5.5],
      [2.6, 5.5],
      [-2.6, 5.5],
      [2.6, -5.5],
      [-6, 5.5], [6, -5.5],
    ];
    const [mx, mz] = spots[i % spots.length];
    s.x = mx;
    s.z = mz;
    s.angle = Math.atan2(-mx, -mz);
    s.hp = 3;
  }
}

const dt = 1 / 60;

export function simulateParty<P extends Driver>(
  game: PartyGame,
  players: P[],
  shots: Shot[],
  t: number,
  seed: number,
  b: ReturnType<typeof board>,
  fx: (p: { x: number; y: number; z: number }, c: number) => void,
) {
  const held = (p: P, k: string, a: string) =>
    Number(p.keys.has(k) || p.keys.has(a));

  if (game === "glass_bridge") {
    const safe = glassBridgeSafe(seed);
    const shatter = (i: number) => {
      if (b.tiles[i]) return;
      b.tiles[i] = 1;
      fx({ ...glassPaneCenter(i >> 1, i % 2 ? 1 : 0), y: .4 }, 0x8ef5ff);
    };
    if (t >= 89.2 && !b.tiles[20]) {
      for (let i = 0; i < 20; i++) shatter(i);
      b.tiles[20] = 1;
    }
    for (const p of players) {
      const s = p.sim;
      if (p.out || s.hp <= 0 || p.finishTime) continue;
      s.clock -= dt;
      let dx = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let dz = held(p, "KeyS", "ArrowDown") - held(p, "KeyW", "ArrowUp");
      let jump = p.taps.has("Space"), shove = p.taps.has("KeyF");
      if (p.bot) {
        // progress is the next pair. Commit to one landing spot until touchdown.
        const k = s.progress, ai = seed + p.id * 179;
        const finish = k >= glassPairs;
        const center = glassPaneCenter(k, 0);
        let tx = s.x, tz = glassFinishZ;
        jump = shove = false;
        if (!finish) {
          if (!s.fall) {
            let known = b.tiles[2*k] ? 1 : b.tiles[2*k+1] ? 0 : -1;
            if (known < 0) for (const q of players) {
              if (q.out || q.sim.fall || q.sim.hp <= 0 || q === p) continue;
              const i = glassPaneAt(q.sim.x, q.sim.z);
              if ((i >> 1) === k) known = i % 2;
            }
            s.points = known >= 0 ? known : Number(roll(ai, 80+k) < .5);
            // Launch near the inner corner so diagonal jumps also fit the arc.
            tx = (k ? Math.sign(s.x) : s.points ? 1 : -1) * .98;
            tz = k ? center.z + glassStep - 1.24 : -.65;
            if (Math.hypot(tx - s.x, tz - s.z) < .12) {
              s.delay += dt;
              s.angle = Math.PI;
              shove = known < 0 && s.delay < .15 && roll(ai, 120+k) < .22;
              jump = known >= 0 || s.delay >= .6 + .8 * roll(ai, 160+k);
            }
          }
          if (jump || s.fall) {
            tx = s.points ? 1.04 : -1.04;
            tz = center.z + .75;
          }
        }
        dx = (tx - s.x) / (5.5 * dt);
        dz = (tz - s.z) / (5.5 * dt);
        if (!jump && !s.fall && Math.hypot(dx, dz) < 1.25) dx = dz = 0;
      }
      const speed = 5.5 / Math.max(1, Math.hypot(dx, dz));
      if (dx || dz) s.angle = Math.atan2(dx, dz);
      if (shove && s.clock <= 0 && s.y >= .68) {
        s.clock = .85;
        const ax = Math.sin(s.angle), az = Math.cos(s.angle);
        for (const q of players) {
          const r = q.sim;
          if (p === q || q.out || q.finishTime || r.hp <= 0 || Math.abs(r.y - s.y) > 1.2) continue;
          const x = r.x - s.x, z = r.z - s.z, d = Math.hypot(x, z);
          if (d > 2 || x * ax + z * az <= .4 * d) continue;
          r.vx = 11.5 * ax;
          r.origin = 11.5 * az;
          fx({ x: r.x, y: r.y + .4, z: r.z }, 0xffdc42);
        }
      }
      if (jump && !s.fall && s.y === .68 && s.vy === 0) {
        s.fall = true;
        s.vy = 7.8; // 42 ticks at 22 m/s², 3.85 m at full speed
      }
      // Separate steering velocity from the decaying push impulse.
      const blend = p.bot ? 1 : .38;
      s.charge += (dx * speed - s.charge) * blend;
      s.guard += (dz * speed - s.guard) * blend;
      s.x += (s.charge + s.vx) * dt;
      s.z += (s.guard + s.origin) * dt;
      s.vx *= .91;
      s.origin *= .91;
      const prevY = s.y;
      s.vy -= 22 * dt;
      s.y += s.vy * dt;
      // Only crossing the floor from above can catch a player.
      if (prevY >= .68 && s.y <= .68 && s.vy <= 0) {
        const balcony = glassBalconies.findIndex(a => s.z >= a.far && s.z <= a.near && Math.abs(s.x) <= a.half);
        let supported = balcony >= 0;
        if (balcony === 1) {
          p.finishTime = t;
          fx(s, 0xffdc42);
        } else if (!supported) {
          const i = glassPaneAt(s.x, s.z);
          if (i >= 0 && b.tiles[i] === 0) {
            supported = safe[i >> 1] === i % 2;
            if (!supported) shatter(i);
            else if (s.fall) {
              s.progress = (i >> 1) + 1;
              s.delay = 0;
            }
          }
        }
        s.fall = !supported;
        if (supported) {
          s.y = .68;
          s.vy = 0;
        }
      }
      if (s.y < -4.5) {
        s.hp = 0;
        fx(s, 0x8ef5ff);
      }
      p.face = s.angle;
      p.metric = p.finishTime > 0 ? p.finishTime : 1000 + s.z;
    }
    return players.filter(p => p.sim.hp <= 0);
  }

  if (game === "dalgona") {
    b.tiles[0] = Number(t >= 5);
    for (const p of players) {
      const s = p.sim, ai = seed + p.id * 179;
      if (s.origin < 0) {
        if (t >= 5) s.origin = dalgonaTinOrder(seed, p.id)[0];
        else if (p.bot && t > 1 + (p.id % 4) * .6)
          s.origin = dalgonaTinOrder(seed, p.id)[Math.floor(roll(ai, 4) * 4)];
      }
      if (t >= 5 && !p.finishTime) {
        if (t >= 49.8) s.hp = 0;
        else if (p.bot && s.hp > 0) {
          const duration = [16, 20, 26, 33][s.origin] + roll(ai, 5) * [6, 6, 8, 9][s.origin];
          s.progress = Math.min(100, s.progress + 100 * dt / duration);
          // One independent crack opportunity in each quarter of the contour.
          const quarter = s.charge;
          if (quarter < 4 && s.progress >= quarter * 25 + 6 + roll(ai, 6 + quarter) * 17) {
            s.charge++;
            if (roll(ai, 10 + quarter) < .41 + .075 * s.origin) s.hp--;
          }
          if (s.hp > 0 && s.progress >= 100) {
            s.progress = 101;
            p.finishTime = t;
            fx({ x: s.x, y: 1.2, z: s.z }, 0xffdc42);
          }
        }
        if (s.hp <= 0) {
          // A client event may already have started the slam in arena.ts.
          if (!s.clock && !s.delay) {
            s.clock = 1.2;
            fx({ x: s.x, y: 1.2, z: s.z }, 0xff4422);
          } else s.clock = Math.max(0, s.clock - dt);
          s.delay = 1;
        }
      }
      p.metric = p.finishTime > 0 ? p.finishTime : 1000 - s.progress;
    }
    return [];
  }

  if (game === "captain_says") {
    const { phase, shown, real, wave, age, window, bluff } = captainState(seed, t);
    const resolve = phase === 3 && (b.tiles[0] !== 3 || b.tiles[3] !== wave);
    b.tiles = [phase, shown, real, wave, Math.min(1, Math.max(0, age / window)), Number(bluff)];
    for (const p of players) {
      const s = p.sim;
      s.y = .68 + captainBob(s.x, s.z, t);
      if (!s.hp) continue;
      if (!phase) s.origin = 0;
      if (phase === 1 || phase === 2) {
        let flag = p.taps.has("KeyA") || p.taps.has("ArrowLeft") ? 1 :
          p.taps.has("KeyD") || p.taps.has("ArrowRight") ? 2 : 0;
        if (p.bot) {
          const ai = seed + p.id * 83;
          const reaction = .39 + roll(ai, wave * 2) * .43;
          const fooled = bluff && roll(ai, wave * 2 + 1) < .025 + (2 - window) * .17;
          flag = age >= reaction && !s.origin ? (fooled ? 3 - real : real) : 0;
        }
        if (flag) s.origin = flag;
      }
      if ((phase === 2 && s.origin && s.origin !== real) || (resolve && s.origin !== real)) {
        s.hp = 0;
        fx({x:s.x, y:0, z:s.z}, 0x33ffee);
      } else if (resolve) s.points++;
      p.metric = -s.points * 100 - t;
    }
    return players.filter(p => p.sim.hp <= 0);
  }

  if (game === "keyboard" || game === "blind_maze") {
    const typing = game === "keyboard";
    const route = typing ? [] : mazeRoute(seed);
    const safe = typing ? [] : routeGrid(route);
    for (let i = 0; i < b.tiles.length; i++) b.tiles[i] -= Math.sign(b.tiles[i]);
    for (const p of players) {
      const s = p.sim;
      if (p.finishTime) continue;
      s.delay = Math.max(0, s.delay - dt);
      s.clock -= dt;
      p.cool -= dt;
      s.charge = Math.max(0, s.charge - dt);
      if (typing && !s.delay) s.levels[0] = -1;
      let dx = held(p,"KeyD","ArrowRight") - held(p,"KeyA","ArrowLeft");
      let dz = held(p,"KeyS","ArrowDown") - held(p,"KeyW","ArrowUp");
      let action = p.taps.has("KeyF") || (typing && p.taps.has("Space"));
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");
      const word = typing ? keyboardWord(seed, p.id, s.origin) : "";
      if (p.bot) {
        if (typing) {
          const target = keyboardKeys.find(k => k.ch === word[s.progress])!;
          dx = target.x - s.x;
          dz = target.z - s.z;
          const distance = Math.hypot(dx, dz);
          action = distance < .78 && s.clock <= 0;
          dash = distance > 7;
        } else {
          // Align on the current row before turning into the next corridor.
          const row = Math.max(-1, Math.floor((mazeStart - s.z) / mazePitch));
          const center = mazeStart - (row + .5) * mazePitch;
          const error = roll(seed + 47*p.id, s.origin * (mazeRows + 1) + row) < .035;
          const column = route[row+1] ?? 3;
          const mistake = error && row >= 0 ? (column === 6 ? -1 : 1) : 0;
          const target = (column - 3 + mistake) * mazePitch;
          dx = 0;
          dz = 0;
          if (t > 1.25 + roll(seed, p.id)) {
            if (s.z > center + .14) dz = -1;
            else if (Math.abs(target - s.x) > .12) dx = Math.sign(target - s.x);
            else dz = -1;
          }
          action = s.clock <= 0 && players.some(q => q !== p && !q.finishTime &&
            Math.hypot(q.sim.x - s.x, q.sim.z - s.z) < 1.3 && q.sim.z < s.z);
        }
      }
      if (typing && dash && p.cool <= 0) {
        p.cool = 1.6;
        s.charge = .17;
      }
      const speed = typing ? (s.charge ? 14 : p.bot ? 5.3 : 7.6) : p.bot ? 3.1 + roll(seed,p.id) : 5;
      const step = speed * dt / Math.max(1, Math.hypot(dx,dz));
      if (dx || dz) p.face = s.angle = Math.atan2(dx, dz);
      s.x += dx * step + s.vx * dt;
      s.z += dz * step + s.vy * dt;
      s.vx *= .91;
      s.vy *= .91;
      if (typing) {
        for (const q of players) {
          if (q === p) continue;
          const x = s.x - q.sim.x, z = s.z - q.sim.z, d = Math.hypot(x,z);
          if (d < .94 && d > .001) {
            s.x += x / d * (.94 - d) * .08;
            s.z += z / d * (.94 - d) * .08;
          }
        }
        s.x = clamp(s.x, 11.15);
        s.z = clamp(s.z, 4.1);
        if (action) {
          const idx = keyboardKeys.findIndex(k => Math.max(Math.abs(k.x-s.x),Math.abs(k.z-s.z)) <= keyboardPitch/2);
          if (idx >= 0) {
            s.clock = .22;
            if (keyboardKeys[idx].ch === word[s.progress]) {
              s.progress++;
              fx({x:s.x,y:s.y,z:s.z}, 0x33ff88);
              if (s.progress === word.length) {
                s.points++;
                s.origin++;
                s.progress = 0;
                fx({x:s.x,y:s.y,z:s.z}, 0xffdc42);
              }
            } else {
              s.delay = .4;
              s.levels[0] = idx;
              fx({x:s.x,y:s.y,z:s.z}, 0xff3333);
            }
          }
        }
        p.metric = -s.points - s.progress / word.length;
      } else {
        s.x = clamp(s.x, 6.95);
        s.z = Math.min(mazeStart + 1.85, s.z);
        if (action && s.clock <= 0 && s.z < mazeStart) {
          s.clock = p.bot ? 3 : 1;
          for (const q of players) {
            if (p === q || q.finishTime) continue;
            const x = q.sim.x-s.x, z = q.sim.z-s.z, d = Math.hypot(x,z);
            if (d > .001 && d < 1.85) {
              q.sim.vx = 11 * x/d;
              q.sim.vy = 11 * z/d;
              fx({x:q.sim.x,y:q.sim.y,z:q.sim.z}, 0xffbc41);
            }
          }
        }
        if (s.z <= -mazeStart) {
          p.finishTime = t;
          s.z = -mazeStart - .8;
          s.vx = s.vy = 0;
          fx({x:s.x,y:s.y,z:s.z}, 0xffdc42);
        } else if (s.z < mazeStart) {
          const idx = Math.floor((mazeStart-s.z)/mazePitch)*7 + Math.round(s.x/mazePitch) + 3;
          if (safe[idx]) b.tiles[idx] = 90;
          else {
            b.tiles[idx] = -22;
            fx({x:s.x,y:s.y,z:s.z}, 0xff5533);
            s.origin++;
            s.x = s.vx = s.vy = 0;
            s.z = mazeStart + 1;
            s.angle = p.face = Math.PI;
          }
        }
        p.metric = p.finishTime || 100 + s.z;
      }
    }
    return [];
  }

  if(game==="smuggle"||game==="corsairs"){
    const sea=game==="corsairs";
    const [px,pz]=ports[Math.floor(t/10)%ports.length];
    for(const o of b.ore)if(o.index>0)o.index--;
    for(const p of players){
      const s=p.sim;
      s.guard-=dt;s.delay-=dt;s.clock-=dt;p.stun-=dt;p.cool-=dt;
      let h=held(p,"KeyD","ArrowRight")-held(p,"KeyA","ArrowLeft");
      let v=held(p,"KeyW","ArrowUp")-held(p,"KeyS","ArrowDown");
      let fire=p.taps.has("KeyF"),dash=p.taps.has("ShiftLeft")||p.taps.has("ShiftRight");
      if(p.bot){
        let near=Infinity,dx=px-s.x,dz=pz-s.z;
        if(sea || s.progress<3){
          if(!sea||s.hp<=2)for(const o of b.ore){
            if(o.index)continue;
            const d=Math.hypot(o.x-s.x,o.z-s.z);
            if(d<near){dx=o.x-s.x;dz=o.z-s.z;near=d;}
          }
          if(sea && near===Infinity)for(const q of players){
            if(q===p)continue;
            const d=Math.hypot(q.sim.x-s.x,q.sim.z-s.z);
            if(d<near){dx=q.sim.x-s.x;dz=q.sim.z-s.z;near=d;}
          }
        }
        const diff=Math.atan2(dx,dz)-s.angle,turn=Math.atan2(Math.sin(diff),Math.cos(diff));
        h=sea?clamp(-turn*4,1):dx;v=sea?Number(near>4):-dz;
        fire=sea?Math.abs(turn)<.19:players.some(q=>q!==p&&Math.hypot(q.sim.x-s.x,q.sim.z-s.z)<1.9);
        dash=near>6 && Math.abs(turn)<.4;
      }
      if(p.stun>0)continue;
      if(dash&&p.cool<=0){p.cool=2.3;s.delay=.25;}
      if(sea){
        s.angle-=h*dt*2.85;
        s.vx+=((s.delay>0?10:v>0?5.4:v<0?0:1.1)-s.vx)*dt*4;
        const x=Math.sin(s.angle),z=Math.cos(s.angle),r=Math.hypot(s.x,s.z);
        s.x=clamp(s.x+(x*s.vx-s.z*.13)*dt,seaArena.x);
        s.z=clamp(s.z+(z*s.vx+s.x*.13)*dt,seaArena.z);
        if(r<seaArena.whirlpool && s.guard<=0){
          s.hp--;s.guard=1.6;s.vx=-6;fx({x:s.x,y:.6,z:s.z},0x39dfef);
        }
        if(fire&&s.clock<=0&&t>1){
          s.clock=.88;s.vx-=2.7;
          shots.push({owner:p.id,x:s.x,z:s.z,dx:x*14,dz:z*14,ttl:2.4});
          fx({x:s.x+x,y:.8,z:s.z+z},0xffae38);
        }
      }else{
        const speed=(s.delay>0?11:6.7-s.progress*.54)/Math.max(1,Math.hypot(h,v));
        s.x=clamp(s.x+h*dt*speed,9.6);s.z=clamp(s.z-v*dt*speed,6.9);
        if(h||v)s.angle=Math.atan2(h,-v);
        if(fire&&s.clock<=0){
          s.clock=.78;
          for(const q of players){
            const a=q.sim;
            if(q===p||a.guard>0||Math.hypot(a.x-s.x,a.z-s.z)>2)continue;
            q.stun=.38;a.guard=1.25;
            if(a.progress>0 && s.progress<4){a.progress--;s.progress++;}
            fx({x:a.x,y:1,z:a.z},0xf47d50);
          }
        }
        if(s.progress && Math.hypot(s.x-px,s.z-pz)<1.7){
          s.points+=s.progress===4?6:s.progress;s.progress=0;
          fx({x:px,y:1,z:pz},0xffd24f);
        }
      }
      for(const o of b.ore)if(!o.index && Math.hypot(s.x-o.x,s.z-o.z)<1 && (sea?s.hp<5:s.progress<4)){
        if(sea)s.hp++;else s.progress++;
        o.index=sea?540:130;
        fx({x:o.x,y:.7,z:o.z},0x57ffcd);
      }
      p.face=s.angle;
    }
    if(sea)for(let i=0;i<players.length;i++)for(let j=i+1;j<players.length;j++){
      const a=players[i].sim,c=players[j].sim;
      const dx=a.x-c.x,dz=a.z-c.z,d=Math.hypot(dx,dz);
      if(d<1.6){
        // A boosted ship absorbs the correction instead of pushing its neighbour.
        const share = (a.delay>0)===(c.delay>0) ? .5 : a.delay>0 ? 1 : 0;
        const x=d?dx*(1.6-d)/d:1.6, z=d?dz*(1.6-d)/d:0;
        a.x=clamp(a.x+x*share,seaArena.x);c.x=clamp(c.x-x*(1-share),seaArena.x);
        a.z=clamp(a.z+z*share,seaArena.z);c.z=clamp(c.z-z*(1-share),seaArena.z);
      }
    }
    for(let i=shots.length-1;i>=0;i--){
      const sh=shots[i];sh.x+=sh.dx*dt;sh.z+=sh.dz*dt;sh.ttl-=dt;
      const q=players.find(q=>q.id!==sh.owner && q.sim.guard<=0 && Math.hypot(q.sim.x-sh.x,q.sim.z-sh.z)<.87);
      if(q){
        q.sim.hp--;q.sim.guard=.92;
        const owner=players.find(p=>p.id===sh.owner);
        if(owner)owner.sim.points++;
        fx({x:sh.x,y:.7,z:sh.z},0xff6838);
      }
      if(q||sh.ttl<=0||Math.abs(sh.x)>seaArena.x+1||Math.abs(sh.z)>seaArena.z+1)shots.splice(i,1);
    }
    for(const p of players)p.metric=-p.sim.points-(sea?p.sim.hp*100:0);
    return players.filter(p=>p.sim.hp<=0);
  }
  if (game === "seesaw") {
    // Compute torque from all standing players
    let sumX = 0,
      sumZ = 0;
    for (const p of players) {
      sumX += p.sim.x;
      sumZ += p.sim.z;
    }
    const targetTiltX = clamp((sumX / Math.max(1, players.length)) * 0.085, 0.36);
    const targetTiltZ = clamp((sumZ / Math.max(1, players.length)) * 0.085, 0.36);
    let tiltX = (b.tiles[0] ?? 0) / 1000;
    let tiltZ = (b.tiles[1] ?? 0) / 1000;
    tiltX += (targetTiltX - tiltX) * 0.045;
    tiltZ += (targetTiltZ - tiltZ) * 0.045;
    b.tiles[0] = Math.round(tiltX * 1000);
    b.tiles[1] = Math.round(tiltZ * 1000);

    for (const p of players) {
      const s = p.sim;
      s.delay -= dt;
      s.clock -= dt;
      p.stun -= dt;
      p.cool -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let jump = p.taps.has("Space");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");
      let shove = p.taps.has("KeyF");

      if (p.bot) {
        h = -s.x * 0.55 - tiltX * 6 + Math.sin(t + p.id) * 0.4;
        v = s.z * 0.55 + tiltZ * 6 + Math.cos(t + p.id) * 0.4;
        if (Math.hypot(s.x, s.z) > 4.5) dash = true;
        shove = Math.random() < 0.03;
      }

      if (dash && p.cool <= 0 && p.stun <= 0) {
        p.cool = 1.4;
        s.delay = 0.18;
      }
      const len = Math.max(1, Math.hypot(h, v));
      const spd = p.stun > 0 ? 1.5 : s.delay > 0 ? 9.8 : 5.6;
      const slideX = t < 1.2 ? 0 : tiltX * 11.5;
      const slideZ = t < 1.2 ? 0 : tiltZ * 11.5;
      s.vx += ((h / len) * spd + slideX - s.vx) * 0.12;
      s.origin += (-(v / len) * spd + slideZ - s.origin) * 0.12;
      s.x += s.vx * dt;
      s.z += s.origin * dt;

      const deckY = 0.68 - s.x * Math.sin(tiltX) - s.z * Math.sin(tiltZ);
      if (jump && s.y <= deckY + 0.1) s.vy = 8.4;
      s.vy -= 22 * dt;
      s.y = Math.max(deckY, s.y + s.vy * dt);
      if (s.y <= deckY) s.vy = 0;

      if (h || v) s.angle = Math.atan2(h, -v);

      if (shove && s.clock <= 0 && t > 1.2) {
        s.clock = 0.9;
        for (const q of players) {
          if (q === p) continue;
          const dx = q.sim.x - s.x,
            dz = q.sim.z - s.z,
            d = Math.hypot(dx, dz);
          if (d < 1.85 && d > 0.01) {
            q.sim.vx += (dx / d) * 8.5;
            q.sim.origin += (dz / d) * 8.5;
            q.stun = 0.28;
            fx({ x: q.sim.x, y: q.sim.y, z: q.sim.z }, 0xffc900);
          }
        }
      }

      if (t > 1.2 && (Math.abs(s.x) > 6.6 * b.space || Math.abs(s.z) > 6.6 * b.space)) {
        s.hp = 0;
        fx({ x: s.x, y: -0.5, z: s.z }, 0x33ffee);
      }
      p.face = s.angle;
      p.metric = -t;
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  if (game === "spotlight") {
    const beams = [
      spotlightBeam(seed, 0, t),
      spotlightBeam(seed, 1, t),
      spotlightBeam(seed, 2, t),
    ];
    const hitCrate = (x: number, z: number) =>
      spotlightCrates.some(([cx, cz]) => Math.abs(x - cx) < 1.2 && Math.abs(z - cz) < 1.2);

    for (const p of players) {
      const s = p.sim;
      s.delay -= dt;
      s.clock -= dt;
      p.cool -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");
      let shove = p.taps.has("KeyF");

      if (p.bot) {
        const danger = beams.find((bm) => Math.hypot(s.x - bm.x, s.z - bm.z) < bm.r + 1.0);
        if (danger) {
          h = s.x - danger.x;
          v = -(s.z - danger.z);
          dash = true;
        } else if (b.ore.length) {
          const key = [...b.ore].sort(
            (a, c) =>
              Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(c.x - s.x, c.z - s.z),
          )[0];
          h = key.x - s.x;
          v = -(key.z - s.z);
        }
      }

      if (dash && p.cool <= 0) {
        p.cool = 1.45;
        s.delay = 0.18;
      }
      const len = Math.max(1, Math.hypot(h, v));
      const spd = s.delay > 0 ? 9.8 : 5.8;
      const nx = clamp(s.x + (h / len) * spd * dt, 9.6);
      const nz = clamp(s.z - (v / len) * spd * dt, 6.8);
      if (!hitCrate(nx, s.z)) s.x = nx;
      if (!hitCrate(s.x, nz)) s.z = nz;
      if (h || v) s.angle = Math.atan2(h, -v);

      // Collect golden keys
      const kIdx = b.ore.findIndex((o) => Math.hypot(o.x - s.x, o.z - s.z) < 1.05);
      if (kIdx >= 0) {
        s.points += 2;
        fx({ x: b.ore[kIdx].x, y: 1.0, z: b.ore[kIdx].z }, 0xffdc42);
        const nxt = b.ore[kIdx].index + 4;
        let rx = (roll(seed + nxt, 1) - 0.5) * 16;
        let rz = (roll(seed + nxt, 2) - 0.5) * 11;
        if (hitCrate(rx, rz)) rx = 0;
        b.ore[kIdx] = { x: rx, z: rz, index: nxt };
      }

      if (shove && s.clock <= 0 && t > 1.2) {
        s.clock = 0.9;
        for (const q of players) {
          if (q === p) continue;
          const dx = q.sim.x - s.x,
            dz = q.sim.z - s.z,
            d = Math.hypot(dx, dz);
          if (d < 1.8 && d > 0.01) {
            const tx = clamp(q.sim.x + (dx / d) * 1.8, 9.4);
            const tz = clamp(q.sim.z + (dz / d) * 1.8, 6.6);
            if (!hitCrate(tx, tz)) {
              q.sim.x = tx;
              q.sim.z = tz;
            }
            fx({ x: q.sim.x, y: 1.0, z: q.sim.z }, 0xffc900);
          }
        }
      }

      // Spotlight detection check
      const lit =
        t > 1.4 &&
        beams.some((bm) => Math.hypot(s.x - bm.x, s.z - bm.z) < bm.r);
      if (lit) s.charge += dt;
      else s.charge = Math.max(0, s.charge - dt * 0.35);
      if (s.charge >= 1.85) {
        s.hp = 0;
        fx({ x: s.x, y: 1.2, z: s.z }, 0xff4400);
      }
      p.face = s.angle;
      p.metric = -(s.points * 10 + t);
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  if (game === "roulette") {
    const { round, phase, bad, dropped } = rouletteState(seed, t);
    for (const p of players) {
      const s = p.sim;
      s.delay -= dt;
      s.clock -= dt;
      p.cool -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");
      let shove = p.taps.has("KeyF");

      const myZone = rouletteZone(s.x, s.z);

      if (p.bot) {
        if (phase >= 0 && (phase < 1 || dropped) && bad.includes(myZone)) {
          const safeZone = rouletteCells.reduce((best, c, i) => {
            const prev = rouletteCells[best];
            return !bad.includes(i) && (!prev || Math.hypot(c.x-s.x,c.z-s.z) < Math.hypot(prev.x-s.x,prev.z-s.z)) ? i : best;
          }, -1);
          const c = zoneCenter(safeZone);
          h = c.x - s.x;
          v = -(c.z - s.z);
          dash = phase > 0.55;
        } else {
          const c = zoneCenter(myZone);
          h = c.x + Math.sin(t + p.id) * 1.1 - s.x;
          v = -(c.z + Math.cos(t + p.id) * 1.1 - s.z);
        }
      }

      if (dash && p.cool <= 0) {
        p.cool = 1.4;
        s.delay = 0.18;
      }
      const len = Math.max(1, Math.hypot(h, v));
      const spd = s.delay > 0 ? 10.2 : 6.0;
      s.x = clamp(s.x + (h / len) * spd * dt, 8.6);
      s.z = clamp(s.z - (v / len) * spd * dt, 6.2);
      if (h || v) s.angle = Math.atan2(h, -v);

      if (shove && s.clock <= 0 && t > 1.2) {
        s.clock = 0.9;
        for (const q of players) {
          if (q === p) continue;
          const dx = q.sim.x - s.x,
            dz = q.sim.z - s.z,
            d = Math.hypot(dx, dz);
          if (d < 1.85 && d > 0.01) {
            q.sim.x = clamp(q.sim.x + (dx / d) * 1.9, 8.6);
            q.sim.z = clamp(q.sim.z + (dz / d) * 1.9, 6.2);
            fx({ x: q.sim.x, y: 1.0, z: q.sim.z }, 0xffc900);
          }
        }
      }

      if (dropped && bad.includes(rouletteZone(s.x, s.z)) && s.origin!==round+1) {
        fx({ x: s.x, y: 0.2, z: s.z }, 0xff4400);
        s.origin=round+1;
        s.hp--;
        if(s.hp){
          const safe=rouletteCells.map((_, i) => i).filter(k=>!bad.includes(k));
          const center=zoneCenter(safe[p.id%safe.length]);
          s.x=center.x;s.z=center.z;
        }
      }
      p.face = s.angle;
      p.metric = -s.hp * 100 - t;
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  if (game === "boulder") {
    // Giant boulder rolls steadily behind players along -Z!
    const boulderZ = rockZ(t);
    for (const p of players) {
      const s = p.sim;
      if (p.finishTime) continue;
      s.delay -= dt;
      s.clock -= dt;
      p.stun -= dt;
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
          const lz = boulderLogZ(seed, k);
          if (lz < s.z && s.z - lz < 3.6) {
            const lt = boulderLogLane(seed, k);
            if (lt === 0) jump = true;
            else if (lt === 1) h = 1;
            else h = -1;
            break;
          }
        }
      }
      if (dash && p.cool <= 0 && p.stun <= 0) {
        p.cool = 1.5;
        s.delay = 0.19;
      }
      if (jump && s.y <= 0.72 && p.stun <= 0) s.vy = 9.0;
      s.vy -= 23 * dt;
      s.y = Math.max(0.68, s.y + s.vy * dt);
      if (s.y <= 0.68) s.vy = 0;

      const spd = p.stun > 0 ? 2.2 : s.delay > 0 ? 10.2 : 6.1;
      s.x = clamp(s.x + h * 5.6 * dt, 4.1);
      s.z = Math.min(boulderZ + 2, s.z - Math.max(0, v) * spd * dt);
      if (h || v) s.angle = Math.atan2(h, -Math.max(0.2, v));

      // Obstacle hit (trip-log or side ruin)
      for (let k = 0; k < 14; k++) {
        const lz = boulderLogZ(seed, k);
        if (Math.abs(s.z - lz) < 0.65 && p.stun <= 0) {
          const lt = boulderLogLane(seed, k);
          const hit =
            (lt === 0 && s.y < 1.25) ||
            (lt === 1 && s.x < 0.3) ||
            (lt === 2 && s.x > -0.3);
          if (hit) {
            p.stun = 0.65;
            fx({ x: s.x, y: 0.9, z: s.z }, 0xff8844);
          }
        }
      }

      if (shove && s.clock <= 0 && t > 1.2) {
        s.clock = 1.0;
        for (const q of players) {
          if (q === p) continue;
          if (Math.hypot(q.sim.x - s.x, q.sim.z - s.z) < 1.75) {
            q.stun = 0.45;
            fx({ x: q.sim.x, y: 1.0, z: q.sim.z }, 0xffc900);
          }
        }
      }

      if (t > 1.5 && s.z > boulderZ - 2.3) {
        s.hp = 0;
        fx({ x: s.x, y: 1.0, z: s.z }, 0xff4400);
      }
      if (-s.z >= 175) {
        p.finishTime = t;
        fx({ x: s.x, y: 1.5, z: s.z }, 0x33ffee);
      }
      p.face = s.angle;
      p.metric = p.finishTime || 100 + Math.max(0, 175 + s.z);
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  if (game === "pendulum") {
    const { longA, shortA } = clockHands(t);
    const { gp, list: gears } = clockGears(seed, t);

    for (const p of players) {
      const s = p.sim;
      s.guard -= dt;
      s.clock -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let jump = p.taps.has("Space");
      let shove = p.taps.has("KeyF");

      if (p.bot) {
        h = Math.cos(t * 0.7 + p.id) * 0.8 - s.x * 0.1;
        v = Math.sin(t * 0.7 + p.id) * 0.8 + s.z * 0.1;
        const dLong = Math.abs(s.x * Math.sin(longA + 0.2) - s.z * Math.cos(longA + 0.2));
        const dShort = Math.abs(s.x * Math.sin(shortA - 0.2) - s.z * Math.cos(shortA - 0.2));
        if (dLong < 0.75 || (dShort < 0.75 && Math.hypot(s.x, s.z) < 5.2)) jump = true;
      }

      if (jump && s.y <= 0.72) s.vy = 9.1;
      s.vy -= 23 * dt;
      s.y = Math.max(0.68, s.y + s.vy * dt);
      if (s.y <= 0.68) s.vy = 0;

      const len = Math.max(1, Math.hypot(h, v));
      s.x += (h / len) * 5.9 * dt;
      s.z -= (v / len) * 5.9 * dt;
      const r = Math.hypot(s.x, s.z);
      if (r > 7.7) {
        s.x = (s.x / r) * 7.7;
        s.z = (s.z / r) * 7.7;
      }
      if (r < 1.25 && r > 0.01) {
        s.x = (s.x / r) * 1.25;
        s.z = (s.z / r) * 1.25;
      }
      if (h || v) s.angle = Math.atan2(h, -v);

      if (shove && s.clock <= 0 && t > 1.2) {
        s.clock = 0.9;
        for (const q of players) {
          if (q === p) continue;
          const dx = q.sim.x - s.x,
            dz = q.sim.z - s.z,
            d = Math.hypot(dx, dz);
          if (d < 1.8 && d > 0.01) {
            q.sim.x = clamp(q.sim.x + (dx / d) * 1.6, 7.5);
            q.sim.z = clamp(q.sim.z + (dz / d) * 1.6, 7.5);
            fx({ x: q.sim.x, y: 1.0, z: q.sim.z }, 0xffc900);
          }
        }
      }

      if (t > 1.6 && s.guard <= 0 && s.y < 1.28) {
        const hitLong = Math.abs(s.x * Math.sin(longA) - s.z * Math.cos(longA)) < 0.44;
        const hitShort =
          r < 5.3 && Math.abs(s.x * Math.sin(shortA) - s.z * Math.cos(shortA)) < 0.44;
        const hitGear =
          gp > 0.72 &&
          gp < 0.82 &&
          gears.some(({ gx, gz }) => Math.hypot(s.x - gx, s.z - gz) < 1.45);
        if (hitLong || hitShort || hitGear) {
          s.hp--;
          s.guard = 1.3;
          fx({ x: s.x, y: 1.0, z: s.z }, 0xff4400);
        }
      }
      p.face = s.angle;
      p.metric = -s.hp * 100 - t;
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  if (game === "crates") {
    // 5x5 warehouse grid: cell size 2.4 -> centers (-4.8..4.8)
    if (b.tiles[25] < 0) {
      const open: number[] = [];
      for (let i = 0; i < 25; i++) if (b.tiles[i] < 3) open.push(i);
      if (open.length) {
        const c = open[Math.floor(roll(seed + Math.floor(t * 17), open.length + 13) * open.length)];
        b.tiles[25] = c;
        b.tiles[26] = Math.max(44, Math.round(72 - t * 0.65)); // 1.2s -> 0.73s warning
      }
    } else {
      b.tiles[26]--;
      if (b.tiles[26] === 0) {
        const c = b.tiles[25];
        const cx = ((c % 5) - 2) * 2.4;
        const cz = (Math.floor(c / 5) - 2) * 2.4;
        b.tiles[c] = Math.min(3, b.tiles[c] + 1);
        fx({ x: cx, y: b.tiles[c] * 1.1, z: cz }, 0xff8844);
        // Crush check
        for (const p of players) {
          if (
            t > 1.5 &&
            p.sim.guard <= 0 &&
            Math.abs(p.sim.x - cx) < 1.1 &&
            Math.abs(p.sim.z - cz) < 1.1 &&
            p.sim.y < b.tiles[c] * 1.1 + 0.3
          ) {
            p.sim.hp--;
            p.sim.guard = 1.3;
            p.sim.y = b.tiles[c] * 1.1 + 0.85;
            fx({ x: p.sim.x, y: p.sim.y, z: p.sim.z }, 0xff4400);
          }
        }
        b.tiles[25] = -1;
      }
    }

    const star = b.ore[0];
    const cellHeight = (x: number, z: number) => {
      const gx = Math.max(0, Math.min(4, Math.round(x / 2.4 + 2)));
      const gz = Math.max(0, Math.min(4, Math.round(z / 2.4 + 2)));
      return b.tiles[gz * 5 + gx] * 1.1;
    };

    for (const p of players) {
      const s = p.sim;
      s.guard -= dt;
      s.clock -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let jump = p.taps.has("Space");
      let shove = p.taps.has("KeyF");

      if (p.bot) {
        const warnC = b.tiles[25];
        const wx = ((warnC % 5) - 2) * 2.4;
        const wz = (Math.floor(warnC / 5) - 2) * 2.4;
        if (warnC >= 0 && Math.hypot(s.x - wx, s.z - wz) < 2.2) {
          h = s.x - wx;
          v = -(s.z - wz);
        } else if (star) {
          h = star.x - s.x;
          v = -(star.z - s.z);
          if (cellHeight(s.x + Math.sign(h) * 1.2, s.z - Math.sign(v) * 1.2) > s.y - 0.6)
            jump = true;
        }
      }

      const curH = cellHeight(s.x, s.z) + 0.68;
      if (jump && s.y <= curH + 0.1) s.vy = 9.6;
      s.vy -= 23 * dt;
      s.y += s.vy * dt;

      const len = Math.max(1, Math.hypot(h, v));
      const nx = clamp(s.x + (h / len) * 5.8 * dt, 5.8);
      const nz = clamp(s.z - (v / len) * 5.8 * dt, 5.8);
      if (cellHeight(nx, s.z) + 0.45 <= s.y) s.x = nx;
      if (cellHeight(s.x, nz) + 0.45 <= s.y) s.z = nz;
      const newH = cellHeight(s.x, s.z) + 0.68;
      if (s.y <= newH) {
        s.y = newH;
        s.vy = 0;
      }
      if (h || v) s.angle = Math.atan2(h, -v);

      if (star && Math.hypot(s.x - star.x, s.z - star.z) < 1.2) {
        s.points += 3;
        fx({ x: star.x, y: s.y + 0.5, z: star.z }, 0xffdc42);
        const nxt = star.index + 1;
        const sc = Math.floor(roll(seed + nxt, 31) * 25);
        star.x = ((sc % 5) - 2) * 2.4;
        star.z = (Math.floor(sc / 5) - 2) * 2.4;
        star.index = nxt;
      }

      if (shove && s.clock <= 0 && t > 1.2) {
        s.clock = 0.9;
        for (const q of players) {
          if (q === p) continue;
          const dx = q.sim.x - s.x,
            dz = q.sim.z - s.z,
            d = Math.hypot(dx, dz);
          if (d < 1.75 && d > 0.01) {
            const tx = clamp(q.sim.x + (dx / d) * 1.4, 5.8);
            const tz = clamp(q.sim.z + (dz / d) * 1.4, 5.8);
            if (cellHeight(tx, q.sim.z) + 0.45 <= q.sim.y) q.sim.x = tx;
            if (cellHeight(q.sim.x, tz) + 0.45 <= q.sim.y) q.sim.z = tz;
            fx({ x: q.sim.x, y: q.sim.y, z: q.sim.z }, 0xffc900);
          }
        }
      }
      p.face = s.angle;
      p.metric = -(s.hp * 100 + s.points * 5);
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  if (game === "fishing") {
    // Move fish slowly & smoothly across lagoon
    for (let i = 0; i < b.ore.length; i++) {
      const f = b.ore[i];
      const kind = f.index % 8;
      const dir = f.index >= 8 ? 1 : -1;
      const spd = kind === 2 ? 4.2 : kind === 3 ? 3.1 : 2.5;
      f.x += dir * spd * dt;
      f.z += Math.sin(t * 2.1 + i * 2) * 1.15 * dt;
      if (f.x > 8.2) f.x = -8.2;
      if (f.x < -8.2) f.x = 8.2;
      f.z = clamp(f.z, 5.0);
    }

    for (const p of players) {
      const s = p.sim;
      s.delay -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let hook = p.taps.has("Space") || p.taps.has("KeyF");

      if (p.bot) {
        const best = b.ore
          .filter((f) => f.index % 8 !== 3)
          .sort(
            (a, c) =>
              Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(c.x - s.x, c.z - s.z),
          )[0];
        if (best) {
          h = clamp((best.x - s.x) * 1.2, 1);
          v = clamp(-(best.z - s.z) * 1.2, 1);
          hook = Math.hypot(best.x - s.x, best.z - s.z) < 0.95 && s.delay <= 0;
        }
      }

      const len = Math.max(1, Math.hypot(h, v));
      s.x = clamp(s.x + (h / len) * 5.8 * dt, 8.2);
      s.z = clamp(s.z - (v / len) * 5.8 * dt, 5.2);

      if (hook && s.delay <= 0) {
        s.delay = 0.65;
        const idx = b.ore.findIndex(
          (f) => Math.hypot(f.x - s.x, f.z - s.z) < 1.2,
        );
        if (idx >= 0) {
          const kind = b.ore[idx].index % 8;
          if (kind === 3) {
            s.points = Math.max(0, s.points - 1);
            fx({ x: s.x, y: 0.4, z: s.z }, 0xff4400);
          } else {
            s.points += kind === 2 ? 3 : 1;
            fx({ x: s.x, y: 0.5, z: s.z }, kind === 2 ? 0xffdc42 : 0x33ffee);
          }
          const nk = roll(seed + Math.floor(t * 13), idx) < 0.2 ? 3 : roll(seed + idx, Math.floor(t * 9)) < 0.4 ? 2 : 1;
          b.ore[idx] = {
            x: (idx % 2 ? -8.0 : 8.0),
            z: (roll(seed + idx, Math.floor(t * 7)) - 0.5) * 9,
            index: nk + (idx % 2 ? 8 : 0),
          };
        }
      }
      p.metric = -s.points;
    }
    return [];
  }

  if (game === "balloon") {
    for (const p of players) {
      const s = p.sim;
      s.guard -= dt;
      s.delay -= dt;
      s.clock -= dt;
      p.cool -= dt;
      let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
      let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
      let fire = p.taps.has("KeyF") || p.taps.has("Space");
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
          const distance = Math.hypot(h, v);
          fire = distance < 13 && s.delay <= 0;
          for (const { x, z, r } of balloonCover) {
            const dx = x - s.x, dz = z - s.z;
            const along = (dx * h - dz * v) / distance;
            const side = (dx * v + dz * h) / distance;
            if (along > 0 && along < distance && Math.abs(side) < r + .8) {
              fire = false;
              if (along < r + 2.5) {
                const turn = side > 0 ? -1 : 1;
                [h, v] = [h * .4 + turn * v, v * .4 - turn * h];
                break;
              }
            }
          }
        }
      }

      if (dash && p.cool <= 0) {
        p.cool = 1.4;
        s.clock = 0.21;
      }
      const len = Math.max(1, Math.hypot(h, v));
      const spd = s.clock > 0 ? 9.8 : 5.9;
      s.x = clamp(s.x + (h / len) * spd * dt, balloonArena.x);
      s.z = clamp(s.z - (v / len) * spd * dt, balloonArena.z);
      for (const { x, z, r } of balloonCover) {
        const dx = s.x - x, dz = s.z - z, d = Math.hypot(dx, dz);
        if (d < r + .8) {
          s.x = x + (d ? dx / d : 1) * (r + .8);
          s.z = z + (d ? dz / d : 0) * (r + .8);
        }
      }
      if (h || v) s.angle = Math.atan2(h, -v);

      if (t > 1.2 && fire && s.delay <= 0) {
        s.delay = 0.62;
        shots.push({
          owner: p.id,
          x: s.x + Math.sin(s.angle) * 0.7,
          z: s.z + Math.cos(s.angle) * 0.7,
          dx: Math.sin(s.angle) * 16.5,
          dz: Math.cos(s.angle) * 16.5,
          ttl: 1.15,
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
      const blocked = balloonCover.some(({ x, z, r }) => Math.hypot(sh.x - x, sh.z - z) <= r + .16);
      if (blocked) fx({ x: sh.x, y: .65, z: sh.z }, 0xffce52);
      if (blocked || sh.ttl <= 0 || Math.abs(sh.x) > balloonArena.x + .8 || Math.abs(sh.z) > balloonArena.z + .8) {
        shots.splice(i, 1);
        continue;
      }
      const victim = players.find(
        (q) =>
          q.id !== sh.owner &&
          q.sim.hp > 0 &&
          q.sim.guard <= 0 &&
          Math.hypot(q.sim.x - sh.x, q.sim.z - sh.z) < 0.85,
      );
      if (victim) {
        victim.sim.hp--;
        victim.sim.guard = 1.4;
        const owner = players.find((o) => o.id === sh.owner);
        if (owner) owner.sim.points++;
        fx({ x: victim.sim.x, y: 1.5, z: victim.sim.z }, 0xff4400);
        shots.splice(i, 1);
      }
    }
    return players.filter((p) => p.sim.hp <= 0);
  }

  // maze (Labirynt Minotaura)
  const gateOpen = Math.floor(t / 6) % 2;
  b.tiles[2] = gateOpen;
  const resting = (t - 1.5) % (8.5 + 2) >= 8.5;
  b.tiles[3] = Number(resting);
  let mx = (b.tiles[0] ?? 0) / 100;
  let mz = (b.tiles[1] ?? 0) / 100;
  const targetP = players
    .filter((p) => p.sim.hp > 0)
    .sort(
      (a, c) =>
        Math.hypot(a.sim.x - mx, a.sim.z - mz) - Math.hypot(c.sim.x - mx, c.sim.z - mz),
    )[0];
  if (!resting && targetP && t > 1.5) {
    const dx = targetP.sim.x - mx,
      dz = targetP.sim.z - mz,
      d = Math.max(0.01, Math.hypot(dx, dz));
    const minoSpeed = 4.9 + Math.min(1.2, t * 0.025);
    mx = clamp(mx + (dx / d) * minoSpeed * dt, 9.6);
    mz = clamp(mz + (dz / d) * minoSpeed * dt, 6.2);
  }
  b.tiles[0] = Math.round(mx * 100);
  b.tiles[1] = Math.round(mz * 100);

  const hitMaze = (x: number, z: number) =>
    mazeWalls.some(([wx, wz]) => Math.abs(x - wx) < 1.3 && Math.abs(z - wz) < 1.3) ||
    (gateOpen === 0 && Math.abs(x) < 0.65 && Math.abs(z) < 3.0) ||
    (gateOpen === 1 && Math.abs(z) < 0.65 && Math.abs(x) < 3.6);

  for (const p of players) {
    const s = p.sim;
    s.guard -= dt;
    s.delay -= dt;
    s.clock -= dt;
    p.cool -= dt;
    let h = held(p, "KeyD", "ArrowRight") - held(p, "KeyA", "ArrowLeft");
    let v = held(p, "KeyW", "ArrowUp") - held(p, "KeyS", "ArrowDown");
    let dash = p.taps.has("ShiftLeft") || p.taps.has("ShiftRight");
    let shove = p.taps.has("KeyF");

    if (p.bot) {
      if (!resting && Math.hypot(s.x - mx, s.z - mz) < 3.2) {
        h = s.x - mx;
        v = -(s.z - mz);
        dash = true;
      } else if (b.ore.length) {
        const rel = [...b.ore].sort(
          (a, c) =>
            Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(c.x - s.x, c.z - s.z),
        )[0];
        h = rel.x - s.x;
        v = -(rel.z - s.z);
      }
    }

    if (dash && p.cool <= 0) {
      p.cool = 1.45;
      s.delay = 0.19;
    }
    const len = Math.max(1, Math.hypot(h, v));
    const spd = s.delay > 0 ? 10.2 : 5.9;
    if (hitMaze(s.x, s.z)) {
      // Eject cleanly if a shifting gate closes right on top of the player
      if (gateOpen === 0 && Math.abs(s.x) < 0.65 && Math.abs(s.z) < 3.0)
        s.x = (s.x >= 0 ? 1 : -1) * 0.72;
      if (gateOpen === 1 && Math.abs(s.z) < 0.65 && Math.abs(s.x) < 3.6)
        s.z = (s.z >= 0 ? 1 : -1) * 0.72;
    }
    const nx = clamp(s.x + (h / len) * spd * dt, 10.2);
    const nz = clamp(s.z - (v / len) * spd * dt, 6.8);
    if (!hitMaze(nx, s.z)) s.x = nx;
    if (!hitMaze(s.x, nz)) s.z = nz;
    if (h || v) s.angle = Math.atan2(h, -v);

    // Collect relics
    const rIdx = b.ore.findIndex((o) => Math.hypot(o.x - s.x, o.z - s.z) < 1.1);
    if (rIdx >= 0) {
      s.points += 2;
      fx({ x: b.ore[rIdx].x, y: 1.0, z: b.ore[rIdx].z }, 0xffdc42);
      const nxt = b.ore[rIdx].index + 5;
      let rx = (roll(seed + nxt, 3) - 0.5) * 18;
      let rz = (roll(seed + nxt, 7) - 0.5) * 12;
      if (hitMaze(rx, rz)) {
        rx = -8.5;
        rz = 5.2;
      }
      b.ore[rIdx] = { x: rx, z: rz, index: nxt };
    }

    if (shove && s.clock <= 0 && t > 1.2) {
      s.clock = 0.9;
      for (const q of players) {
        if (q === p) continue;
        const dx = q.sim.x - s.x,
          dz = q.sim.z - s.z,
          d = Math.hypot(dx, dz);
        if (d < 1.8 && d > 0.01) {
          const tx = clamp(q.sim.x + (dx / d) * 1.6, 10.0);
          const tz = clamp(q.sim.z + (dz / d) * 1.6, 6.6);
          if (!hitMaze(tx, tz)) {
            q.sim.x = tx;
            q.sim.z = tz;
          }
          fx({ x: q.sim.x, y: 1.0, z: q.sim.z }, 0xffc900);
        }
      }
    }

    if (!resting && t > 1.6 && s.guard <= 0 && Math.hypot(s.x - mx, s.z - mz) < 1.35) {
      s.hp--;
      s.guard = 1.5;
      fx({ x: s.x, y: 1.1, z: s.z }, 0xff4400);
    }
    p.face = s.angle;
    p.metric = -(s.hp * 100 + s.points * 8);
  }
  return players.filter((p) => p.sim.hp <= 0);
}
