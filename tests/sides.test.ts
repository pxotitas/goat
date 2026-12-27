import { expect, test } from 'vitest';
import { FREE_FOR_ALL, sideOf } from '../src/sim/sides';

test('no cada um por si o time só vale de novo ao sair do modo', () => {
  const member = { id: 3, team: 'blue' as const };
  expect(sideOf(FREE_FOR_ALL, member)).toBe(3);
  expect(sideOf('mata-mata', member)).toBe('blue');
});
