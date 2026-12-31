import { describe, expect, it } from 'vitest';
import { History } from '../src/combat/history';
import { Referee, type Fighter } from '../src/combat/referee';
import { vila } from '../src/map/vila';
import { createWorld } from '../src/map/world';
import { HotPotato } from '../src/session/hotPotato';
import { DEFAULT_RULES, Match, PHASE } from '../src/session/match';
import { createCombat } from '../src/sim/combat';
import { POTATO, TICK_RATE } from '../src/sim/config';
import { sideOf } from '../src/sim/sides';
import { DEFAULT_LOADOUT, weaponIndex } from '../src/sim/weapons';

const players = [{ id: 0, alive: true }, { id: 1, alive: true }];
const fuse = POTATO.fuse * TICK_RATE;

describe('batata quente', () => {
  it('passa na batida e o abate fica com quem passou', () => {
    const potato = new HotPotato(() => 0);
    potato.step(0, players);
    expect(potato.holder).toBe(0);
    expect(potato.pass(1, 0, 1)).toBe(false);
    expect(potato.pass(0, 1, 1)).toBe(true);
    expect(potato.pass(1, 0, 2)).toBe(false);
    expect(potato.step(fuse, players).burnt).toEqual({ victim: 1, by: 0 });
  });

  it('golpe de mão encosta sem tirar vida', () => {
    const fighter: Fighter = { id: 1, team: 1, combat: createCombat(DEFAULT_LOADOUT), history: new History(), shieldUntil: 0, tagOnly: true };
    const into = { hits: [] as { damage: number }[], kills: [] };
    new Referee(createWorld(vila)).hurt(into as never, 0, fighter, 40, weaponIndex('frigideira'), false, 1);
    expect(into.hits.map(({ damage }) => damage)).toEqual([0]);
    expect(fighter.combat.health).toBe(100);
  });
});

describe('escadinha ffa', () => {
  it('cada um é o seu lado, e fechar a escada encerra o round sem time vencedor', () => {
    expect(sideOf('escadinha ffa', { id: 7, team: 'blue' })).toBe(7);
    const match = new Match({ ...DEFAULT_RULES, mode: 'escadinha ffa' });
    match.step(1, [], { winner: null, onTime: null, reason: 'eliminação', over: true });
    expect(match.view(1)[0]).not.toBe(PHASE.playing);
    expect(match.view(1)[9]).toBe(0);
  });
});
