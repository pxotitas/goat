import { collidersOf, type Piece } from '../pieces';
import { seeded } from '../pieces/geometry';
import type { SolidMaterial } from '../render/materials';
import type { Rect } from './pools';
import { basesOf, sitesOf } from './sites';
import type { GameMap } from './types';

/** Altura de um degrau do morro: baixa o bastante pra subir andando. */
const RISE = 0.45;
const HILLS = 6;
const ROCKS = 14;
const TRIES = 400;
/** Corredor apertado ou pontos já contados: morro atrapalha. */
const FLAT = new Set(['teste', 'labirinto', 'lua', 'construcao']);
/** Folga em volta do que já existe e dos pontos do jogo, pra não fechar passagem. */
const GAP = 2;
const KEEP_CLEAR = 6;

type Point = readonly [x: number, z: number];

interface Yard {
  id: string;
  half: readonly [x: number, z: number];
  ground: SolidMaterial;
  pieces: readonly Piece[];
  spawns: readonly Point[];
}

/** Só o chão que ainda não tem nada: peças com corpo e os caminhos pintados. */
function taken(pieces: readonly Piece[]): Rect[] {
  return pieces.flatMap((piece) => {
    if (piece.kind !== 'floor') return collidersOf(piece).filter((c) => c.maxY > 0.01 && c.minY < 4);
    const [x, , z] = piece.at;
    const [w, d] = (piece.turn ?? 0) % 2 ? [piece.size[1], piece.size[0]] : piece.size;
    return [{ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 }];
  });
}

function pointsOf(id: string): Point[] {
  const map = { id } as GameMap;
  return [...sitesOf(map), basesOf(map).blue].map(({ x, z }) => [x, z]);
}

/**
 * Morros em degraus, pedras e mato na metade azul, só onde sobra espaço. A sorte é fixa por mapa.
 * Quem chama espelha, e a vermelha fica igual.
 */
export function relief({ id, half: [halfX, halfZ], ground, pieces, spawns }: Yard): Piece[] {
  if (FLAT.has(id)) return [];
  const random = seeded(halfX, halfZ, id.length, id.charCodeAt(0));
  const busy = taken(pieces);
  const points = [...pointsOf(id), ...spawns].flatMap(([x, z]): Point[] => [[x, z], [-x, -z]]);
  const added: Piece[] = [];

  const claim = (w: number, d: number): Point | null => {
    for (let i = 0; i < TRIES; i++) {
      const x = (random() * 2 - 1) * (halfX - w / 2 - GAP);
      const z = d / 2 + 1 + random() * (halfZ - d - GAP - 1);
      const rect = { minX: x - w / 2 - GAP, maxX: x + w / 2 + GAP, minZ: z - d / 2 - GAP, maxZ: z + d / 2 + GAP };
      if (busy.some((b) => b.minX < rect.maxX && b.maxX > rect.minX && b.minZ < rect.maxZ && b.maxZ > rect.minZ)) continue;
      if (points.some(([px, pz]) => Math.hypot(px - x, pz - z) < KEEP_CLEAR + Math.max(w, d) / 2)) continue;
      busy.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
      return [x, z];
    }
    return null;
  };

  for (let hill = 0; hill < HILLS; hill++) {
    const w = 4.5 + random() * 3;
    const d = 4 + random() * 2.5;
    const spot = claim(w, d);
    if (!spot) continue;
    const [x, z] = spot;
    for (let step = 0; step < 3; step++) {
      const shrink = 1 - step * 0.3;
      added.push({ kind: 'block', at: [x, step * RISE, z], size: [w * shrink, RISE, d * shrink], material: ground, cut: 0.12 });
    }
  }
  for (let rock = 0; rock < ROCKS; rock++) {
    const size = 0.5 + random() * 0.6;
    const spot = claim(size, size);
    if (spot) added.push({ kind: 'block', at: [spot[0], 0, spot[1]], size: [size, size * 0.6, size * 0.8], material: 'stone', cut: 0.2 });
    const patch = String(ground).includes('grass') ? claim(3, 3) : null;
    if (patch) added.push({ kind: 'plants', at: [patch[0], 0, patch[1]], area: [3, 3], count: 9, material: 'golden_poppy' });
  }
  return added;
}
