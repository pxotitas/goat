import { describe, expect, it } from 'vitest';
import { strike } from '../src/render/meleeMoves';
import { WEAPONS } from '../src/sim/weapons';

const blades = WEAPONS.filter(({ kind }) => kind === 'faca').map(({ id }) => id);

describe('golpes corpo a corpo', () => {
  it.each(blades)('%s começa e termina na pose de descanso', (id) => {
    for (const t of [0, 1]) {
      for (const value of Object.values(strike(id, t, 1))) expect(value).toBeCloseTo(0);
    }
  });
});
