import { TRACKS } from '../kart/tracks';
import { backrooms } from './backrooms';
import { biblioteca } from './biblioteca';
import { castelo } from './castelo';
import { cemiterio } from './cemiterio';
import { cidade } from './cidade';
import { construcao } from './construcao';
import { deserto } from './deserto';
import { egito } from './egito';
import { estadio } from './estadio';
import { favela } from './favela';
import { fazendinha } from './fazendinha';
import { lua } from './lua';
import { labirinto } from './labirinto';
import { navio } from './navio';
import { neve } from './neve';
import { pista } from './pista';
import { praia } from './praia';
import { rampas } from './rampas';
import { SURF_MAPS } from './surfMaps';
import { telhados } from './telhados';
import { testMap } from './testMap';
import { torres } from './torres';
import type { GameMap } from './types';
import { vila } from './vila';
import { vizinhanca } from './vizinhanca';

export const MAPS: readonly GameMap[] = [
  vila, vizinhanca, favela, construcao, egito, backrooms, deserto, castelo, cidade, navio, praia, neve, cemiterio, biblioteca, estadio, labirinto, telhados, torres, rampas, pista, fazendinha, lua,
];

/** Cada modo tem os seus mapas: kart só corre em pista, e o resto não passa nela. */
export const mapsFor = (mode: string): readonly GameMap[] => (mode === 'kart' ? TRACKS : mode === 'surf' ? SURF_MAPS : MAPS);

export function findMap(id: string | null): GameMap {
  return [testMap, ...SURF_MAPS, ...MAPS, ...TRACKS].find((map) => map.id === id) ?? vila;
}
