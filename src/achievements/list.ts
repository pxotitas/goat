/** O que o jogo conta sobre quem está jogando aqui. */
export const COUNTERS = ['kills', 'heads', 'melee', 'boom', 'plasma', 'runover', 'window', 'air', 'far', 'streak', 'deaths', 'foot', 'road', 'ride', 'races', 'podiums', 'wins', 'haunted'] as const;
export type Counter = (typeof COUNTERS)[number];
/** Coisas diferentes já usadas ou visitadas: vale quantas, e não quantas vezes. */
export const COLLECTIONS = ['guns', 'maps'] as const;
export type Collection = (typeof COLLECTIONS)[number];

export interface Achievement {
  /** Vai pro servidor. Não mude depois de publicado. */
  id: string;
  name: string;
  about: string;
  of: Counter | Collection;
  goal: number;
  /** Arma ou personagem que ilustra. */
  icon: { weapon: string } | { character: number };
}

const one = (id: string, name: string, about: string, of: Achievement['of'], goal: number, icon: Achievement['icon']): Achievement => ({ id, name, about, of, goal, icon });
const gun = (weapon: string) => ({ weapon });
const face = (character: number) => ({ character });

export const ACHIEVEMENTS: readonly Achievement[] = [
  one('primeira', 'a primeira a gente nunca esquece', 'derrube alguém', 'kills', 1, gun('cuspideira')),
  one('cem', 'cem desaforos', 'derrube 100', 'kills', 100, gun('cabuloso')),
  one('mil', 'sem mais amigos', 'derrube 1000', 'kills', 1000, face(16)),
  one('testa', 'bem no meio da testa', '25 na cabeça', 'heads', 25, gun('marretinha')),
  one('cabeca-dura', 'cabeça dura', '200 na cabeça', 'heads', 200, gun('dedo-duro')),
  one('cozinha', 'cozinha profissional', '15 no corpo a corpo', 'melee', 15, gun('peixeira')),
  one('acougue', 'açougue aberto', '100 no corpo a corpo', 'melee', 100, gun('gemeas')),
  one('festa', 'festa junina', '25 com explosão', 'boom', 25, gun('rojao')),
  one('ficcao', 'ficção científica', '30 com plasma', 'plasma', 30, gun('faisca')),
  one('carteira', 'comprou a carteira', 'atropele 1', 'runover', 1, gun('atropelo')),
  one('lotacao', 'motorista de lotação', 'atropele 25', 'runover', 25, face(6)),
  one('janela', 'braço pra fora', '10 com o corpo pra fora do carro', 'window', 10, gun('uzinha')),
  one('passarinho', 'passarinho', '15 sem encostar no chão', 'air', 15, gun('mola')),
  one('vizinho', 'nem viu de onde veio', '10 a mais de 40 metros', 'far', 10, gun('zarolho')),
  one('cinco', 'ninguém segura', '5 seguidas sem morrer', 'streak', 5, face(2)),
  one('dez', 'chama o padre', '10 seguidas sem morrer', 'streak', 10, face(9)),
  one('chao', 'amigo do chão', 'morra 100 vezes', 'deaths', 100, gun('marmita')),
  one('tenis', 'gastou o tênis', 'ande 10 km', 'foot', 10_000, gun('chinelo')),
  one('gasolina', 'sem gasolina', 'dirija 10 km', 'road', 10_000, face(12)),
  one('carona', 'só de carona', '3 minutos de carona', 'ride', 180, face(5)),
  one('arsenal', 'uma de cada', 'derrube com 20 armas diferentes', 'guns', 20, gun('serrada')),
  one('turista', 'turista', 'jogue em 12 mapas', 'maps', 12, face(14)),
  one('largada', 'deu a largada', 'termine 5 corridas', 'races', 5, face(18)),
  one('podio', 'primeiro lugar', 'ganhe 5 corridas', 'podiums', 5, face(20)),
  one('time', 'carregou o time', 'ganhe 10 partidas', 'wins', 10, face(8)),
  one('quadro', 'não era pra mexer no quadro', 'seja pego por uma imagem no gm_construção', 'haunted', 1, face(3)),
  one('aquecimento', 'só estava aquecendo', 'derrube 10 pessoas', 'kills', 10, gun('fofoqueira')),
  one('sem-freio', 'sem freio', 'derrube 50 pessoas', 'kills', 50, gun('tijolao')),
  one('olho-clinico', 'olho clínico', 'acerte 5 tiros na cabeça', 'heads', 5, gun('zarolho')),
  one('cirurgiao', 'cirurgião de esquina', 'acerte 50 tiros na cabeça', 'heads', 50, gun('aposentadoria')),
  one('maos-sujas', 'mãos sujas', 'vença 5 brigas no corpo a corpo', 'melee', 5, gun('cutelo')),
  one('sem-distancia', 'sem distância', 'vença 50 brigas no corpo a corpo', 'melee', 50, gun('gemeas')),
  one('estouro-inicial', 'fogos de abertura', 'consiga 5 eliminações com explosões', 'boom', 5, gun('bombinha')),
  one('demolicao', 'demolição controlada', 'consiga 100 eliminações com explosões', 'boom', 100, gun('pasteleira')),
  one('curto-circuito', 'curto-circuito', 'consiga 10 eliminações com plasma', 'plasma', 10, gun('faisca')),
  one('alta-tensao', 'alta tensão', 'consiga 75 eliminações com plasma', 'plasma', 75, gun('faisca')),
  one('faixa-preta', 'faixa preta no trânsito', 'atropele 10 pessoas', 'runover', 10, gun('atropelo')),
  one('carroceria', 'a janela é opcional', 'consiga 50 eliminações de dentro de carros', 'window', 50, gun('uzinha')),
  one('gravidade-opcional', 'gravidade opcional', 'consiga 5 eliminações no ar', 'air', 5, gun('mola')),
  one('orbita', 'em órbita', 'consiga 50 eliminações no ar', 'air', 50, gun('mola')),
  one('ponto-cego', 'ponto cego', 'elimine alguém a mais de 40 metros', 'far', 1, gun('zarolho')),
  one('longe-de-casa', 'longe de casa', 'consiga 50 eliminações a mais de 40 metros', 'far', 50, gun('aposentadoria')),
  one('trinca', 'trinca perfeita', 'consiga 3 eliminações seguidas sem morrer', 'streak', 3, face(2)),
  one('intocavel', 'intocável', 'consiga 20 eliminações seguidas sem morrer', 'streak', 20, face(9)),
  one('quilometro', 'primeiro quilômetro', 'ande 1 km a pé', 'foot', 1_000, gun('chinelo')),
  one('volta-no-quarteirao', 'volta no quarteirão', 'dirija 1 km', 'road', 1_000, face(12)),
  one('carona-curta', 'pode deixar que eu vou', 'passe 30 segundos como passageira', 'ride', 30, face(5)),
  one('primeira-bandeirada', 'bandeirada!', 'termine sua primeira corrida', 'races', 1, face(18)),
  one('colecionador-de-podios', 'lugar cativo no pódio', 'vença 25 corridas', 'podiums', 25, face(20)),
  one('primeira-vitoria', 'hoje tem comemoração', 'vença sua primeira partida', 'wins', 1, face(8)),
  one('assombracao', 'já vi esse filme', 'seja pego por 5 imagens no gm_construção', 'haunted', 5, face(3)),
];
