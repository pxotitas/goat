import type { Piece } from '../pieces';
import type { SolidMaterial } from '../render/materials';
import { rampas } from './rampas';
import { bothHalves, bothSpawns } from './symmetry';
import type { GameMap } from './types';

const HEIGHT = 6.5;
const GAP = 3;

interface Course {
  id: string;
  name: string;
  about: string;
  ramps: number;
  length: number;
  /** Quanto cada rampa sai do eixo, uma pra cada lado. */
  sway: number;
  color: SolidMaterial;
}

/** Descida em rampas até a ilha do meio, uma de cada lado. */
function course({ id, name, about, ramps, length, sway, color }: Course): GameMap {
  const top = ramps * HEIGHT + 2;
  const end = 2;
  const start = end + ramps * (length + GAP);
  const route: Piece[] = Array.from({ length: ramps }, (_, i): Piece => ({
    kind: 'ramp',
    at: [i % 2 ? sway : 0, top - 1 - (i + 1) * HEIGHT, start - GAP - length / 2 - i * (length + GAP)],
    size: [7, HEIGHT, length],
    material: color,
  }));
  const island: Piece[] = [
    { kind: 'island', at: [0, top, start + 8], size: [24, 16], top: 'grass_top' },
    { kind: 'lamp', at: [5, top, start + 2] },
    { kind: 'lamp', at: [-5, top, start + 2] },
    { kind: 'tree', at: [9, top, start + 12], height: 5 },
  ];
  return {
    ...rampas,
    id,
    name,
    about,
    halfSize: [32, start + 20],
    pieces: [
      ...bothHalves([...island, ...route]),
      { kind: 'island', at: [0, 0, 0], size: [36, 30], top: 'grass_top' },
      { kind: 'fountain', at: [0, 0, 0] },
    ],
    scenery: [],
    posterSpots: [],
    snacks: [],
    spawns: bothSpawns([1.5, -1.5, 3, -3, 0].map((x) => [x, top + 0.1, start + 9] as const)),
    finish: { y: 0.6, halfZ: 15 },
  };
}

export const SURF_MAPS: readonly GameMap[] = [
  { ...rampas, finish: { y: 0.6, halfZ: 20.5 } },
  course({ id: 'cascata', name: 'cascata', about: 'quatro rampas compridas. só não solta.', ramps: 4, length: 16, sway: 0, color: 'wool_red' }),
  course({ id: 'serpente', name: 'serpente', about: 'cinco rampas curtas, uma pra cada lado.', ramps: 5, length: 13, sway: 1.5, color: 'wool_white' }),
];
