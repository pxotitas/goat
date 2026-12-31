import { PLAYER } from './config';
import type { PlayerState, World } from './types';

export interface WaterArea {
  x: number;
  z: number;
  /** Altura da superfície. */
  top: number;
  halfX: number;
  halfZ: number;
  /** Redonda: halfX é o raio. */
  round?: boolean;
  /** Da beira da água até o chão seco, contando a borda e o corpo. */
  bank: number;
}

const DEPTH = PLAYER.height;
const TURNS = [0, 1, -1, 2, -2, 3, -3, 4].map((n) => (n * Math.PI) / 4);

function covers({ x, z, halfX, halfZ, round }: WaterArea, px: number, pz: number): boolean {
  return round ? Math.hypot(px - x, pz - z) <= halfX : Math.abs(px - x) <= halfX && Math.abs(pz - z) <= halfZ;
}

/** Quem já está molhado continua até sair da área: pular dentro não conta como sair. */
function areaAround(p: PlayerState, world: World): WaterArea | undefined {
  return world.water?.find((area) => covers(area, p.x, p.z) && p.y > area.top - DEPTH && (p.wet || p.y < area.top));
}

export function soak(p: PlayerState, world: World): void {
  const wet = areaAround(p, world) !== undefined;
  if (wet && !p.wet) {
    p.entryX = p.x;
    p.entryZ = p.z;
  }
  p.wet = wet;
}

