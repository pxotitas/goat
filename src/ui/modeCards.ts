import { MODES, modeName, type MatchMode } from '../session/match';

interface ModeInfo {
  win: string;
  death: string;
  /** Formas do ícone, numa grade de 24. */
  icon: readonly string[];
}

export const MODE_INFO: Record<MatchMode, ModeInfo> = {
  'mata-mata': {
    win: 'o time que matar mais no tempo leva o round.',
    death: 'renasce em 3 segundos',
    icon: ['M4 22V9l3-6 3 6v13z', 'M14 22V9l3-6 3 6v13z'],
  },
  eliminação: {
    win: 'uma vida só. o último time de pé leva.',
    death: 'espera e assiste',
    icon: ['M12 22 2 11V6l4-3h3l2 3-2 4 3 3-2 4z', 'M14 21l8-10V6l-4-3h-3l-2 3 3 3-3 4 3 4z'],
  },
  casual: {
    win: 'um time planta a bombona, o outro desarma. tem dinheiro, loja e troca de lado.',
    death: 'espera e assiste',
    icon: ['M7 9h8l5 5v4l-4 4H6l-4-4v-4z', 'M12 8V5l4-3h4v3h-3l-2 2v1z'],
  },
  'rouba-bandeira': {
    win: 'pegue a bandeira deles e traga até a sua. três vezes leva o round.',
    death: 'renasce em 3 segundos',
    icon: ['M4 2h3v20H4z', 'M8 3l14 2-4 4 4 5-14-1z'],
  },
  escadinha: {
    win: 'cada morte dá a próxima arma. quem matar com a faca no fim leva.',
    death: 'renasce em 3 segundos',
    icon: ['M2 22v-6h5v-5h5V6h5V2h5v20z'],
  },
  'cada um por si': {
    win: 'sem time: todo mundo é inimigo. o placar do tab mostra quem matou mais.',
    death: 'renasce em 3 segundos',
    icon: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M14 14h6v6h-6z'],
  },
  'batata quente': {
    win: 'quem tá com a frigideira bate em alguém pra passar, antes de estourar. estourou na mão de outro, o abate é seu.',
    death: 'renasce em 3 segundos',
    icon: ['M7 5h8l5 6-2 8-7 3-7-5-1-7z', 'M11 1h3v3h-3z'],
  },
  'escadinha ffa': {
    win: 'escadinha sem time: cada morte dá a próxima arma, e o primeiro a fechar com a faca leva.',
    death: 'renasce em 3 segundos',
    icon: ['M2 22v-6h5v-5h5V6h5V2h5v20z', 'M2 2h6v6H2z'],
  },
  surf: {
    win: 'segure A ou D contra a rampa e desça. cada chegada embaixo vale um ponto; ganha quem descer mais.',
    death: 'caiu, volta pro topo',
    icon: ['M2 4l20 14v3H2z', 'M13 5h4v4h-4z'],
  },
  kart: {
    win: 'corrida com item, turbo e galinha teleguiada. são dez pistas só dele.',
    death: 'caiu? volta pra pista',
    icon: ['M1 8h5v8H1z', 'M18 8h5v8h-5z', 'M7 10h3l2-5h3l1 5h1v5H7z'],
  },
};

const SVG = 'http://www.w3.org/2000/svg';

export function modeIcon(mode: MatchMode): SVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  for (const d of MODE_INFO[mode].icon) {
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

/** Um cartão por modo, dizendo como ganha e o que acontece com quem morre. */
export function modeCards(onPick: (mode: MatchMode) => void): HTMLLabelElement[] {
  return MODES.map((mode) => {
    const card = document.createElement('label');
    const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'mode', value: mode });
    input.addEventListener('change', () => onPick(mode));
    card.append(
      input,
      modeIcon(mode),
      Object.assign(document.createElement('strong'), { textContent: modeName(mode) }),
      Object.assign(document.createElement('p'), { textContent: MODE_INFO[mode].win }),
      Object.assign(document.createElement('small'), { textContent: `morreu? ${MODE_INFO[mode].death}` }),
    );
    return card;
  });
}
