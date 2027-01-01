import { pond } from './build';
import { rampas } from './rampas';
import { bothSpawns } from './symmetry';
import type { GameMap } from './types';

/** Fora das listas: só se chega pelo /test do dono da sala. */
export const testMap: GameMap = {
  ...rampas,
  id: 'teste',
  name: 'teste',
  about: 'água, rampas e alvos pra depurar.',
  halfSize: [32, 32],
  pieces: [
    ...pond(-12, 0, 10, 8),
    { kind: 'fountain', at: [12, 0, 0] },
    { kind: 'ramp', at: [0, 0, -18], size: [7, 6.5, 20], material: 'wool_blue' },
    { kind: 'stairs', at: [20, 0, -12], size: [3, 3, 5], material: 'oak_planks' },
    ...[-4, 0, 4].map((x) => ({ kind: 'crate' as const, at: [x, 0, 8] as const, size: 1.4 })),
    { kind: 'wall', at: [0, 0, -29], size: [30, 4, 0.8], material: 'stone_bricks' },
  ],
  scenery: [],
  posterSpots: [],
  snacks: [],
  spawns: bothSpawns([0, -3, 3, -6, 6].map((x) => [x, 0.1, 26] as const)),
  ground: 'grass_top',
  voidY: -16,
  finish: undefined,
};
