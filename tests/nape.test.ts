import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { FLOCK_LOOKS } from '../src/render/characterLooks';
import { CHARACTERS } from '../src/sim/characters';

const BACK = new Vector3(0, 0, -1);
const NAPE = [[0.05, 0.27], [0.08, 0.33], [0.05, 0.38], [0.1, 0.25]] as const;

describe('a cabeça fecha atrás', () => {
  const material = new MeshBasicMaterial({ side: DoubleSide });

  it.each(CHARACTERS)('%s', (name) => {
    const head = FLOCK_LOOKS[name]().filter(({ bone }) => bone === 'head').map(({ geometry }) => new Mesh(geometry, material));
    for (const [x, y] of NAPE) {
      const hit = new Raycaster(new Vector3(x, y, 2), BACK).intersectObjects(head)[0];
      expect(hit?.point.z).toBeGreaterThan(0);
    }
  });
});
