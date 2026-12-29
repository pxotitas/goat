import { isPhoto } from './photo';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Endereço e chave publicável: feitos pra ficar no navegador. Quem protege os dados
 * são as regras do banco, em supabase/migrations. A chave de serviço nunca entra aqui.
 */
const URL = 'https://zqaapaadkrolfbpxkyoo.supabase.co';
const PUBLISHABLE_KEY = 'sb_publishable_nHrKDHVXqEO0pk0QrnAKsQ_xMcF55rM';
/** A conta é só nome e senha. O e-mail existe porque o serviço de login exige um, e nunca recebe nada. */
/** Parte do login de quem já tem conta: não muda com o nome do jogo. */
const emailOf = (name: string) => `${name.toLowerCase()}@shitty-fps.invalid`;

export interface Friend {
  id: string;
  name: string;
  state: 'friend' | 'sent' | 'received';
  /** Código da sala em que está, se for amigo e a sala estiver aberta pra você. */
  room: string | null;
}

/** O que aparece no perfil de alguém. */
export interface Showcase {
  photo: string | null;
  achievements: string[];
}

export interface Tag {
  id: number;
  name: string;
  protected: boolean;
}

export interface RoomBadge {
  tags: string[];
  photo: string | null;
}

export interface VerifiedAccount extends RoomBadge {
  name: string;
}

export interface OpenRoom {
  code: string;
  host: string;
  visibility: 'public' | 'friends';
  map: string;
  players: number;
}

export type AddFriendResult = 'sent' | 'accepted' | 'friends' | 'missing' | 'self' | 'full';

/** Erro com texto pronto pra mostrar. */
export class AccountError extends Error {}

const OFFLINE = 'sem conexão com o servidor de contas. tenta de novo.';

/** Conversa com o servidor de contas. Só é baixado quando alguém usa conta. */
export class AccountClient {
  private readonly supabase: SupabaseClient = createClient(URL, PUBLISHABLE_KEY);

  async currentName(): Promise<string | null> {
    const { data } = await this.supabase.auth.getSession();
    if (!data.session) return null;
    const { data: profile, error } = await this.supabase.from('profiles').select('name').eq('id', data.session.user.id).maybeSingle();
    if (error) throw new AccountError(OFFLINE);
    if (profile) return profile.name as string;
    await this.signOut();
    return null;
  }

