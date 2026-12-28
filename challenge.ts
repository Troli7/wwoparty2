import type { Game } from "./rules";

export const challengeRounds = 25;
export const betRounds = [4, 8, 12, 17, 20, 24];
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
export type Special =
  "court" | "mask" | "bet" | "betray" | "glove" | "double" | "silence" | "supper";
export type Slot = { kind: Special; actor?: number };
export type HistoryRow = {
  game: Game;
  special?: Special;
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
    [challengeRounds, { kind: "supper" }],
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
  slots.set(take(), {kind:"court"});
  slots.set(take(), {kind:"mask"});
  for (const actor of ids) slots.set(take(), { kind: "betray", actor });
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
