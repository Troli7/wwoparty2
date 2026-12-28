import type { Game } from "./rules";

export const challengeRounds = 25;
export const betRounds = [4, 8, 12, 17, 20, 24];
export const decreeRounds = [3, 7, 13, 18, 22];

export const duelGames: Game[] = [
  "sumo",
  "blade",
  "dodge",
  "meteor",
  "cannon",
  "pinball",
  "laser",
  "duel",
  "magnet",
  "gladiator",
  "bumper",
  "sniper",
];

// Extended 1v1-compatible pool for the 25th-round bracket tournament (up to 9 matches without repeats)
export const tournamentGames: Game[] = [
  ...duelGames,
  "ice",
  "castle",
  "beacon",
  "pulse",
  "vault",
  "crown",
  "tron",
  "roulette",
  "pendulum",
  "balloon",
  "corsairs",
];

export type Special =
  | "court"
  | "mask"
  | "bet"
  | "betray"
  | "glove"
  | "double"
  | "silence"
  | "tournament";

export type DecreeId = "bounty" | "pact" | "vabanque" | "jackpot";
export type TwistId = "eclipse" | "turbo" | "mirror";

export const decreeInfo: Record<
  DecreeId,
  { icon: string; title: string; desc: string }
> = {
  bounty: {
    icon: "💀",
    title: "List Gończy",
    desc: "Każdy, kto wyprzedzi lidera tabeli ogólnej w tej rundzie, dostaje +60 pkt!",
  },
  pact: {
    icon: "🤝",
    title: "Pakt Krwi",
    desc: "Dwóch losowych graczy łączy siły i dzieli się po równo punktami z tej rundy.",
  },
  vabanque: {
    icon: "🔥",
    title: "Va Banque",
    desc: "Top 2 tej rundy zgarnia ×1,5 punktów, ale dolna połowa dostaje 0 pkt!",
  },
  jackpot: {
    icon: "👑",
    title: "Złota Stawka",
    desc: "Zwycięzca tej rundy zgarnia dodatkowe +80 pkt premii!",
  },
};

export const twistInfo: Record<
  TwistId,
  { icon: string; title: string; desc: string; duration: number }
> = {
  eclipse: {
    icon: "🌑",
    title: "ZAĆMIENIE",
    desc: "Arena pogrąża się w mroku — widać tylko krąg światła wokół postaci!",
    duration: 11,
  },
  turbo: {
    icon: "⚡",
    title: "TURBO",
    desc: "Tempo całej rundy przyspiesza o 20%!",
    duration: 10,
  },
  mirror: {
    icon: "🪞",
    title: "LUSTRO",
    desc: "Sterowanie lewo / prawo (A ↔ D) odwrócone na 8 sekund!",
    duration: 8,
  },
};

export const allDecrees: DecreeId[] = ["bounty", "pact", "vabanque", "jackpot"];
export const allTwists: TwistId[] = ["eclipse", "turbo", "mirror"];

export function drawDecrees(round: number, seed: number): [DecreeId, DecreeId] {
  const pool = [...allDecrees];
  const i1 = Math.abs(seed + round * 17) % pool.length;
  const first = pool.splice(i1, 1)[0];
  const i2 = Math.abs(seed * 3 + round * 31) % pool.length;
  const second = pool[i2];
  return [first, second];
}

export type Slot = { kind: Special; actor?: number };
export type HistoryRow = {
  game: Game;
  special?: Special;
  decree?: DecreeId;
  scores: {
    spectator: boolean;
    id: number;
    name: string;
    score: number;
    gain: number;
    delta: number;
    bet: number;
    target?: number;
  }[];
};

export function schedule(ids: number[]) {
  const slots = new Map<number, Slot>([
    [11, { kind: "double" }],
    [21, { kind: "silence" }],
    [challengeRounds, { kind: "tournament" }],
  ]);
  for (const n of betRounds) slots.set(n, { kind: "bet" });
  const free = Array.from(
    { length: challengeRounds - 2 },
    (_, i) => i + 2,
  ).filter((n) => !slots.has(n));
  const take = () => free.splice(Math.floor(Math.random() * free.length), 1)[0];
  slots.set(take(), {
    kind: "glove",
    actor: ids[Math.floor(Math.random() * ids.length)],
  });
  slots.set(take(), { kind: "court" });
  slots.set(take(), { kind: "mask" });
  for (const actor of ids) {
    const slot = take();
    if (slot !== undefined) slots.set(slot, { kind: "betray", actor });
  }
  return slots;
}

type Competitor = { id: number; gain: number; score: number; delta: number };
export function steal(players: Competitor[], actor: number, target: number) {
  const thief = players.find((p) => p.id === actor),
    victim = players.find((p) => p.id === target);
  if (!thief || !victim || thief.gain <= victim.gain) return;
  thief.delta = victim.gain;
  victim.delta = -victim.gain;
  thief.score += victim.gain;
  victim.score -= victim.gain;
}

export function duelReward(players: Competitor[]) {
  const top = Math.max(...players.map((p) => p.gain));
  const winners = players.filter((p) => p.gain === top);
  for (const p of players) {
    p.score -= p.gain;
    p.gain = p.gain === top ? 100 / winners.length : 0;
    p.score += p.gain;
  }
}

