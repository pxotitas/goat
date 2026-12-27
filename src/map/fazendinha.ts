import type { Piece } from '../pieces';
import { AIR, at, block, crates, plan, ring } from './build';

export const fazendinha = plan({
  id: 'fazendinha',
  name: 'fazendinha',
  about: 'celeiro, fardo de feno e cerca pra todo lado.',
  half: [34, 30],
  ground: 'dirt',
  wall: { material: 'oak_planks', height: 3.2 },
  air: AIR.quente,
  blue: [
    { kind: 'building', at: [-20, 0, 13], size: [9, 5, 7], material: 'brick_red' },
    { kind: 'building', at: [20, 0, 16], size: [6, 4, 6], material: 'plaster' },
    ...[[-8, 8], [-6.6, 8], [-7.3, 9.6], [9, 12], [10.4, 12], [3, 19]].map(([x, z]) => block([x, 0, z], [1.3, 1.2, 1.3], 'hay')),
    ...[[-10, 19], [12, 5], [26, 7]].map(([x, z]): Piece => ({ kind: 'fence', at: [x, 0, z], length: 5 })),
    ...[[-30, 6], [30, 18], [-28, 20], [15, 22]].map(([x, z]): Piece => ({ kind: 'tree', at: [x, 0, z], height: 5 })),
    { kind: 'cart', at: [1, 0, 11], turn: 1, load: 'plastic_orange' },
    ...at('barrel', [-14, 9], [16, 11]),
    ...crates([-2, 14, 1.2], [22, 7, 1.1]),
  ],
  center: [block([0, 0, 0], [5, 1.3, 3], 'hay')],
  snacks: [{ kind: 'picolé', at: [-25, 0, 4] }, { kind: 'coco', at: [6, 0, 16] }],
  scenery: ring(30, 48, 44, (spot, i): Piece => ({ kind: 'tree', at: spot, height: 6 + (i % 3) })),
});
