import { POTATO, TICK_RATE } from '../sim/config';
import { weaponIndex, type Loadout } from '../sim/weapons';

const HOT = weaponIndex('frigideira');
const COLD = weaponIndex('chinelo');
const NOBODY = -1;

export interface Burnt {
  victim: number;
  /** Quem passou por último leva o abate. */
  by: number;
}

export interface PotatoStep {
  /** Quem precisa trocar de arma. */
  rearm: number[];
  burnt: Burnt | null;
}

/** Quem está com a batata bate em alguém pra passar, antes que ela estoure. Só o host usa. */
export class HotPotato {
  holder = NOBODY;
  private from = NOBODY;
  private fuseAt = 0;
  private readyAt = 0;

  constructor(private readonly random: () => number = Math.random) {}

  loadoutOf(id: number): Loadout {
    const weapon = id === this.holder ? HOT : COLD;
    return [weapon, weapon, weapon, weapon, weapon];
  }

  secondsLeft(tick: number): number {
    return this.holder === NOBODY ? 0 : Math.max(0, Math.ceil((this.fuseAt - tick) / TICK_RATE));
  }

  /** Devolve true se a batata mudou de mão. */
  pass(from: number, to: number, tick: number): boolean {
    if (from !== this.holder || to === from || tick < this.readyAt) return false;
    this.holder = to;
    this.from = from;
    this.readyAt = tick + POTATO.retag * TICK_RATE;
    return true;
  }

  step(tick: number, players: readonly { id: number; alive: boolean }[]): PotatoStep {
    const alive = players.filter((one) => one.alive);
    if (!alive.some(({ id }) => id === this.holder)) {
      const before = this.holder;
      this.holder = alive.length < 2 ? NOBODY : alive[Math.floor(this.random() * alive.length)].id;
      this.from = NOBODY;
      this.fuseAt = tick + POTATO.fuse * TICK_RATE;
      return { rearm: before === this.holder ? [] : [before, this.holder], burnt: null };
    }
    if (tick < this.fuseAt) return { rearm: [], burnt: null };
    const burnt = { victim: this.holder, by: this.from === NOBODY ? this.holder : this.from };
    this.holder = NOBODY;
    return { rearm: [], burnt };
  }
}
