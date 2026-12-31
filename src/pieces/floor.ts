import type { SolidMaterial } from '../render/materials';
import { convex, seeded } from './geometry';
import type { PieceKind, Placement } from './types';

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
    return [{ geometry: convex(points), material }];
  },
};
