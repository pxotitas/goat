import { describe, expect, it } from 'vitest';
import { MAPS } from '../src/map';
import { carve, poolsOf } from '../src/map/pools';
import { createWorld } from '../src/map/world';
import { TICK } from '../src/sim/config';
import { createPlayer, stepPlayer } from '../src/sim/player';
import { IDLE_INPUT, type PlayerInput } from '../src/sim/types';

describe('piscinas', () => {
  it('o buraco sai do chão sem sobrar nada por cima', () => {
    const rects = carve({ minX: 0, maxX: 4, minZ: 0, maxZ: 4 }, [{ minX: 1, maxX: 3, minZ: 1, maxZ: 3 }]);
    const area = rects.reduce((sum, r) => sum + (r.maxX - r.minX) * (r.maxZ - r.minZ), 0);
    expect(area).toBe(12);
  });

  const withPools = MAPS.filter((map) => !map.track && poolsOf(map.pieces).length > 0);

  it.each(withPools.map((map) => [map.id, map] as const))('%s: dá pra afundar e sair de todas', (_, map) => {
    const world = createWorld(map);
    for (const { minX, maxX, minZ, maxZ } of poolsOf(map.pieces)) {
      const p = createPlayer((minX + maxX) / 2, 0.1, (minZ + maxZ) / 2);
      const run = (input: Partial<PlayerInput>, ticks: number) => {
        for (let i = 0; i < ticks; i++) stepPlayer(p, { ...IDLE_INPUT, ...input }, world, TICK);
      };
      run({}, 90);
      expect(p.y).toBeLessThan(-0.9);
      expect(p.wet).toBe(true);
      run(maxX - minX > maxZ - minZ ? { forward: 1 } : { right: 1 }, 150);
      expect([p.wet, p.y >= -0.01]).toEqual([false, true]);
    }
  });
});
