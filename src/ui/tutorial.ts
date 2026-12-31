import type { Menu, Page } from './menu';
import './tutorial.css';

const SEEN = 'goat-tutorial';

interface Step {
  page: Page;
  title: string;
  text: string;
}

const STEPS: readonly Step[] = [
  { page: 'play-page', title: 'bem-vindo ao goat', text: 'é um tiroteio de ovelha e bode. em um minuto te mostro onde fica tudo.' },
  { page: 'account', title: 'sua conta', text: 'em configurações, conta, clique em "criar uma conta": é só nome e senha. ela guarda suas tralhas, amigos e conquistas. dá pra jogar sem.' },
  { page: 'arsenal', title: 'suas armas', text: 'no arsenal você escolhe as armas que leva. alguns modos entregam a arma por você, e no casual você compra na loja da partida.' },
  { page: 'wardrobe', title: 'seu bicho', text: 'em personagem você escolhe quem vai ser. todo mundo apanha igual, só muda a cara.' },
  { page: 'play-page', title: 'entrar numa partida', text: '"entrar numa sala" mostra as salas abertas e aceita o código que te passaram. "criar partida" faz a sua: escolha modo e mapa e mande o convite.' },
  { page: 'create', title: 'jogar contra bots', text: 'ao criar a partida, ligue os bots e escolha a dificuldade. serve pra treinar sozinho ou completar o time.' },
  { page: 'options', title: 'opções', text: 'aqui ficam vídeo, jogo e som. nas abas do lado você muda a mira e os controles.' },
  { page: 'keys', title: 'controles', text: 'veja e troque as teclas. no celular dá pra mudar os botões de lugar. durante a partida, esc pausa.' },
  { page: 'play-page', title: 'é isso', text: 'aperte o botão de jogar e vai. pra rever isto, tem um botão em configurações, jogo e vídeo.' },
];

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}) => Object.assign(document.createElement(tag), props);

/** Passeio pelo menu na primeira visita. Abre cada página enquanto explica. */
export class Tutorial {
  private readonly card = make('aside', { id: 'tutorial', hidden: true });
  private readonly title = make('h2');
  private readonly text = make('p');
  private readonly count = make('small');
  private readonly back = make('button', { type: 'button', className: 'quiet', textContent: 'voltar' });
  private readonly next = make('button', { type: 'button', className: 'solid' });
  private step = 0;

  constructor(private readonly menu: Menu) {
    const skip = make('button', { type: 'button', className: 'quiet', textContent: 'pular tudo' });
    const bar = make('footer');
    bar.append(this.count, skip, this.back, this.next);
    this.card.setAttribute('aria-label', 'tutorial');
    this.card.setAttribute('aria-live', 'polite');
    this.card.append(this.title, this.text, bar);
    document.querySelector('#menu')!.append(this.card);
    skip.addEventListener('click', () => this.finish());
    this.back.addEventListener('click', () => this.show(this.step - 1));
    this.next.addEventListener('click', () => (this.step === STEPS.length - 1 ? this.finish() : this.show(this.step + 1)));
    const again = make('button', { type: 'button', className: 'quiet', textContent: 'ver o tutorial de novo' });
    again.addEventListener('click', () => this.show(0));
    document.querySelector('#options')!.append(again);
    if (!seen()) this.show(0);
  }

  private show(step: number): void {
    this.step = step;
    const { page, title, text } = STEPS[step];
    this.menu.openPage(page);
    this.title.textContent = title;
    this.text.textContent = text;
    this.count.textContent = `${step + 1} de ${STEPS.length}`;
    this.back.hidden = step === 0;
    this.next.textContent = step === STEPS.length - 1 ? 'bora' : 'próximo';
    this.card.hidden = false;
  }

  private finish(): void {
    this.card.hidden = true;
    this.menu.openPage('play-page');
    try {
      localStorage.setItem(SEEN, '1');
    } catch {
      // Sem armazenamento, o tutorial volta na próxima visita.
    }
  }
}

function seen(): boolean {
  try {
    return localStorage.getItem(SEEN) !== null;
  } catch {
    return false;
  }
}
