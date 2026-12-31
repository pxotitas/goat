import { describe, expect, it } from 'vitest';
import { distributeBots } from '../src/session/botTeams';

describe('distribuição dos bots', () => {
  it('compensa a diferença entre os times antes de dividir os bots', () => {
    expect(distributeBots(1, 2, 3)).toEqual(['blue', 'blue', 'red']);
  });

  it('mantém os times o mais próximos possível quando sobra uma pessoa', () => {
    const teams = distributeBots(1, 0, 4);
    expect(teams.filter((team) => team === 'blue')).toHaveLength(2);
    expect(teams.filter((team) => team === 'red')).toHaveLength(2);
  });

  it('não cria bots quando a quantidade é zero', () => {
    expect(distributeBots(3, 2, 0)).toEqual([]);
  });
});
