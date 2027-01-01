import type { Driver } from "./simulation";
import type { board } from "./festival";

type Board = ReturnType<typeof board>;
type Fx = (position: { x: number; y: number; z: number }, color: number) => void;
type Move = { action: "play"; cards: number[] } | { action: "check" | "pass" };
type Trial = {
  hands: Map<number, number[]>;
  claim: number[];
  deadline: number;
  botAt: number;
  pending?: Move;
};

// Public board: actor, rank, turn token, seconds, claimant, quantity, phase,
// penalized player, winner, then (only during a verdict) the challenged cards.
export const courtPhase = { play: 0, last: 1, lie: 2, truth: 3, done: 4 } as const;
export const courtRanks = ["As", "Król", "Dama", "Joker"];
const trials = new WeakMap<Board, Trial>();
const cutoff = 89.95;
const joker = 3;
const active = (p: Driver) => !p.out && p.sim.hp > 0;
const matches = (card: number, rank: number) => card === rank || card === joker;
const random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
const pick = (n: number) => Math.floor(random() * n);

export function spawnLiars(s: Driver["sim"], i: number, n: number) {
  // Leave the far end of the bench open to the judge.
  const a = n > 1 ? (i / (n - 1) - 0.5) * 4.55 : 0;
  Object.assign(s, {
    x: 6.15 * Math.sin(a), z: 3.65 * Math.cos(a) + 0.25, y: 0.68,
    angle: Math.atan2(-Math.sin(a), -Math.cos(a)),
    slot: i, hp: 3, points: 5,
  });
}

export function liarsHand(b: Board, id: number): number[] {
  return trials.get(b)?.hands.get(id)?.slice() ?? [];
}

export function liarsDone(b: Board) {
  return b.tiles[6] === courtPhase.done;
}

function beginTurn(b: Board, trial: Trial, actor: Driver, t: number) {
  const a = b.tiles;
  const last = a[6] === courtPhase.last;
  a[0] = actor.id;
  a[2]++;
  a[3] = last ? 4 : 7;
  trial.deadline = t + a[3];
  trial.botAt = t + 1.15 + random() * 0.95;
  trial.pending = undefined;
}

