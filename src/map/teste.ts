import { AIR, block, plan } from './build';
import type { GameMap } from './types';

const HALF = 50;
const HEIGHT = 25;
const SPAWN_Z = 8;

/** Provisório, fora do menu: só o dono da sala chega aqui, pelo /test no chat. */
const room = plan({
  id: 'teste',
  name: 'sala de teste',
  about: 'munição sem fim pra experimentar as armas',
  half: [HALF, HALF],
  ground: 'stone',
  wall: { material: 'stone_bricks', height: HEIGHT },
  air: { ...AIR.limpo, fog: [120, 320], boost: 1.6 },
  indoor: true,
  blue: [],
  center: [block([0, HEIGHT, 0], [HALF * 2 + 3, 0.5, HALF * 2 + 3], 'ceiling_tile', 0)],
  snacks: [],
});

export const teste: GameMap = {
  ...room,
  sandbox: true,
  spawns: room.spawns.map((spawn) => ({ ...spawn, z: spawn.team === 'blue' ? SPAWN_Z : -SPAWN_Z })),
};