// ---------------------------------------------------------------------------
// Round 25: 1v1 Seeded Single-Elimination Tournament Bracket (Points ×4)
// ---------------------------------------------------------------------------
export type BracketMatch = {
  id: number;
  stage: number; // 0 = play-in, 1 = QF, 2 = SF, 3 = Final (normalized to stages[])
  stageLabel: string;
  a: number; // player id or -1 if TBD
  b: number; // player id or -1 if TBD
  fromA?: number; // match id feeding slot a
  fromB?: number; // match id feeding slot b
  game: Game;
  winner: number; // -1 if not played yet
  loser: number; // -1 if not played yet
};

export type TournamentState = {
  seeds: number[]; // player ids ordered by pre-round-25 overall standings (best first)
  matches: BracketMatch[];
  current: number; // index into matches currently being played or about to play
  eliminatedOrder: number[]; // player ids in order of elimination (first eliminated first)
  done: boolean;
};

function pickTournamentGames(count: number, used: Game[]): Game[] {
  const fresh = tournamentGames.filter((g) => !used.includes(g));
  const rest = tournamentGames.filter((g) => used.includes(g));
  const shuffle = <T>(arr: T[]) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const pool = [...shuffle(fresh), ...shuffle(rest)];
  const out: Game[] = [];
  for (let i = 0; i < count; i++) out.push(pool[i % pool.length]);
  return out;
}

// Standard seeded bracket slot order for power-of-2 size S (2, 4, 8, 16)
function seedOrder(size: number): number[] {
  let order = [0, 1];
  while (order.length < size) {
    const nextSize = order.length * 2;
    const next: number[] = [];
    for (const s of order) {
      next.push(s, nextSize - 1 - s);
    }
    order = next;
  }
  return order;
}

export function buildBracket(seededIds: number[], used: Game[]): TournamentState {
  const n = Math.max(2, seededIds.length);
  let size = 2;
  while (size < n) size *= 2;
  const totalRounds = Math.round(Math.log2(size)); // 1 (2p), 2 (3-4p), 3 (5-8p), 4 (9-10p)
  const slots = seedOrder(size).map((idx) => (idx < n ? seededIds[idx] : -1));

  const stageName = (roundsFromEnd: number) =>
    roundsFromEnd === 0
      ? "FINAŁ"
      : roundsFromEnd === 1
        ? "PÓŁFINAŁ"
        : roundsFromEnd === 2
          ? "ĆWIERĆFINAŁ"
          : "RUNDA WSTĘPNA";

  // Build tree bottom-up, skipping BYE matches by promoting the present player directly!
  type Node = { player: number; matchId?: number };
  let nodes: Node[] = slots.map((id) => ({ player: id }));
  const matches: BracketMatch[] = [];
  const gamesNeeded = n - 1;
  const picked = pickTournamentGames(gamesNeeded, used);
  let gameIdx = 0;

  for (let r = 0; r < totalRounds; r++) {
    const nextNodes: Node[] = [];
    const roundsFromEnd = totalRounds - 1 - r;
    const label = stageName(roundsFromEnd);
    for (let i = 0; i < nodes.length; i += 2) {
      const left = nodes[i];
      const right = nodes[i + 1];
      const leftEmpty = left.player === -1 && left.matchId === undefined;
      const rightEmpty = right.player === -1 && right.matchId === undefined;
      if (leftEmpty && rightEmpty) {
        nextNodes.push({ player: -1 });
      } else if (rightEmpty) {
        nextNodes.push(left); // BYE
      } else if (leftEmpty) {
        nextNodes.push(right); // BYE
      } else {
        const id = matches.length;
        matches.push({
          id,
          stage: r,
          stageLabel: label,
          a: left.player,
          b: right.player,
          fromA: left.matchId,
          fromB: right.matchId,
          game: picked[gameIdx++ % picked.length],
          winner: -1,
          loser: -1,
        });
        nextNodes.push({ player: -1, matchId: id });
      }
    }
    nodes = nextNodes;
  }

  return {
    seeds: [...seededIds],
    matches,
    current: 0,
    eliminatedOrder: [],
    done: false,
  };
}

export function advanceBracket(
  state: TournamentState,
  winnerId: number,
): boolean {
  const m = state.matches[state.current];
  if (!m || state.done) return true;
  const loserId = m.a === winnerId ? m.b : m.a;
  m.winner = winnerId;
  m.loser = loserId;
  if (loserId >= 0) state.eliminatedOrder.push(loserId);

  // Propagate winner to downstream match
  for (const next of state.matches) {
    if (next.fromA === m.id) next.a = winnerId;
    if (next.fromB === m.id) next.b = winnerId;
  }

  // Advance pointer to next unplayed match
  const nextIdx = state.matches.findIndex((x) => x.winner === -1);
  if (nextIdx === -1) {
    state.done = true;
    return true;
  }
  state.current = nextIdx;
  return false;
}

// Returns map playerId -> placement (1 = champion, 2 = runner-up, ..., n = earliest eliminated)
export function tournamentPlacements(state: TournamentState): Map<number, number> {
  const result = new Map<number, number>();
  const finalMatch = state.matches[state.matches.length - 1];
  if (!finalMatch || finalMatch.winner === -1) return result;
  const ordered: number[] = [finalMatch.winner];
  // Eliminated later = higher rank (so reverse eliminatedOrder)
  for (let i = state.eliminatedOrder.length - 1; i >= 0; i--) {
    const id = state.eliminatedOrder[i];
    if (!ordered.includes(id)) ordered.push(id);
  }
  ordered.forEach((id, idx) => result.set(id, idx + 1));
  return result;
}
