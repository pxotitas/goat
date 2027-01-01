import type { Team } from '../map/types';

export const FREE_FOR_ALL = 'cada um por si';

const SOLO = new Set<string>([FREE_FOR_ALL, 'batata quente', 'escadinha ffa', 'surf']);
/** Sem time: todo mundo é inimigo. */
export const isSolo = (mode: string | null | undefined): boolean => SOLO.has(mode ?? '');

/** De que lado a pessoa luta agora. O time dela não muda, então volta sozinho ao trocar de modo. */
export const sideOf = (mode: string | null | undefined, member: { id: number; team: Team }): Team | number => (isSolo(mode) ? member.id : member.team);
