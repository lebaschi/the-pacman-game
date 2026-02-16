export const TILE_SIZE = 24;
export const PACMAN_SPEED = 105;
export const GHOST_SPEED = 92;
export const GHOST_FRIGHTENED_SPEED = 70;
export const GHOST_EATEN_SPEED = 150;
export const PACMAN_COLLISION_RADIUS = TILE_SIZE * 0.45;
export const FRIGHTENED_DURATION_MS = 7000;
export const LIFE_LOST_PAUSE_MS = 1250;

export const PELLET_SCORE = 10;
export const POWER_PELLET_SCORE = 50;
export const GHOST_EATEN_BASE_SCORE = 200;

export const MODE_CYCLE: ReadonlyArray<{
  readonly mode: "scatter" | "chase";
  readonly durationMs: number;
}> = [
  { mode: "scatter", durationMs: 7000 },
  { mode: "chase", durationMs: 20000 },
  { mode: "scatter", durationMs: 7000 },
  { mode: "chase", durationMs: 20000 },
];
