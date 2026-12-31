import { PROGRESS_KEY, loadProgress, mergeProgress, readProgress, saveProgress, unlocked } from '../achievements/progress';
import { isTouch } from '../browser/device';
import { loadText, onSave, saveText } from '../browser/storage';
import type { AccountClient } from './client';

/** O que acompanha a pessoa de um computador pro outro. */
const SYNCED = ['settings', 'loadout', 'animal', 'keys', 'hotbar', 'crosshair', 'touch', 'tab-portrait', PROGRESS_KEY];
/** Vídeo do celular não serve pro PC, nem o contrário: no toque, o que é do PC só passa de volta pra conta. */
const OWN_HERE = new Set(isTouch ? ['settings'] : []);
const SAVE_DELAY = 2000;
const HINT_KEY = 'account';

/** Quem está logado, e as opções dela guardadas no servidor. */
export class Account {
  name: string | null = null;
  photo: string | null = null;
  sessionBlocked = false;
  sessionMessage = '';
  private releaseSession: (() => Promise<void>) | null = null;
  /** As conquistas que o servidor já sabe. */
  private shown = '';
  onChange: () => void = () => {};
  onProfileChange: () => void = () => {};
  /** A conta trouxe opções diferentes das deste navegador. */
  onSettings: () => void = () => {};
  private loading: Promise<AccountClient> | undefined;
  private saving: ReturnType<typeof setTimeout> | undefined;
  private receiving = false;
  private readonly kept: Record<string, unknown> = {};

  constructor() {
    onSave((key) => {
      if (this.name && !this.receiving && SYNCED.includes(key)) this.scheduleSave();
    });
  }

  get tabPortrait(): 'skin' | 'photo' {
    return loadText('tab-portrait') === 'photo' ? 'photo' : 'skin';
  }

  setTabPortrait(value: 'skin' | 'photo'): void {
    saveText('tab-portrait', value);
  }

  client(): Promise<AccountClient> {
    this.loading ??= import('./client').then(({ AccountClient }) => new AccountClient());
    return this.loading;
  }

  /** Volta pra conta da última vez. Quem nunca teve conta não baixa nada. */
  async resume(): Promise<void> {
    if (!loadText(HINT_KEY)) return;
    await this.refresh((await this.client()).currentName());
  }

  async signUp(name: string, password: string): Promise<void> {
    const client = await this.client();
    await client.signUp(name, password);
    await this.refresh(client.currentName());
  }

  async signIn(name: string, password: string): Promise<void> {
    const client = await this.client();
    await client.signIn(name, password);
    await this.refresh(client.currentName());
  }

  async signOut(): Promise<void> {
    await this.flush();
    await this.releaseActiveSession();
    await (await this.client()).signOut();
    this.name = null;
    // O próximo a entrar neste PC não herda as conquistas de quem saiu.
    saveProgress(readProgress(null));
    await this.refresh(Promise.resolve(null));
  }

  async setPhoto(photo: string | null): Promise<void> {
    await (await this.client()).saveShowcase({ photo });
    this.photo = photo;
    this.onChange();
  }

  async deleteAccount(password: string): Promise<void> {
    if (!this.name) return;
    clearTimeout(this.saving);
    await this.releaseActiveSession();
    await (await this.client()).deleteAccount(this.name, password);
    await this.refresh(Promise.resolve(null));
  }

  private async refresh(name: Promise<string | null>): Promise<void> {
    const nextName = await name;
    await this.releaseActiveSession();
    this.name = nextName;
    this.sessionBlocked = false;
    this.sessionMessage = '';
    if (this.name) {
      try {
        this.releaseSession = await (await this.client()).claimSession(() => this.blockSession());
        if (!this.releaseSession) {
          this.sessionBlocked = true;
          this.sessionMessage = 'essa conta já está aberta em outra aba ou dispositivo.';
        }
      } catch {
        this.sessionBlocked = true;
        this.sessionMessage = 'não consegui conferir se esta conta já está aberta em outro lugar. tente de novo ou saia da conta.';
      }
    }
    saveText(HINT_KEY, this.name ? '1' : '');
    this.photo = null;
    this.shown = '';
    this.onChange();
    if (this.name) {
      void Promise.all([this.pullSettings(), this.pullShowcase()])
        .then(() => this.publishAchievements())
        .catch(() => undefined);
    }
  }

  private blockSession(): void {
    if (this.sessionBlocked) return;
    this.sessionBlocked = true;
    this.sessionMessage = 'essa conta já está aberta em outra aba ou dispositivo.';
    this.onChange();
  }

  private async releaseActiveSession(): Promise<void> {
    const release = this.releaseSession;
    this.releaseSession = null;
    await release?.().catch(() => undefined);
  }

  private async pullSettings(): Promise<void> {
    const saved = await (await this.client()).loadSettings();
    if (!saved) {
      this.scheduleSave();
      return;
    }
    this.receiving = true;
    for (const key of SYNCED) {
      if (OWN_HERE.has(key)) {
        this.kept[key] = saved[key];
        continue;
      }
      const value = saved[key];
      if (key === PROGRESS_KEY) saveProgress(mergeProgress(loadProgress(), readProgress(typeof value === 'string' ? value : null)));
      else if (typeof value === 'string') saveText(key, value);
    }
    this.onSettings();
    this.receiving = false;
  }

  /** Perfil fora do ar não impede ninguém de entrar na conta. */
  private async pullShowcase(): Promise<void> {
    const showcase = await (await this.client()).ownShowcase().catch(() => null);
    this.photo = showcase?.photo ?? null;
    this.shown = showcase?.achievements.join(',') ?? '';
    this.onProfileChange();
    this.onChange();
  }

  private async publishAchievements(): Promise<void> {
    const achievements = unlocked(loadProgress());
    if (achievements.join(',') === this.shown) return;
    await (await this.client()).saveShowcase({ achievements }).then(() => (this.shown = achievements.join(',')), () => undefined);
  }

  private scheduleSave(): void {
    clearTimeout(this.saving);
    this.saving = setTimeout(() => void this.save(), SAVE_DELAY);
  }

  private async flush(): Promise<void> {
    clearTimeout(this.saving);
    await this.save();
  }

  private async save(): Promise<void> {
    if (!this.name) return;
    const data = Object.fromEntries(SYNCED.flatMap((key) => {
      if (OWN_HERE.has(key)) return typeof this.kept[key] === 'string' ? [[key, this.kept[key]]] : [];
      const value = loadText(key);
      return value === null ? [] : [[key, value]];
    }));
    await (await this.client()).saveSettings(data).catch(() => undefined);
    await this.publishAchievements();
  }
}
