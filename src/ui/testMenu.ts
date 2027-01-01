import { HostSession } from '../session/hostSession';
import { WEAPONS } from '../sim/weapons';
import './testMenu.css';

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, props: object = {}) => Object.assign(document.createElement(tag), props);

/** Menu de depuração ao lado da engrenagem, só pro dono no mapa de teste. */
export class TestMenu {
  private readonly button = make('button', { type: 'button', id: 'test-button', textContent: 'teste', hidden: true });
  private readonly panel = make('div', { id: 'test-menu', hidden: true });
  private session: HostSession | null = null;

  constructor() {
    document.querySelector('#corner')!.prepend(this.button);
    document.querySelector('#menu')!.append(this.panel);
    this.button.addEventListener('click', () => (this.panel.hidden = !this.panel.hidden));
  }

  bind(session: unknown): void {
    this.session = session instanceof HostSession && session.map.id === 'teste' ? session : null;
    this.button.hidden = this.session === null;
    this.panel.hidden = true;
    if (!this.session) return;
    this.panel.replaceChildren(
      this.toggle('imortal', 'god'),
      this.toggle('munição infinita', 'ammo'),
      this.weapons(),
    );
  }

  private toggle(text: string, key: 'god' | 'ammo'): HTMLElement {
    const label = make('label');
    const input = make('input', { type: 'checkbox', checked: this.session!.debug[key] });
    input.addEventListener('change', () => (this.session!.debug[key] = input.checked));
    label.append(input, text);
    return label;
  }

  private weapons(): HTMLElement {
    const label = make('label', { textContent: 'arma' });
    const select = make('select');
    select.append(...WEAPONS.map(({ name }, index) => make('option', { value: String(index), textContent: name })));
    select.addEventListener('change', () => this.session!.give(Number(select.value)));
    label.append(select);
    return label;
  }
}
