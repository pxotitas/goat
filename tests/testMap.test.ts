import { describe, expect, it } from 'vitest';
import { findMap, MAPS } from '../src/map';
import { testMap } from '../src/map/testMap';
import { createWorld } from '../src/map/world';

describe('mapa de teste', () => {
  it('fica fora das listas, mas convidado acha pelo id, e tem água', () => {
    expect(MAPS).not.toContain(testMap);
    expect(findMap('teste')).toBe(testMap);
    expect(createWorld(testMap).water).toHaveLength(2);
  });
});
