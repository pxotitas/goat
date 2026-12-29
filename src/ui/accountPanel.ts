import type { Account } from '../account/account';
import type { AddFriendResult, Friend, OpenRoom, Showcase, Tag } from '../account/client';
import type { TagBadge } from '../net/protocol';
import { find } from './dom';
import { ProfileCard } from './profileCard';
import { makeTagBadge, TAG_ICONS } from './tagBadge';
import { SignIn } from './signIn';
import { portrait, type TrophyIcons } from './trophies';

const REFRESH_MS = 15_000;
const ADD_RESULTS: Record<AddFriendResult, string> = {
  sent: 'pedido enviado.',
  accepted: 'agora vocês são amigos.',
  friends: 'vocês já são amigos.',
  missing: 'não achei ninguém com esse nome.',
  self: 'esse é você.',
  full: 'sua lista de amigos está cheia.',
};

interface PanelEvents {
  onRooms(rooms: readonly OpenRoom[], friends: readonly Friend[]): void;
  onJoin(code: string): void;
}

/** Página "conta e amigos". */
export class AccountPanel {
  private readonly root = find<HTMLElement>('#account');
  private readonly signIn: SignIn;
  private readonly profile = find<HTMLElement>('#profile');
  private readonly status = find<HTMLElement>('#account-status');
  private readonly list = find<HTMLElement>('#friend-list');
  private readonly card: ProfileCard;
  private readonly showcases = new Map<string, Showcase>();
  private dates = new Map<string, string>();
  private readonly adding = find<HTMLFormElement>('#add-friend');
  private readonly tagChoices = find<HTMLElement>('#tag-choices');
  private readonly profileTags = find<HTMLElement>('#profile-tags');
  private readonly adminNav = find<HTMLButtonElement>('#tag-admin-nav');
  private readonly adminList = find<HTMLElement>('#tag-admin-list');
  private readonly adminForm = find<HTMLFormElement>('#tag-admin-form');
  private readonly adminName = find<HTMLInputElement>('#tag-admin-name');
  private readonly adminColor = find<HTMLInputElement>('#tag-admin-color');
  private readonly adminIcons = find<HTMLFieldSetElement>('#tag-admin-icons');
  private readonly adminStatus = find<HTMLElement>('#tag-admin-status');
  private readonly adminSubmit = find<HTMLButtonElement>('#tag-admin-submit');
  private readonly adminCancel = find<HTMLButtonElement>('#tag-admin-cancel');
  private readonly adminTitle = find<HTMLElement>('#tag-admin-form-title');
  private adminAllowed = false;
  private editingTag: number | null = null;

