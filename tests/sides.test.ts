import { expect, test } from 'vitest';
import { FREE_FOR_ALL, isSolo, sideOf } from '../src/sim/sides';

test('no cada um por si o time só vale de novo ao sair do modo', () => {
  const member = { id: 3, team: 'blue' as const };
  expect(sideOf(FREE_FOR_ALL, member)).toBe(3);
  expect(sideOf('mata-mata', member)).toBe('blue');
});

test('batata quente e escadinha FFA também tratam cada pessoa como um lado', () => {
  expect(isSolo('batata quente')).toBe(true);
  expect(isSolo('escadinha ffa')).toBe(true);
  expect(isSolo('escadinha')).toBe(false);
});
