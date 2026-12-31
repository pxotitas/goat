import { isFree } from '../sim/collision';
import { TICK } from '../sim/config';
import { isRiding } from '../sim/drive';
import { heightOf } from '../sim/player';
import type { PlayerState, World } from '../sim/types';
import type { Point } from './blast';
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

/** Até onde o foguete em voo alcança mais um aliado, e quanto cada um senta atrás do outro. */
const GRAB = { reach: 1, slack: 0.3, spacing: 0.55 };

export function isNear(thing: Airborne, body: PlayerState): boolean {
  const beside = Math.hypot(body.x - thing.x, body.z - thing.z) <= GRAB.reach;
  return beside && thing.y >= body.y - GRAB.slack && thing.y <= body.y + heightOf(body) + GRAB.slack;
}

/** Senta atrás de quem já está. Se não couber lá, vai junto de onde estava. */
export function hopOn({ solid, surf }: World, thing: Airborne, body: PlayerState, place: number): void {
  const back = (GRAB.spacing * place) / (Math.hypot(thing.vx, thing.vy, thing.vz) || 1);
  const [x, y, z] = [thing.x - thing.vx * back, thing.y - SADDLE - thing.vy * back, thing.z - thing.vz * back];
  if (isFree([...solid, ...surf], x, y, z, heightOf(body))) Object.assign(body, { x, y, z });
  Object.assign(body, { carried: true, sitting: -1 });
}

/** Quanto A e D viram e o nariz abaixa ou levanta por segundo, e o mergulho mais fundo. */
const STEER = { turn: 1.8, pitch: 0.9, dive: 0.45 };

function rotate(x: number, z: number, angle: number): [number, number] {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return [x * cos - z * sin, x * sin + z * cos];
}

/** O passageiro da frente dirige. Devolve quanto o foguete virou neste tick. */
export function steer(thing: Airborne, helm: Fighter['helm'], cruise: number): number {
  const angle = (helm?.turn ?? 0) * STEER.turn * TICK;
  [thing.vx, thing.vz] = rotate(thing.vx, thing.vz, angle);
  const flat = Math.hypot(thing.vx, thing.vz);
  if (flat === 0) return angle;
  // S baixa o nariz aos poucos; soltando, ele volta a voar reto.
  let pitch = Math.atan2(thing.vy, flat);
  const step = STEER.pitch * TICK;
  if (helm?.dive) pitch = Math.max(pitch - step, Math.min(pitch, -STEER.dive));
  else if (helm?.climb) pitch = Math.min(pitch + step, STEER.dive);
  else if (pitch < 0) pitch = Math.min(0, pitch + step);
  else if (pitch > 0) pitch = Math.max(0, pitch - step);
  const scale = (cruise * Math.cos(pitch)) / flat;
  thing.vx *= scale;
  thing.vz *= scale;
  thing.vy = cruise * Math.sin(pitch);
  return angle;
}

/** Anda com o foguete e gira em volta dele, pra fila continuar atrás na curva. */
export function follow(world: World, rider: Rider, from: Point, to: Airborne, angle: number): boolean {
  const { body } = rider;
  const [x, z] = rotate(body.x - from.x, body.z - from.z, angle);
  body.heading = Math.atan2(-to.vx, -to.vz);
  return drag(world, rider, to.x + x - body.x, to.y - from.y, to.z + z - body.z);
}

/** Leva o corpo junto. Devolve false quando ele bate em alguma coisa e fica por ali. */
export function drag({ solid, surf }: World, { body }: Rider, dx: number, dy: number, dz: number): boolean {
  const [x, y, z] = [body.x + dx, body.y + dy, body.z + dz];
  const free = isFree([...solid, ...surf], x, y, z, heightOf(body));
  Object.assign(body, { vx: 0, vy: 0, vz: 0, grounded: false, sitting: -1 }, free ? { x, y, z } : {});
  return free;
}
