export const maxPlayers = 10;
export const placementPoints = [100, 80, 65, 50, 40, 30, 25, 20, 15, 10] as const;

// A slot belongs to a side, even when room IDs are sparse or shuffled.
export function rowOffset(slot: number, size: number) {
  return slot - (size - 1) / 2;
}

export function teamPace(team: number, red: number, blue: number) {
  if (red + blue !== 9 || Math.abs(red - blue) !== 1) return 1;
  return (team === 1 ? red : blue) === 4 ? 1.08 : 1;
}
