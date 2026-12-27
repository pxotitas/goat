import { AIR } from '../../map/build';
import { circuit } from '../circuit';

export const sitio = circuit({
  id: 'kart-sitio',
  name: 'volta do sítio',
  about: 'estrada de terra no meio das árvores e do celeiro.',
  track: {
    points: [[0, 60, 0], [-50, 54, 0], [-70, 16, 1], [-40, -8, 2], [-62, -48, 1], [-10, -60, 0], [44, -52, 0], [68, -14, 2], [34, 8, 1], [66, 42, 0], [40, 62, 0]],
    width: 12,
    shoulder: 3,
    walled: true,
    pads: [[0.3, 0]],
    jumps: [],
  },
  look: { road: 'dirt', shoulder: 'cobblestone', curbs: ['plastic_yellow', 'plastic_blue'], wall: 'oak_planks', wallHeight: 0.9, skirt: 'oak_planks' },
  ground: 'grass_top',
  air: AIR.quente,
  boxes: [0.15, 0.4, 0.65, 0.88],
  scatter: [
    { count: 6, room: 6, from: 4, to: 22, make: (at, turn) => ({ kind: 'building', at, turn, size: [8, 5, 6], material: 'brick_red' }) },
    { count: 90, room: 2, from: 1, to: 20, make: (at, _turn, random) => ({ kind: 'tree', at, height: 4 + random() * 3 }) },
    { count: 30, room: 3, from: 0.8, to: 6, make: (at, turn) => ({ kind: 'fence', at, turn, length: 5 }) },
  ],
});
