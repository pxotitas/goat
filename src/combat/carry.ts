import { isFree } from '../sim/collision';
import { isRiding } from '../sim/drive';
import { heightOf } from '../sim/player';
import type { PlayerState, World } from '../sim/types';
import type { Airborne } from './flight';
import type { Fighter } from './referee';

export interface Rider {
  id: number;
  body: PlayerState;
}

/** Aliado que o foguete consegue pegar: vivo, a pé e que ainda não está em outro. */
export function canRide({ id, body, combat }: Fighter, taken: readonly Rider[]): boolean {
  return body !== undefined && combat.health > 0 && !isRiding(body) && !taken.some((rider) => rider.id === id);
}

/** Quem renasceu tem outro corpo, e não é arrastado pelo foguete antigo. */
export function stillAboard(rider: Rider, fighters: readonly Fighter[]): boolean {
  return fighters.some(({ id, body, combat }) => id === rider.id && body === rider.body && combat.health > 0);
}

/** Mirando um pouco pra baixo o foguete rasparia o chão na hora, então ele passa a voar reto. */
export function levelOff(thing: Airborne, speed: number): void {
  if (thing.vy >= 0) return;
  const flat = Math.hypot(thing.vx, thing.vz);
  if (flat === 0) return;
  thing.vx *= speed / flat;
  thing.vz *= speed / flat;
  thing.vy = 0;
}

/** Altura do foguete, a partir dos pés de quem vai montado nele. */
const SADDLE = 0.55;

export function mount(thing: Airborne, body: PlayerState): void {
  Object.assign(thing, { x: body.x, y: body.y + SADDLE, z: body.z });
  Object.assign(body, { carried: true, sitting: -1 });
}

export function dismount({ body }: Rider): void {
  body.carried = false;
}

/** Leva o corpo junto. Devolve false quando ele bate em alguma coisa e fica por ali. */
export function drag({ solid, surf }: World, { body }: Rider, dx: number, dy: number, dz: number): boolean {
  const [x, y, z] = [body.x + dx, body.y + dy, body.z + dz];
  const free = isFree([...solid, ...surf], x, y, z, heightOf(body));
  Object.assign(body, { vx: 0, vy: 0, vz: 0, grounded: false, sitting: -1 }, free ? { x, y, z } : {});
  return free;
}
