import type { Game } from "./rules";

// The extra margin on fixed decks keeps scenery and hazards at their native coordinates.
export const rings: Partial<Record<Game, number>> = {
  blade: 7.5, cannon: 7.8, gladiator: 7.8, pinball: 7.8, pendulum: 7.7, magnet: 8.4,
};
export const reactor=[10.9,7.65] as const;
export const boxes: Partial<Record<Game, [number, number]>> = {
  laser: [6.2, 6.5], meteor: [9.2, 7.5], dodge: [9.4, 7.2],
};
const decks = new Set<Game>(["ice","beach","beacon","pulse","castle","sumo","bumper","seesaw"]);
const timeShrinkOnly = new Set<Game>(["ice", "bumper", "sumo"]);

export function spaceFor(game: Game, n: number) {
  if (game === "vault") return .95+.017*n;
  if (game==="pulse" || game==="castle" || game==="beacon")return .94+.026*n;
  if (rings[game] || boxes[game]) return 0.8 + 0.02 * Math.min(10, n);
  if (!decks.has(game)) return 1;
  return n >= 8 ? Math.sqrt(n / 8) : 0.72 + n * 0.035;
}

// Never move an edge abruptly when several people leave at once.
export class RoundSpace {
  factor = 1;
  target = 1;
  initial = 1;
  warning = 0;
  reset(game: Game, n: number) {
    this.initial = this.target = this.factor = spaceFor(game, n);
    this.warning = 0;
  }
  advance(game: Game, n: number, dt: number) {
    if (timeShrinkOnly.has(game)) return;
    const next = spaceFor(game, n);
    if (next < this.target) {
      if (this.factor === this.target) this.warning = 0.85;
      this.target = next;
    }
    if (this.warning > 0) this.warning = Math.max(0, this.warning - dt);
    else this.factor = Math.max(this.target, this.factor - dt * 0.068);
  }
}