function deal(players: Driver[], b: Board, t: number): Trial {
  // Six copies of each rank and two jokers per pack. Never use the room seed.
  const deck = Array.from({ length: 20 * Math.ceil(players.length / 4) },
    (_, i) => Math.floor((i % 20) / 6));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = pick(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const hands = new Map(players.map(p => [p.id, deck.splice(-5)]));
  const trial: Trial = { hands, claim: [], deadline: 0, botAt: 0 };
  trials.set(b, trial);
  b.tiles = [-1, pick(3), pick(2 ** 32), 0, -1, 0, courtPhase.play, -1, -1];
  if (players.length) beginTurn(b, trial, players[pick(players.length)], t);
  return trial;
}

export function liarsAction(players: Driver[], b: Board, id: number, data: unknown): void {
  const trial = trials.get(b);
  const a = b.tiles;
  if (!trial || trial.pending || !data || typeof data !== "object" || id !== a[0] ||
      !players.some(p => p.id === id && !p.bot && active(p))) return;
  const { action, cards, turn } = data as Record<string, unknown>;
  if (turn !== a[2] || (a[6] !== courtPhase.play && a[6] !== courtPhase.last)) return;
  if (action === "check" && trial.claim.length) trial.pending = { action };
  else if (action === "pass" && a[6] === courtPhase.last) trial.pending = { action };
  else if (action === "play" && a[6] === courtPhase.play) {
    const hand = trial.hands.get(id);
    if (!hand || !Array.isArray(cards) || !cards.length || cards.length > 3) return;
    const indices = Array.from(cards);
    if (new Set(indices).size !== indices.length ||
        !indices.every(i => Number.isInteger(i) && i >= 0 && i < hand.length)) return;
    trial.pending = { action, cards: indices };
  }
}

// A bot knows its own cards and the public declaration. A short hand makes
// winning by bluff attractive, but large declarations invite scrutiny.
function botMove(hand: number[], a: number[], hp: number): Move {
  const good: number[] = [], bad: number[] = [];
  hand.forEach((card, i) => (matches(card, a[1]) ? good : bad).push(i));
  if (a[6] === courtPhase.last)
    return { action: random() < 0.93 ? "check" : "pass" };
  const suspicion = 0.05 + 0.16 * (a[5] - 1) + 0.055 * good.length + (good.length ? 0 : 0.18);
  if (a[5] && random() < suspicion * (hp === 1 ? 0.57 : 1)) return { action: "check" };
  const cards = good.slice(0, 3);
  if (bad.length && cards.length < 3 && (!cards.length || random() < 0.24)) {
    if (cards.length + 1 === hand.length && cards.length && random() < 0.85)
      return { action: "play", cards };
    cards.push(bad[pick(bad.length)]);
  }
  return { action: "play", cards };
}

function resolve(trial: Trial, a: number[], move: Move, actor: Driver,
                 previous: Driver | undefined, t: number, fx: Fx) {
  if (move.action === "play") {
    const hand = trial.hands.get(actor.id)!;
    trial.claim = move.cards.map(i => hand[i]);
    trial.hands.set(actor.id, hand.filter((_, i) => !move.cards.includes(i)));
    a[4] = actor.id;
    a[5] = trial.claim.length;
    a[6] = hand.length === a[5] ? courtPhase.last : courtPhase.play;
    return;
  }
  if (!previous) return;
  const last = a[6] === courtPhase.last;
  if (move.action === "pass") {
    a[8] = previous.id;
    return;
  }
  const lied = trial.claim.some(c => !matches(c, a[1]));
  const guilty = lied ? previous : actor;
  if (lied) trial.hands.get(previous.id)!.push(...trial.claim);
  else if (last) a[8] = previous.id;
  guilty.sim.hp--;
  fx(guilty.sim, 0xff4154);
  a[6] = lied ? courtPhase.lie : courtPhase.truth;
  a[7] = guilty.id;
  a.push(...trial.claim);
  trial.claim = [];
  trial.deadline = t + 1.85;
}

export function simulateLiars<P extends Driver>(
  players: P[], t: number, _seed: number, b: Board, fx: Fx,
): P[] {
  if (liarsDone(b)) return [];
  const live = players.filter(active).sort((p, q) => p.sim.slot - q.sim.slot);
  const trial = trials.get(b) ?? deal(live, b, t);
  const a = b.tiles;
  const next = (id: number) => live[(live.findIndex(p => p.id === id) + 1) % live.length];
  const inVerdict = () => a[6] === courtPhase.lie || a[6] === courtPhase.truth;
  if (live.length > 1 && a[8] === -1) {
    const actor = live.find(p => p.id === a[0]);
    const previous = live.find(p => p.id === a[4]);
    if (inVerdict()) {
      if (t >= trial.deadline) {
        // The challenger leads the next declaration, unless eliminated.
        a[1] = (a[1] + 1 + pick(2)) % 3;
        a[4] = a[7] = -1;
        a[5] = 0;
        a[6] = courtPhase.play;
        a.length = 9;
        beginTurn(b, trial, actor ?? live[0], t);
      }
    } else if (!actor || (a[5] && !previous)) {
      // If a player leaves, never check an absent claimant or one's own play.
      const replacement = actor ?? next(a[4]);
      if (!previous || replacement === previous) {
        trial.claim = [];
        a[4] = -1;
        a[5] = 0;
        a[6] = courtPhase.play;
      }
      beginTurn(b, trial, replacement, t);
    } else {
      const hand = trial.hands.get(actor.id)!;
      let move = trial.pending;
      trial.pending = undefined;
      // Resolve an already received decision before the round clock expires.
      if (!move && t < cutoff) {
        if (actor.bot && t >= trial.botAt) move = botMove(hand, a, actor.sim.hp);
        else if (t >= trial.deadline) {
          const index = hand.findIndex(c => matches(c, a[1]));
          move = a[6] === courtPhase.last ? { action: "pass" }
            : { action: "play", cards: [Math.max(0, index)] };
        }
      }
      if (move) {
        resolve(trial, a, move, actor, previous, t, fx);
        if (move.action === "play") beginTurn(b, trial, next(actor.id), t);
        if (!active(actor)) a[0] = next(actor.id).id;
      }
    }
  }
  const lost = live.filter(p => !active(p));
  const remaining = live.filter(active);
  if (remaining.length === 1) a[8] = remaining[0].id;
  if (t >= cutoff && a[6] === courtPhase.last) a[8] = a[4];
  for (const p of live) {
    const s = p.sim;
    s.points = trial.hands.get(p.id)!.length;
    p.face = s.angle;
    p.metric = p.id === a[8] ? -1 : (3 - s.hp) * 6 + s.points;
  }
  if (remaining.length < 2 || t >= cutoff ||
      (a[8] !== -1 && (!inVerdict() || t >= trial.deadline))) {
    a.length = 9;
    a[6] = courtPhase.done;
    a[0] = -1;
    a[3] = 0;
  } else {
    a[3] = Math.max(0, Math.ceil(100 * (Math.min(cutoff, trial.deadline) - t)) / 100);
  }
  return lost;
}
