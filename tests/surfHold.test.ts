import { describe, expect, it } from 'vitest';
import { rampas } from '../src/map/rampas';
import { createWorld } from '../src/map/world';
import { TICK } from '../src/sim/config';
import { createPlayer, stepPlayer } from '../src/sim/player';
import { IDLE_INPUT, type Collider, type PlayerInput } from '../src/sim/types';

const run = (p: ReturnType<typeof createPlayer>, world: ReturnType<typeof createWorld>, input: Partial<PlayerInput>, seconds: number) => {
  for (let i = 0; i < seconds / TICK; i++) stepPlayer(p, { ...IDLE_INPUT, ...input }, world, TICK);
};

describe('surf segurando a tecla', () => {
  const ramp: Collider = { minX: 0, maxX: 3, minY: 0, maxY: 5, minZ: -80, maxZ: 10, uphill: 'west' };

  it('fica na mesma altura e segue deslizando', () => {
    const p = { ...createPlayer(1.5, 4, 0), vz: -8 };
    run(p, { solid: [], surf: [ramp] }, { right: -1 }, 0.5);
    const height = p.y;
    run(p, { solid: [], surf: [ramp] }, { right: -1 }, 3);
    expect(p.y).toBeCloseTo(height, 1);
    expect(p.z).toBeLessThan(-25);
  });

  it('dá pra chegar na arena só segurando A', () => {
    const world = createWorld(rampas);
    const p = { ...createPlayer(1.5, 20, 76), vz: -10 };
    for (let i = 0; i < 20 / TICK && !(p.grounded && p.y === 0) && p.y > -2; i++) stepPlayer(p, { ...IDLE_INPUT, right: -1 }, world, TICK);
    expect([p.y, Math.abs(p.z) < 22]).toEqual([0, true]);
  });
});
