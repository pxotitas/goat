import { expect, it } from 'vitest';
import { findMap, MAPS } from '../src/map';
import { teste } from '../src/map/teste';
import { createWorld } from '../src/map/world';
import { createCombat } from '../src/sim/combat';
import { createPlayer } from '../src/sim/player';
import { stepSoldier } from '../src/sim/soldier';
import { IDLE_INPUT } from '../src/sim/types';
import { DEFAULT_LOADOUT, WEAPONS } from '../src/sim/weapons';

it('o mapa de teste existe mas não aparece no menu', () => {
  expect(findMap('teste')).toBe(teste);
  expect(MAPS).not.toContain(teste);
});

it('no mapa de teste a munição e a granada não acabam', () => {
  const world = createWorld(teste);
  const body = createPlayer(0, 0, 8);
  const combat = createCombat(DEFAULT_LOADOUT);
  for (const slot of [1, 4]) {
    let shots = 0;
    for (let tick = 0; tick < 1200; tick++) {
      const input = { ...IDLE_INPUT, slot: tick === 0 ? slot : 0, fire: tick % 90 > 60 };
      if (stepSoldier(body, combat, input, 0, world)) shots++;
    }
    const index = slot - 1;
    expect(shots).toBeGreaterThan(WEAPONS[DEFAULT_LOADOUT[index]].mag);
    expect(combat.slot).toBe(index);
    expect(combat.ammo[index]).toBe(WEAPONS[DEFAULT_LOADOUT[index]].mag);
  }
});
