import { expect, test } from 'vitest';
import { leaderOf } from '../src/session/ffa';

test('o líder é quem tem mais abates sozinho', () => {
  const one = { id: 1, name: 'a', kills: 3 };
  expect(leaderOf([{ id: 2, name: 'b', kills: 1 }, one])).toBe(one);
  expect(leaderOf([one, { id: 2, name: 'b', kills: 3 }])).toBeNull();
});
