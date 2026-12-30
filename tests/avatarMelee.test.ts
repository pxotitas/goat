import { describe, expect, it } from 'vitest';
import type { RemoteView } from '../src/net/interpolation';
import { AvatarRig } from '../src/render/avatarRig';
import { pairOffset } from '../src/render/weaponMesh';
import { weaponIndex } from '../src/sim/weapons';

const view = (weapon: number): RemoteView => ({
  id: 1, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, speed: 0, grounded: true, crouched: false, dead: false,
  sitting: -1, carried: false, heading: 0, lean: 0, seat: 0, reloading: false, weapon,
}) as RemoteView;

describe('golpes em terceira pessoa', () => {
  it('a luva de boxe é um par e soca um braço de cada vez', () => {
    const glove = weaponIndex('luva-de-boxe');
    expect(pairOffset(glove)).not.toBeNull();
    const rig = new AvatarRig();
    const step = () => rig.update(view(glove), 0, 0.1);
    step();
    const [right, left] = [rig.weapon.position.z, rig.offWeapon.position.z];
    expect(rig.fire()).toBe(false);
    step();
    expect(rig.weapon.position.z).toBeLessThan(right - 0.1);
    expect(rig.offWeapon.position.z).toBeCloseTo(left);
    for (let i = 0; i < 4; i++) step();
    expect(rig.fire()).toBe(true);
    step();
    expect(rig.offWeapon.position.z).toBeLessThan(left - 0.1);
    expect(rig.weapon.position.z).toBeCloseTo(right);
  });
});
