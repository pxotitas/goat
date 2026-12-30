import { describe, expect, it } from 'vitest';
import { neve } from '../src/map/neve';
import { vila } from '../src/map/vila';
import { createWorld } from '../src/map/world';
import { packSelf, unpackSelf } from '../src/net/protocol';
import { createCombat } from '../src/sim/combat';
import { TICK } from '../src/sim/config';
import { createPlayer, stepPlayer } from '../src/sim/player';
import { IDLE_INPUT, type PlayerInput } from '../src/sim/types';
import { DEFAULT_LOADOUT } from '../src/sim/weapons';

const world = createWorld(vila);
const run = (p: ReturnType<typeof createPlayer>, input: Partial<PlayerInput>, ticks: number) => {
  for (let i = 0; i < ticks; i++) stepPlayer(p, { ...IDLE_INPUT, ...input }, world, TICK);
};

describe('água', () => {
  it('dentro do chafariz a pessoa fica no chão, molhada', () => {
    const p = createPlayer(1.3, 0.1, 0);
    run(p, {}, 30);
    expect(p.wet).toBe(true);
    expect(p.y).toBeCloseTo(0);
  });

  it('usar devolve pra borda do lado por onde entrou', () => {
    const p = createPlayer(1.3, 1, 0);
    run(p, {}, 30);
    run(p, { use: true }, 1);
    run(p, {}, 30);
    expect(p.wet).toBe(false);
    expect(p.x).toBeGreaterThan(2.3);
    expect(Math.abs(p.z)).toBeLessThan(0.5);
  });

  it('pular lá dentro não muda o ponto de entrada', () => {
    const p = createPlayer(1.3, 0.1, 0);
    run(p, {}, 30);
    const entry = [p.entryX, p.entryZ];
    run(p, { jump: true }, 10);
    run(p, {}, 60);
    expect([p.entryX, p.entryZ]).toEqual(entry);
  });

  it('o estado molhado viaja pela rede', () => {
    const p = createPlayer(1.3, 0.1, 0);
    run(p, {}, 30);
    const { player } = unpackSelf(packSelf(p, createCombat(DEFAULT_LOADOUT)));
    expect([player.wet, player.entryX, player.entryZ]).toEqual([true, p.entryX, p.entryZ]);
  });

  it('lago congelado não é água', () => {
    expect(createWorld(neve).water).toEqual([]);
  });
});
