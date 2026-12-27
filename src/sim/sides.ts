import type { Team } from '../map/types';

export const FREE_FOR_ALL = 'cada um por si';

/** De que lado a pessoa luta agora. O time dela não muda, então volta sozinho ao trocar de modo. */
export const sideOf = (mode: string | null | undefined, member: { id: number; team: Team }): Team | number => (mode === FREE_FOR_ALL ? member.id : member.team);
