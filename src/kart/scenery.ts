import { ring } from '../map/build';
import type { SolidMaterial } from '../render/materials';
import type { Piece } from '../pieces';
import type { Scatter } from './circuit';

const spread = (count: number, room: number, to: number, make: Scatter['make']): Scatter => ({ count, room, from: 0.6, to, make });

const lamps = spread(14, 0.6, 3, (at) => ({ kind: 'lamp', at }));
const flags = spread(12, 0.6, 2.5, (at, _, random) => ({ kind: 'flag', at, cloth: random() < 0.5 ? 'wool_red' : 'wool_blue', height: 4 }));
const stalls = spread(7, 2.6, 6, (at, turn, random) => ({ kind: 'stall', at, turn, width: 4, cloth: random() < 0.5 ? 'wool_red' : 'wool_blue' }));
const bushes = spread(34, 0.8, 16, (at) => ({ kind: 'bush', at, size: 1 }));
const palms = spread(20, 1.4, 14, (at, _, random) => ({ kind: 'palm', at, height: 5 + random() * 3 }));

const THEMES: Partial<Record<SolidMaterial, readonly Scatter[]>> = {
  grass_top: [flags, stalls, bushes, spread(12, 1.6, 12, (at) => ({ kind: 'hay', at })), spread(2, 5, 20, (at) => ({ kind: 'windmill', at }))],
  sand: [flags, stalls, palms, spread(10, 1.5, 8, (at) => ({ kind: 'parasol', at, cloth: 'wool_red' }))],
  dirt: [flags, lamps, stalls, bushes],
  asphalt: [flags, lamps, stalls],
  snow: [flags, lamps, spread(18, 1, 8, (at) => ({ kind: 'snowman', at }))],
  lava: [flags, lamps],
};

const HILLS: Partial<Record<SolidMaterial, SolidMaterial>> = { grass_top: 'grass_top', sand: 'sand', dirt: 'dirt', snow: 'snow' };

export const dressingOf = (ground: SolidMaterial | null): readonly Scatter[] => (ground && THEMES[ground]) || [];

export function horizonOf(ground: SolidMaterial | null, [x, z]: readonly [number, number]): Piece[] {
  const top = ground && HILLS[ground];
  if (!top) return [];
  return ring(28, x + 10, z + 10, (spot, i): Piece => ({ kind: 'hill', at: spot, size: [44, 12 + (i % 4) * 4, 34], layers: [top, top, top] }));
}