  constructor(
    private readonly account: Account,
    private readonly events: PanelEvents,
  ) {
    this.signIn = new SignIn(account);
    this.card = new ProfileCard(account, (progress, action) => this.run(progress, action));
    document.addEventListener('goat:profile', (event) => {
      const detail = (event as CustomEvent<{ name: string; photo: string | null; tags: TagBadge[]; verified: boolean }>).detail;
      if (detail) this.card.openMember(detail.name, detail.photo, detail.tags, detail.verified);
    });
    find('#sign-out').addEventListener('click', () => this.run('saindo', () => account.signOut()));
    find('#tab-portrait').addEventListener('change', (event) => {
      const input = event.target as HTMLInputElement;
      if (input.name === 'tab-portrait' && input.checked) account.setTabPortrait(input.value as 'skin' | 'photo');
    });

    this.onSubmit('#change-password', 'trocando a senha', async () => {
      const [current, next] = [find<HTMLInputElement>('#old-password'), find<HTMLInputElement>('#new-password')];
      await (await account.client()).changePassword(account.name!, current.value, next.value);
      current.value = next.value = '';
      return 'senha trocada.';
    });
    this.onSubmit('#delete-account', 'apagando a conta', async () => {
      const password = find<HTMLInputElement>('#delete-password');
      await account.deleteAccount(password.value);
      password.value = '';
      return 'conta apagada.';
    });
    this.onSubmit('#add-friend', 'procurando', async () => {
      const friend = find<HTMLInputElement>('#friend-name');
      const name = friend.value.trim();
      if (!name) return ADD_RESULTS.missing;
      const result = await (await account.client()).addFriend(name);
      friend.value = '';
      await this.refresh();
      return ADD_RESULTS[result];
    });
    this.adminIcons.append(...Object.entries(TAG_ICONS).map(([icon, glyph]) => {
      const label = document.createElement('label');
      const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'tag-admin-icon', value: icon, checked: icon === 'none' });
      label.append(input, document.createTextNode(glyph || 'sem ícone'));
      return label;
    }));
    this.adminForm.addEventListener('submit', (event) => {
      event.preventDefault();
      this.saveTag();
    });
    this.adminCancel.addEventListener('click', () => this.resetTagForm());

    setInterval(() => {
      if (account.name && !document.hidden && !document.body.classList.contains('playing')) void this.refresh();
    }, REFRESH_MS);
  }

  setIcons(icons: TrophyIcons): void {
    this.card.setIcons(icons);
  }

  /** Saiu conquista nova, ou a conta trouxe algumas. */
  showTrophies(): void {
    this.card.show();
  }

  /** Mostra o lado certo: formulário de entrada ou a conta aberta. */
  show(): void {
    const { name } = this.account;
    this.root.classList.toggle('signed-out', name === null);
    find<HTMLElement>('#sign-in').hidden = name !== null;
    for (const part of [this.profile, this.adding, find<HTMLElement>('#friends')]) part.hidden = name === null;
    this.signIn.reset();
    this.card.show();
    find<HTMLInputElement>('#tab-skin').checked = this.account.tabPortrait === 'skin';
    const photoMode = find<HTMLInputElement>('#tab-photo');
    photoMode.checked = this.account.tabPortrait === 'photo';
    photoMode.disabled = this.account.photo === null;
    this.adminAllowed = false;
    this.adminNav.hidden = true;
    this.say(this.account.sessionBlocked ? this.account.sessionMessage : '');
    this.showcases.clear();
    this.dates.clear();
    this.list.replaceChildren();
    if (!name) return;
    void this.refreshAdminAccess();
    find('#profile-name').textContent = name;
    void this.refresh();
  }

  private onSubmit(selector: string, progress: string, action: () => Promise<string>): void {
    find<HTMLFormElement>(selector).addEventListener('submit', (e) => {
      e.preventDefault();
      this.run(progress, action);
    });
  }

  private run(progress: string, action: () => Promise<string | void>): void {
    const buttons = [...document.querySelectorAll<HTMLButtonElement>('#account button')];
    for (const button of buttons) button.disabled = true;
    this.say(progress);
    action()
      .then((message) => this.say(message ?? ''))
      .catch((error: Error) => this.say(error.message))
      .finally(() => {
        for (const button of buttons) button.disabled = false;
      });
  }

  say(message: string): void {
    this.status.textContent = message;
  }

  async refresh(): Promise<void> {
    const client = await this.account.client();
    await this.refreshTags().catch(() => undefined);
    const [friends, rooms] = await Promise.all([client.listFriends(), client.listRooms()]).catch(() => [null, null]);
    if (!friends || !rooms || !this.account.name) return;
    await this.fetchShowcases(friends).catch(() => undefined);
    this.events.onRooms(rooms, friends);
    this.list.replaceChildren(...friends.map((friend) => this.row(friend)));
    if (friends.length === 0) this.list.append(Object.assign(document.createElement('li'), { textContent: 'ninguém ainda. peça o nome de alguém do grupo.' }));
  }

  private async refreshTags(): Promise<void> {
    const api = await this.account.client();
    if (!this.account.name) return;
    const [tags, selected] = await Promise.all([api.listTags(), api.myTagIds()]);
    const chosen = new Set(selected);
    this.profileTags.replaceChildren(...tags.filter((tag) => chosen.has(tag.id)).map(makeTagBadge));
    if (this.adminAllowed) this.renderTagAdmin(tags);
    this.tagChoices.replaceChildren(...tags.map((tag) => {
      const label = document.createElement('label');
      const input = Object.assign(document.createElement('input'), {
        type: 'checkbox',
        checked: tag.protected || chosen.has(tag.id),
        disabled: tag.protected,
      });
      input.addEventListener('change', () => this.run('salvando tags', async () => {
        const next = new Set(chosen);
        if (input.checked) next.add(tag.id);
        else next.delete(tag.id);
        try {
          await api.setMyTags([...next]);
        } finally {
          await this.refreshTags();
        }
        return 'tags atualizadas.';
      }));
      label.append(input, makeTagBadge(tag));
      return label;
    }));
    if (tags.length === 0) this.tagChoices.append(document.createTextNode('nenhuma tag disponível.'));
  }

  private async refreshAdminAccess(): Promise<void> {
    const name = this.account.name;
    if (!name) return;
    const allowed = await (await this.account.client()).isTagAdmin().catch(() => false);
    if (this.account.name !== name) return;
    this.adminAllowed = allowed;
    this.adminNav.hidden = !allowed;
    if (allowed) await this.refreshTags().catch(() => undefined);
  }

  private renderTagAdmin(tags: readonly Tag[]): void {
    this.adminList.replaceChildren(...tags.map((tag) => {
      const row = document.createElement('li');
      row.append(makeTagBadge(tag));
      const actions = document.createElement('div');
      const edit = Object.assign(document.createElement('button'), { type: 'button', className: 'quiet', textContent: 'editar' });
      edit.addEventListener('click', () => this.editTag(tag));
      const remove = Object.assign(document.createElement('button'), { type: 'button', className: 'quiet', textContent: 'apagar', disabled: tag.protected });
      remove.addEventListener('click', () => this.adminTask('apagando tag', async () => {
        await (await this.account.client()).deleteTag(tag.id);
        await this.refreshTags();
        return 'tag apagada.';
      }));
      actions.append(edit, remove);
      row.append(actions);
      return row;
    }));
  }

  private editTag(tag: Tag): void {
    this.editingTag = tag.id;
    this.adminName.value = tag.name;
    this.adminColor.value = tag.color;
    for (const input of this.adminIcons.querySelectorAll<HTMLInputElement>('input')) input.checked = input.value === tag.icon;
    this.adminTitle.textContent = 'editar tag';
    this.adminSubmit.textContent = 'salvar alterações';
    this.adminCancel.hidden = false;
    this.adminName.focus();
  }

  private resetTagForm(): void {
    this.editingTag = null;
    this.adminForm.reset();
    this.adminColor.value = '#ffe21a';
    this.adminIcons.querySelector<HTMLInputElement>('input')!.checked = true;
    this.adminTitle.textContent = 'criar tag';
    this.adminSubmit.textContent = 'criar tag';
    this.adminCancel.hidden = true;
  }

  private saveTag(): void {
    const name = this.adminName.value.trim();
    if (!name) {
      this.adminStatus.textContent = 'escreva um nome.';
      return;
    }
    const id = this.editingTag;
    const color = this.adminColor.value;
    const icon = this.adminIcons.querySelector<HTMLInputElement>('input:checked')?.value ?? 'none';
    this.adminTask(id === null ? 'criando tag' : 'salvando tag', async () => {
      const api = await this.account.client();
      if (id === null) await api.createTag(name, color, icon);
      else await api.updateTag(id, name, color, icon);
      this.resetTagForm();
      await this.refreshTags();
      return id === null ? 'tag criada.' : 'tag atualizada.';
    });
  }

  private adminTask(progress: string, action: () => Promise<string>): void {
    this.adminStatus.textContent = progress;
    void action().then((message) => (this.adminStatus.textContent = message)).catch((error: Error) => (this.adminStatus.textContent = error.message));
  }

  /** Só baixa a vitrine de quem mudou desde a última vez. */
  private async fetchShowcases(friends: readonly Friend[]): Promise<void> {
    const client = await this.account.client();
    const dates = await client.showcaseDates();
    const changed = friends.filter(({ id }) => dates.has(id) && dates.get(id) !== this.dates.get(id)).map(({ id }) => id);
    if (changed.length > 0) for (const [id, showcase] of await client.loadShowcases(changed)) this.showcases.set(id, showcase);
    this.dates = dates;
  }

  private row({ id, name, state, room }: Friend): HTMLLIElement {
    const row = document.createElement('li');
    const label = document.createElement('div');
    const detail = { friend: room ? 'numa sala aberta' : 'amigo', sent: 'pedido enviado', received: 'quer ser seu amigo' }[state];
    label.append(name, Object.assign(document.createElement('small'), { textContent: detail }));
    const showcase = this.showcases.get(id);
    const face = Object.assign(document.createElement('button'), { type: 'button', className: 'face', ariaLabel: `perfil de ${name}`, disabled: state !== 'friend' });
    face.append(portrait(name, showcase?.photo ?? null), label);
    face.addEventListener('click', () => this.card.openFriend(name, showcase));
    row.append(face);
    const button = (text: string, className: string, act: () => void) => {
      const element = Object.assign(document.createElement('button'), { type: 'button', className, textContent: text, ariaLabel: `${text}: ${name}` });
      element.addEventListener('click', act);
      row.append(element);
    };
    const change = (method: 'acceptFriend' | 'removeFriend') => () =>
      this.run('', async () => {
        await (await this.account.client())[method](id);
        await this.refresh();
      });
    if (room) button('entrar', 'solid', () => this.events.onJoin(room));
    if (state === 'received') button('aceitar', 'solid', change('acceptFriend'));
    button({ friend: 'desfazer', sent: 'cancelar', received: 'recusar' }[state], 'quiet', change('removeFriend'));
    return row;
  }
}
