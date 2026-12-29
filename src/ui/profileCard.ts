import { ACHIEVEMENTS } from '../achievements/list';
import { loadProgress, unlocked } from '../achievements/progress';
import type { Account } from '../account/account';
import { shrinkPhoto } from '../account/photo';
import type { Showcase, Tag } from '../account/client';
import type { TagBadge } from '../net/protocol';
import { makeTagBadge } from './tagBadge';
import { find } from './dom';
import { portrait, trophyShelf, type TrophyIcons } from './trophies';

/** Foto e conquistas: as suas na página da conta, e as de um amigo numa janela. */
export class ProfileCard {
  private icons: TrophyIcons | null = null;
  private readonly shelf = find('#trophy-list');
  private readonly count = find('#trophy-count');
  private readonly frame = find('#own-portrait');
  private readonly file = find<HTMLInputElement>('#photo-file');
  private readonly remove = find<HTMLButtonElement>('#remove-photo');
  private readonly friend = find<HTMLDialogElement>('#friend-card');
  private readonly tags = find<HTMLElement>('#friend-tags');
  private readonly roles = find<HTMLElement>('#profile-role');
  private readonly roleMenu = find<HTMLElement>('#profile-role-menu');
  private readonly roleOptions = find<HTMLElement>('#profile-role-options');
  private profileName: string | null = null;
  private roleTags: Tag[] = [];

  constructor(
    private readonly account: Account,
    private readonly run: (progress: string, action: () => Promise<string | void>) => void,
  ) {
    find('#pick-photo').addEventListener('click', () => this.file.click());
    this.file.addEventListener('change', () => {
      const [file] = this.file.files ?? [];
      this.file.value = '';
      if (!file) return;
      run('guardando a foto', async () => {
        await account.setPhoto(await shrinkPhoto(file));
        this.show();
        return 'foto nova no ar.';
      });
    });
    this.remove.addEventListener('click', () =>
      run('tirando a foto', async () => {
        await account.setPhoto(null);
        this.show();
        return 'foto tirada.';
      }),
    );
    find('#close-friend').addEventListener('click', () => this.friend.close());
    find('#profile-role-add').addEventListener('click', () => (this.roleMenu.hidden = !this.roleMenu.hidden));
    find('#profile-role-save').addEventListener('click', () => {
      const name = this.profileName;
      if (!name) return;
      const status = find<HTMLElement>('#profile-role-status');
      this.run('salvando cargos', async () => {
        status.textContent = 'salvando...';
        try {
          const ids = [...this.roleOptions.querySelectorAll<HTMLInputElement>('input:checked')].map((input) => Number(input.value));
          await (await this.account.client()).assignProfileTags(name, ids);
          const selected = this.roleTags.filter((tag) => ids.includes(tag.id));
          this.tags.replaceChildren(...selected.map(makeTagBadge));
          document.dispatchEvent(new CustomEvent('goat:profile-tags-changed', { detail: { name, tags: selected } }));
          this.roleMenu.hidden = true;
          status.textContent = 'cargos atualizados.';
          return 'cargos atualizados.';
        } catch (error) {
          status.textContent = error instanceof Error ? error.message : 'não deu pra salvar os cargos.';
          throw error;
        }
      });
    });
    this.friend.addEventListener('click', (e) => {
      if (e.target === this.friend) this.friend.close();
    });
  }

  setIcons(icons: TrophyIcons): void {
    this.icons = icons;
    this.show();
  }

  show(): void {
    const progress = loadProgress();
    const done = new Set(unlocked(progress));
    this.count.textContent = `${done.size} de ${ACHIEVEMENTS.length}`;
    this.shelf.replaceChildren(...trophyShelf(done, this.icons, progress));
    const { name, photo } = this.account;
    this.frame.replaceChildren(portrait(name ?? '', photo));
    this.remove.hidden = photo === null;
  }

  openFriend(name: string, showcase: Showcase | undefined): void {
    this.openMember(name, showcase?.photo ?? null, [], true);
    const known = new Set(ACHIEVEMENTS.map(({ id }) => id));
    const done = new Set((showcase?.achievements ?? []).filter((id) => known.has(id)));
    find('#friend-count').textContent = done.size > 0 ? `${done.size} de ${ACHIEVEMENTS.length} conquistas` : 'nenhuma conquista ainda.';
    find('#friend-trophies').replaceChildren(...trophyShelf(done, this.icons, null).slice(0, done.size));
  }

  openMember(name: string, photo: string | null, tags: readonly TagBadge[], verified = false): void {
    this.profileName = name;
    find('#friend-portrait').replaceChildren(portrait(name, photo));
    find('#friend-title').textContent = name;
    find('#friend-count').textContent = '';
    this.tags.replaceChildren(...tags.map(makeTagBadge));
    find('#friend-trophies').replaceChildren();
    this.roles.hidden = true;
    this.roleMenu.hidden = true;
    this.roleOptions.replaceChildren();
    if (this.friend.open) this.friend.close();
    this.friend.showModal();
    if (verified) void this.prepareRoles(name);
  }

  private async prepareRoles(name: string): Promise<void> {
    try {
      const api = await this.account.client();
      if (!this.account.name || !(await api.isTagAdmin())) return;
      const [tags, selected] = await Promise.all([api.listTags(), api.profileTagIds(name)]);
      if (this.profileName !== name || !this.friend.open) return;
      this.roleTags = tags;
      this.tags.replaceChildren(...tags.filter((tag) => selected.includes(tag.id)).map(makeTagBadge));
      this.roles.hidden = false;
      this.roleOptions.replaceChildren(...tags.map((tag) => {
        const label = document.createElement('label');
        const input = Object.assign(document.createElement('input'), {
          type: 'checkbox',
          value: String(tag.id),
          checked: selected.includes(tag.id),
        });
        label.append(input, makeTagBadge(tag));
        return label;
      }));
    } catch {
      this.roles.hidden = true;
    }
  }
}
