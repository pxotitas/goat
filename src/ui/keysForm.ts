import { ACTION_NAMES, ACTIONS, assign, defaultBindings, keyName, loadBindings, saveBindings, SLOTS_PER_ACTION, type Action, type Bindings } from '../input/bindings';
import { find } from './dom';
import './keysForm.css';

/** Título que entra antes da ação. */
const GROUPS: Partial<Record<Action, string>> = { forward: 'movimento', fire: 'tiro', slot1: 'armas', camera: 'tela e conversa' };
const SLOT_NAMES = ['principal', 'reserva'];

interface Waiting {
  action: Action;
  slot: number;
}

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, props: object = {}) => Object.assign(document.createElement(tag), props);

/** Lista de teclas da página de controles. Clica num dos dois espaços e aperta a tecla nova. */
export class KeysForm {
  bindings: Bindings = loadBindings();
  onChange: (bindings: Bindings) => void = () => {};
  private readonly buttons = new Map<Action, HTMLButtonElement[]>();
  private readonly hint = find<HTMLElement>('#keys-hint');
  private waiting: Waiting | null = null;
  /** O botão do mouse ou a tecla que acabou de ser pega ainda vai soltar e virar clique. */
  private swallow = false;

  constructor() {
    const list = find('#bindings');
    list.replaceChildren(...ACTION_NAMES.flatMap((action) => {
      const title = GROUPS[action];
      return title ? [make('li', { className: 'group', textContent: title }), this.row(action)] : [this.row(action)];
    }));
    list.before(this.hint);
    find('#reset-keys').addEventListener('click', () => {
      this.commit(defaultBindings());
      this.stop('tudo voltou pro padrão.');
    });
    this.listen();
    this.draw();
  }

  /** Relê o que está salvo, quando a conta trouxe outras teclas. */
  refresh(): void {
    this.bindings = loadBindings();
    this.onChange(this.bindings);
    this.draw();
  }

  private row(action: Action): HTMLLIElement {
    const buttons = Array.from({ length: SLOTS_PER_ACTION }, (_, slot) => {
      const button = make('button', { type: 'button' });
      button.addEventListener('click', () => {
        if (this.swallow) return;
        this.waiting = { action, slot };
        this.say(`aperte a tecla pra "${ACTIONS[action][0]}". esc desiste, delete apaga.`);
        this.draw();
      });
      return button;
    });
    this.buttons.set(action, buttons);
    const row = make('li');
    row.append(make('span', { textContent: ACTIONS[action][0] }), ...buttons);
    return row;
  }

  /** Esperando de verdade: se a pessoa saiu da página, desiste em vez de engolir o teclado. */
  private get listening(): boolean {
    if (this.waiting && this.hint.offsetParent === null) this.stop('');
    return this.waiting !== null;
  }

  private listen(): void {
    const block = (e: Event) => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    addEventListener('keydown', (e) => {
      this.swallow = false;
      if (!this.listening) return;
      block(e);
      if (e.repeat) return;
      this.swallow = true;
      if (e.code === 'Escape') this.stop('');
      else this.take(e.code === 'Delete' || e.code === 'Backspace' ? null : e.code);
    }, true);
    addEventListener('keyup', (e) => {
      if (this.swallow) block(e);
      this.swallow = false;
    }, true);
    addEventListener('mousedown', (e) => {
      this.swallow = false;
      if (!this.listening) return;
      const { action, slot } = this.waiting!;
      const onSelf = e.target instanceof Node && this.buttons.get(action)![slot].contains(e.target);
      // Clique esquerdo só vale em cima do próprio espaço: fora dele é pra escolher outro ou desistir.
      if (e.button === 0 && !onSelf) {
        const onSlot = e.target instanceof Element && e.target.closest('#bindings button');
        if (!onSlot) this.stop('');
        return;
      }
      block(e);
      this.swallow = true;
      this.take(`mouse${e.button}`);
    }, true);
    const release = (e: Event) => {
      if (!this.swallow) return;
      block(e);
      // O clique vem logo depois do mouseup.
      setTimeout(() => (this.swallow = false), 0);
    };
    for (const type of ['mouseup', 'auxclick', 'contextmenu']) addEventListener(type, release, true);
    addEventListener('wheel', (e) => {
      if (!this.listening) return;
      const { action, slot } = this.waiting!;
      // Rolar a lista não pode virar tecla.
      if (!(e.target instanceof Node && this.buttons.get(action)![slot].contains(e.target))) return;
      block(e);
      this.take('wheel');
    }, { capture: true, passive: false });
  }

  private take(code: string | null): void {
    const { action, slot } = this.waiting!;
    const result = assign(this.bindings, action, slot, code);
    if (!result) {
      this.say(code === 'wheel' ? 'a roda não dá pra segurar. escolha outra.' : 'essa tecla é do navegador. tenta outra.');
      return;
    }
    this.commit(result.bindings);
    const lost = result.stolen.map((other) => `"${ACTIONS[other][0]}"`).join(' e ');
    this.stop(code === null ? 'apagado.' : lost ? `salvo. ${keyName(code)} saiu de ${lost}.` : 'salvo.');
  }

  private commit(bindings: Bindings): void {
    this.bindings = bindings;
    saveBindings(bindings);
    this.onChange(bindings);
  }

  private stop(message: string): void {
    this.waiting = null;
    this.say(message);
    this.draw();
  }

  private say(message: string): void {
    this.hint.textContent = message;
  }

  private draw(): void {
    for (const [action, buttons] of this.buttons) {
      buttons.forEach((button, slot) => {
        const waiting = this.waiting?.action === action && this.waiting.slot === slot;
        const key = this.bindings[action][slot];
        const text = waiting ? 'aperte…' : key ? keyName(key) : '+';
        button.classList.toggle('waiting', waiting);
        button.classList.toggle('empty', !key && !waiting);
        button.replaceChildren(make('kbd', { textContent: text }));
        button.ariaLabel = `${ACTIONS[action][0]}, tecla ${SLOT_NAMES[slot]}: ${key ? keyName(key) : 'nenhuma'}`;
      });
    }
  }
}