  async signUp(name: string, password: string): Promise<void> {
    const response = await fetch(`${URL}/functions/v1/signup`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', apikey: PUBLISHABLE_KEY },
      body: JSON.stringify({ name, password }),
    }).catch(() => {
      throw new AccountError(OFFLINE);
    });
    if (!response.ok) {
      const { error } = (await response.json().catch(() => ({}))) as { error?: string };
      throw new AccountError(error ?? OFFLINE);
    }
    await this.signIn(name, password);
  }

  async signIn(name: string, password: string): Promise<void> {
    const { error } = await this.supabase.auth.signInWithPassword({ email: emailOf(name), password });
    if (!error) return;
    if (error.status === 429) throw new AccountError('muitas tentativas. espera uns minutos.');
    // Mesma mensagem pros dois casos, pra não contar quais nomes existem.
    throw new AccountError(error.status === 400 ? 'nome ou senha errados.' : OFFLINE);
  }

  async signOut(): Promise<void> {
    await this.supabase.auth.signOut({ scope: 'local' });
  }

  async changePassword(name: string, current: string, next: string): Promise<void> {
    await this.signIn(name, current);
    const { error } = await this.supabase.auth.updateUser({ password: next });
    if (error) throw new AccountError('essa senha não serve. tenta outra, maior.');
    // Quem tiver entrado em outro lugar com a senha antiga sai.
    await this.supabase.auth.signOut({ scope: 'others' });
  }

  async deleteAccount(name: string, password: string): Promise<void> {
    await this.signIn(name, password);
    await this.call('delete_account');
    await this.signOut();
  }

  async loadSettings(): Promise<Record<string, unknown> | null> {
    const { data, error } = await this.supabase.from('settings').select('data').maybeSingle();
    if (error) throw new AccountError(OFFLINE);
    return (data?.data as Record<string, unknown> | undefined) ?? null;
  }

  async saveSettings(data: Record<string, string>): Promise<void> {
    const { error } = await this.supabase.from('settings').upsert({ data, updated_at: new Date().toISOString() });
    if (error) throw new AccountError(OFFLINE);
  }

  /** Quando cada vitrine que dá pra ver mudou pela última vez. É leve, então serve pra saber quais baixar. */
  async showcaseDates(): Promise<Map<string, string>> {
    const { data, error } = await this.supabase.from('showcases').select('user_id, updated_at');
    if (error) throw new AccountError(OFFLINE);
    return new Map(data.map(({ user_id, updated_at }) => [user_id as string, updated_at as string]));
  }

  async loadShowcases(ids: readonly string[]): Promise<Map<string, Showcase>> {
    const { data, error } = await this.supabase.from('showcases').select('user_id, photo, achievements').in('user_id', [...ids]);
    if (error) throw new AccountError(OFFLINE);
    return new Map(data.map(({ user_id, photo, achievements }) => [user_id as string, { photo: isPhoto(photo) ? photo : null, achievements: String(achievements).split(',').filter(Boolean) }]));
  }

  async ownShowcase(): Promise<Showcase | null> {
    const { data } = await this.supabase.auth.getSession();
    const id = data.session?.user.id;
    return id ? ((await this.loadShowcases([id])).get(id) ?? null) : null;
  }

  async saveShowcase({ photo, achievements }: Partial<Showcase>): Promise<void> {
    const change = { ...(photo !== undefined && { photo }), ...(achievements && { achievements: achievements.join(',') }) };
    const { error } = await this.supabase.from('showcases').upsert(change);
    if (error) throw new AccountError(OFFLINE);
  }

  async listTags(): Promise<Tag[]> {
    const { data, error } = await this.supabase.from('tags').select('id, name, protected').order('name');
    if (error) throw new AccountError(OFFLINE);
    return data as Tag[];
  }

  async myTagIds(): Promise<number[]> {
    const { data, error } = await this.supabase.from('profile_tags').select('tag_id');
    if (error) throw new AccountError(OFFLINE);
    return data.map(({ tag_id }) => Number(tag_id));
  }

  setMyTags = (ids: number[]) => this.call<void>('set_my_tags', { tag_ids: ids });
  createTag = (name: string) => this.call<void>('create_tag', { tag_name: name });

  async myRoomBadge(): Promise<RoomBadge> {
    const row = (await this.call<RoomBadge[]>('my_room_badge'))[0];
    return {
      tags: Array.isArray(row?.tags) ? row.tags.filter((tag): tag is string => typeof tag === 'string') : [],
      photo: isPhoto(row?.photo) ? row.photo : null,
    };
  }

  listFriends = () => this.call<Friend[]>('list_friends');
  addFriend = (name: string) => this.call<AddFriendResult>('add_friend', { friend_name: name });
  acceptFriend = (id: string) => this.call<void>('accept_friend', { other: id });
  removeFriend = (id: string) => this.call<void>('remove_friend', { other: id });

  listRooms = () => this.call<OpenRoom[]>('list_rooms');
  closeRoom = () => this.call<void>('close_room');
  publishRoom = ({ code, visibility, map, players }: Omit<OpenRoom, 'host'>) =>
    this.call<void>('publish_room', { room_code: code, room_visibility: visibility, room_map: map, room_players: players });

  /** Bilhete que prova pro host quem está entrando. null se a sala não está publicada. */
  requestTicket = (code: string) => this.call<string | null>('request_ticket', { room_code: code });

  async redeemTicket(ticket: string): Promise<VerifiedAccount | null> {
    const row = (await this.call<VerifiedAccount[]>('redeem_ticket', { ticket }))[0];
    return row ? {
      name: row.name,
      tags: Array.isArray(row.tags) ? row.tags.filter((tag): tag is string => typeof tag === 'string') : [],
      photo: isPhoto(row.photo) ? row.photo : null,
    } : null;
  }

  async claimSession(onConflict: () => void): Promise<(() => Promise<void>) | null> {
    const { data } = await this.supabase.auth.getSession();
    const userId = data.session?.user.id;
    if (!userId) return async () => {};
    const key = crypto.randomUUID();
    const channel = this.supabase.channel(`account-session:${userId}`, {
      config: { private: true, presence: { key } },
    });
    return new Promise((resolve, reject) => {
      let settled = false;
      let blocked = false;
      let readyAt = 0;
      let timeout: ReturnType<typeof setTimeout> | undefined;
      const remove = async () => {
        await this.supabase.removeChannel(channel);
      };
      const fail = () => {
        if (settled) return;
        settled = true;
        if (timeout) clearTimeout(timeout);
        void remove();
        reject(new AccountError('não consegui conferir se a conta já está aberta em outro lugar. tenta de novo.'));
      };
      const check = () => {
        const sessions = Object.values(channel.presenceState()).flat() as { key?: string; startedAt?: number }[];
        if (!sessions.some((session) => session.key === key)) return;
        if (!readyAt) {
          readyAt = Date.now() + 400;
          setTimeout(check, 400);
          return;
        }
        if (Date.now() < readyAt) return;
        const first = [...sessions].sort((a, b) => (a.startedAt ?? 0) - (b.startedAt ?? 0) || String(a.key).localeCompare(String(b.key)))[0];
        if (first.key !== key) {
          if (!settled) {
            settled = true;
            if (timeout) clearTimeout(timeout);
            void remove();
            resolve(null);
          } else if (!blocked) {
            blocked = true;
            onConflict();
            void remove();
          }
          return;
        }
        if (!settled) {
          settled = true;
          if (timeout) clearTimeout(timeout);
          resolve(remove);
        }
      };
      channel.on('presence', { event: 'sync' }, check);
      channel.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          if (await channel.track({ key, startedAt: Date.now() }) !== 'ok') fail();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') fail();
      });
      timeout = setTimeout(fail, 8000);
    });
  }

  private async call<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
    const { data, error } = await this.supabase.rpc(name, args);
    if (error) throw new AccountError(error.code === 'P0001' ? error.message : error.code === '23505' ? 'essa tag já existe.' : OFFLINE);
    return data as T;
  }
}
