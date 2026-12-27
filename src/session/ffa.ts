type Scorer = { id: number; name: string; kills: number };

/** Quem está sozinho na frente; empate não tem líder. */
export function leaderOf<T extends Scorer>(members: readonly T[]): T | null {
  const [first, second] = [...members].sort((a, b) => b.kills - a.kills);
  return first && first.kills > (second?.kills ?? 0) ? first : null;
}
