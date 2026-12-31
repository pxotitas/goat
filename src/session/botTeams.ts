import type { Team } from '../map/types';

/** Divide bots para deixar os dois times com o tamanho mais próximo possível. */
export function distributeBots(blue: number, red: number, count: number): Team[] {
  const total = Math.max(0, Math.round(count));
  const blueBots = Math.min(total, Math.max(0, Math.round((red - blue + total) / 2)));
  return Array.from({ length: total }, (_, index) => index < blueBots ? 'blue' : 'red');
}
