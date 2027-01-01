import { describe, expect, it } from 'vitest';
import { SURF_MAPS } from '../src/map/surfMaps';
import { createWorld } from '../src/map/world';
import { TICK } from '../src/sim/config';
import { createPlayer, stepPlayer } from '../src/sim/player';
import { IDLE_INPUT } from '../src/sim/types';

describe('mapas de surf', () => {
  it.each(SURF_MAPS.map((map) => [map.id, map] as const))('%s: segurando A chega na chegada', (_, map) => {
    const world = createWorld(map);
    const first = map.pieces.filter((piece) => piece.kind === 'ramp' && piece.at[2] > 0).reduce((a, b) => (a.at![2]! > b.at![2]! ? a : b)) as unknown as { at: number[]; size: number[] };
    const p = { ...createPlayer(1.5, first.at[1] + 5, first.at[2] + first.size[2] / 2 - 1), vz: -10 };
    let arrived = false;
    for (let i = 0; i < 30 / TICK && !arrived && p.y > -2; i++) {
      stepPlayer(p, { ...IDLE_INPUT, right: -1 }, world, TICK);
      arrived = p.grounded && p.y <= map.finish!.y && Math.abs(p.z) <= map.finish!.halfZ;
    }
    expect(arrived).toBe(true);
  });
});
