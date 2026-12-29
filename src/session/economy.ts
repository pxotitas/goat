import type { Team } from '../map/types';
import { BOUNTY, type Armor } from '../sim/prices';
import { WEAPONS } from '../sim/weapons';
import type { Reason } from './match';

/** Dinheiro do casual. */
export const MONEY = {
  start: 800,
  most: 16000,
  win: { eliminação: 3250, tempo: 3250, estouro: 3500, desarme: 3500 } satisfies Record<Reason, number>,
  plant: 300,
  defuse: 300,
} as const;

export interface Purse {
  money: number;
  armor: Armor;
  pliers: boolean;
  /** O que comprou neste round e quanto pagou. Dá pra devolver. */
  bought: Map<number, number>;
}

const naked = (): Armor => ({ vest: 0, helmet: false });
const fresh = (): Purse => ({ money: MONEY.start, armor: naked(), pliers: false, bought: new Map() });

export interface Outcome {
  winner: Team | null;
  reason: Reason;
  attackers: Team;
  planted: boolean;
}

/** Quem tem quanto. Só o host mexe. */
export class Economy {
  private readonly purses = new Map<number, Purse>();
  private readonly streaks: Record<Team, number> = { blue: 0, red: 0 };

  of(id: number): Purse {
    const purse = this.purses.get(id) ?? fresh();
    this.purses.set(id, purse);
    return purse;
  }

  pay(id: number, amount: number): void {
    const purse = this.of(id);
    purse.money = Math.max(0, Math.min(MONEY.most, purse.money + amount));
  }

  killed(killer: number, weapon: number): void {
    this.pay(killer, BOUNTY[WEAPONS[weapon].kind]);
  }

  /** Morreu: perde o que vestia. */
  strip(id: number): void {
    const purse = this.of(id);
    purse.armor = naked();
    purse.pliers = false;
    purse.bought.clear();
  }

  /** A derrota não paga bônus. */
  lossOf(_team: Team): number {
    return 0;
  }

  finish({ winner, reason }: Outcome, players: readonly { id: number; team: Team; alive: boolean }[]): Team | null {
    if (winner === null) {
      this.streaks.blue = this.streaks.red = 0;
      return null;
    }
    for (const { id, team } of players) if (team === winner) this.pay(id, MONEY.win[reason]);
    const loser = winner === 'blue' ? 'red' : 'blue';
    const streak = this.streaks[loser]++;
    for (const player of players) {
      if (player.team !== loser) continue;
      const purse = this.of(player.id);
      for (const item of purse.bought.keys()) if (item >= 0) purse.bought.delete(item);
      if (streak === 0) continue;
      purse.money = streak === 1 ? MONEY.start : 0;
      purse.armor = naked();
      purse.pliers = false;
      purse.bought.clear();
    }
    this.streaks[winner] = 0;
    return loser;
  }

  reset(): void {
    this.purses.clear();
    this.streaks.blue = this.streaks.red = 0;
  }

  /** Leva o caixa e a sequência de derrotas pra próxima partida/mapa. */
  adopt(previous: Economy): void {
    for (const [id, purse] of previous.purses) this.purses.set(id, { ...purse, armor: { ...purse.armor }, bought: new Map(purse.bought) });
    this.streaks.blue = previous.streaks.blue;
    this.streaks.red = previous.streaks.red;
  }

  forget(id: number): void {
    this.purses.delete(id);
  }

  closeTill(): void {
    for (const { bought } of this.purses.values()) bought.clear();
  }
}
