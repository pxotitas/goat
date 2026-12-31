import type { Piece } from '../pieces';

export interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** Os buracos que as águas fundas abrem no chão. */
export const poolsOf = (pieces: readonly Piece[]): Rect[] =>
  pieces.flatMap((piece) => {
    if (piece.kind !== 'floor' || !piece.deep) return [];
    const [x, , z] = piece.at;
    const [w, d] = (piece.turn ?? 0) % 2 ? [piece.size[1], piece.size[0]] : piece.size;
    return [{ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 }];
  });

/** O que sobra do retângulo depois de tirar os buracos. */
export function carve(area: Rect, holes: readonly Rect[]): Rect[] {
  return holes.reduce<Rect[]>(
    (rects, hole) =>
      rects.flatMap((r) => {
        if (hole.minX >= r.maxX || hole.maxX <= r.minX || hole.minZ >= r.maxZ || hole.maxZ <= r.minZ) return [r];
        const minX = Math.max(r.minX, hole.minX);
        const maxX = Math.min(r.maxX, hole.maxX);
        return [
          { ...r, maxX: minX },
          { ...r, minX: maxX },
          { minX, maxX, minZ: r.minZ, maxZ: hole.minZ },
          { minX, maxX, minZ: hole.maxZ, maxZ: r.maxZ },
        ].filter((one) => one.maxX > one.minX && one.maxZ > one.minZ);
      }),
    [area],
  );
}
