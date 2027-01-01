import type { SolidMaterial } from '../render/materials';
import { convex, seeded } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Caminho no chão com a borda irregular. Só visual. */
export interface Floor extends Placement {
  kind: 'floor';
  size: readonly [width: number, depth: number];
  material: SolidMaterial;
  layer?: number;
  /** Água com volume, que cobre as pernas. Sem isso é só pintura no chão. */
  deep?: boolean;
}

/** Um pouco abaixo do chão: a água fica num buraco. */
const WATER_SURFACE = -0.08;

const COBBLED = new Set<SolidMaterial>(['stone', 'cobblestone', 'cobblestone_mossy', 'stone_bricks']);
const SPACING = 0.95;

/** Pedras soltas saltadas do chão. Baixas e sem corpo: não atrapalham o passo. */
function cobbles(w: number, d: number, top: number, material: SolidMaterial, random: () => number): Part[] {
  const columns = Math.floor((w - 0.8) / SPACING);
  const rows = Math.floor((d - 0.8) / SPACING);
  return Array.from({ length: Math.max(0, columns * rows) }, (_, i): Part => {
    const x = ((i % columns) - (columns - 1) / 2) * SPACING + (random() - 0.5) * 0.3;
    const z = (Math.floor(i / columns) - (rows - 1) / 2) * SPACING + (random() - 0.5) * 0.3;
    const rx = 0.22 + random() * 0.2;
    const rz = 0.2 + random() * 0.18;
    const lift = top + 0.025 + random() * 0.04;
    const points = [1, 0.65].flatMap((shrink, level) =>
      [[-1, -0.4], [-0.3, -1], [1, -0.6], [0.8, 0.7], [-0.5, 1]].map(([px, pz]) => [x + px * rx * shrink, level ? lift : top, z + pz * rz * shrink] as const),
    );
    return { geometry: convex(points), material };
  });
}

export const floor: PieceKind<Floor> = {
  colliders: () => [],
  water: ({ size: [w, d], deep }) => (deep ? { x: 0, z: 0, top: WATER_SURFACE, halfX: w / 2, halfZ: d / 2, bank: 0.75 } : null),
  build: ({ at, size: [w, d], material, layer = 1, deep }) => {
    const random = seeded(at[0], at[2], w, d);
    const top = deep ? WATER_SURFACE : 0.012 * layer;
    const cut = () => 0.25 + random() * 0.6;
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const;
    const points = corners.flatMap(([sx, sz]) => {
      const x = (sx * w) / 2;
      const z = (sz * d) / 2;
      return [
        [x - sx * cut(), z],
        [x, z - sz * cut()],
      ].flatMap(([px, pz]) => [[px, top, pz] as const, [px, Math.min(-0.1, top - 0.02), pz] as const]);
    });
    return [{ geometry: convex(points), material }, ...(COBBLED.has(material) ? cobbles(w, d, top, material, random) : [])];
  },
};
