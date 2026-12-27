import { expect, test } from 'vitest';
import { TRICKS } from '../src/kart/tricks';

test('a tosquia passa o item de quem tá na frente', () => {
  const records = new Map([[1, { item: 0 }], [2, { item: 3 }]]);
  const self = { id: 1, body: { x: 0, z: 0, vx: 0, vz: 0, boost: 0 } };
  TRICKS.tosquia({ self, racers: [self], ahead: [2], behind: [], held: (id) => records.get(id), strike: () => {}, turbo: 0 });
  expect([records.get(1)!.item, records.get(2)!.item]).toEqual([3, 0]);
});
