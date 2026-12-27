import type { Piece } from '../pieces';
import { AIR, block, plan, ring } from './build';

export const lua = plan({
  id: 'lua',
  name: 'lua',
  about: 'gravidade baixa: pule alto e caia devagar.',
  half: [34, 30],
  ground: 'cobblestone',
  wall: { material: 'cobblestone', height: 6 },
  air: AIR.lua,
  blue: [
    ...[[-22, 12, 5], [-8, 16, 3], [10, 8, 4], [24, 18, 6], [2, 20, 2.4], [-28, 5, 3]].map(([x, z, s]): Piece => ({ kind: 'rock', at: [x, 0, z], size: [s, s * 0.6, s] })),
    block([-14, 0, 7], [5, 2.4, 4], 'plaster'),
    block([17, 0, 11], [4, 3.6, 4], 'plaster'),
  ],
  center: [block([0, 0, 0], [6, 3, 3], 'plaster')],
  snacks: [{ kind: 'picolé', at: [-25, 0, 8] }, { kind: 'coco', at: [6, 0, 15] }],
  scenery: ring(16, 70, 64, (spot, i): Piece => ({ kind: 'hill', at: spot, size: [26, 8 + (i % 3) * 4, 26], layers: ['cobblestone', 'cobblestone', 'cobblestone'] })),
});
lua.gravity = 0.35;
