import { findFloor, isFree } from './collision';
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

const DEPTH = 1;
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

/** Pontos secos em volta da água, do mais perto de onde a pessoa entrou pro mais longe. */
function shores({ x, z, halfX, halfZ, round, bank }: WaterArea, fromX: number, fromZ: number): [x: number, z: number][] {
  if (round) {
    const angle = Math.atan2(fromZ - z, fromX - x);
    const reach = halfX + bank;
    return TURNS.map((turn) => [x + Math.cos(angle + turn) * reach, z + Math.sin(angle + turn) * reach]);
  }
  const alongX = Math.min(x + halfX, Math.max(x - halfX, fromX));
  const alongZ = Math.min(z + halfZ, Math.max(z - halfZ, fromZ));
  const sides: [number, number][] = [
    [x - halfX - bank, alongZ],
    [x + halfX + bank, alongZ],
    [alongX, z - halfZ - bank],
    [alongX, z + halfZ + bank],
  ];
  const gap = ([sx, sz]: [number, number]) => Math.hypot(sx - fromX, sz - fromZ);
  return sides.sort((a, b) => gap(a) - gap(b));
}

/** Devolve false se não tem água em volta ou nenhum lugar livre pra sair. */
export function climbOut(p: PlayerState, world: World): boolean {
  const area = areaAround(p, world);
  if (!area) return false;
  for (const [x, z] of shores(area, p.entryX, p.entryZ)) {
    const y = findFloor(world.solid, x, z, area.top + PLAYER.stepHeight, area.top - DEPTH);
    if (y === null || !isFree(world.solid, x, y, z, PLAYER.height)) continue;
    Object.assign(p, { x, y, z, vx: 0, vy: 0, vz: 0, grounded: true, crouched: false, wet: false });
    return true;
  }
  return false;
}
