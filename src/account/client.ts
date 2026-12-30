import { isPhoto } from './photo';
import type { TagBadge } from '../net/protocol';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Endereço e chave publicável: feitos pra ficar no navegador. Quem protege os dados
 * são as regras do banco, em supabase/migrations. A chave de serviço nunca entra aqui.
 */
export const SUPABASE_URL = 'https://zqaapaadkrolfbpxkyoo.supabase.co';
export const PUBLISHABLE_KEY = 'sb_publishable_nHrKDHVXqEO0pk0QrnAKsQ_xMcF55rM';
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

export interface Tag extends TagBadge {
  protected: boolean;
}

export interface RoomBadge {
  tags: TagBadge[];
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

const TAG_ICONS = ['none', 'star', 'crown', 'shield', 'bolt', 'heart', 'diamond'];

function cleanTagBadges(value: unknown): TagBadge[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((tag): TagBadge[] => {
    if (!tag || typeof tag !== 'object') return [];
    const row = tag as Record<string, unknown>;
    const name = typeof row.name === 'string' ? row.name.trim() : '';
    if (!Number.isInteger(row.id) || !/^[a-z0-9][a-z0-9 _-]{0,19}$/i.test(name)) return [];
    return [{
      id: Number(row.id),
      name,
      color: typeof row.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(row.color) ? row.color : '#ffe21a',
      icon: typeof row.icon === 'string' && TAG_ICONS.includes(row.icon) ? row.icon : 'none',
    }];
  }).slice(0, 20);
}

/** Conversa com o servidor de contas. Só é baixado quando alguém usa conta. */
export class AccountClient {
  private readonly supabase: SupabaseClient = createClient(SUPABASE_URL, PUBLISHABLE_KEY);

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
    const response = await fetch(`${SUPABASE_URL}/functions/v1/signup`, {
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
    const { data, error } = await this.supabase.from('tags').select('id, name, protected, color, icon').order('name');
    if (error) throw new AccountError(OFFLINE);
    return (data ?? []).map((tag) => ({
      id: Number(tag.id),
      name: String(tag.name),
      protected: tag.protected === true,
      color: typeof tag.color === 'string' ? tag.color : '#ffe21a',
      icon: typeof tag.icon === 'string' ? tag.icon : 'none',
    }));
  }

  async myTagIds(): Promise<number[]> {
    const { data, error } = await this.supabase.from('profile_tags').select('tag_id');
    if (error) throw new AccountError(OFFLINE);
    return data.map(({ tag_id }) => Number(tag_id));
  }

  setMyTags = (ids: number[]) => this.call<void>('set_my_tags', { tag_ids: ids });
  createTag = (name: string, color: string, icon: string) => this.call<void>('create_tag', { tag_name: name, tag_color: color, tag_icon: icon });
  updateTag = (id: number, name: string, color: string, icon: string) => this.call<void>('update_tag', { tag_id: id, tag_name: name, tag_color: color, tag_icon: icon });
  deleteTag = (id: number) => this.call<void>('delete_tag', { tag_id: id });
  isTagAdmin = () => this.call<boolean>('is_tag_admin');
  profileTagIds = async (name: string): Promise<number[]> => (await this.call<(number | string)[]>('profile_tag_ids', { profile_name: name })).map(Number);
  assignProfileTags = (name: string, ids: number[]) => this.call<void>('assign_profile_tags', { profile_name: name, tag_ids: ids });

  async myRoomBadge(): Promise<RoomBadge> {
    const row = (await this.call<RoomBadge[]>('my_room_badge'))[0];
    return {
      tags: cleanTagBadges(row?.tags),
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
    const row = (await this.call<VerifiedAccount[]>('redeem_ticket_profile', { ticket }))[0];
    return row ? {
      name: row.name,
      tags: cleanTagBadges(row.tags),
      photo: isPhoto(row.photo) ? row.photo : null,
    } : null;
  }

  async claimSession(onConflict: () => void): Promise<(() => Promise<void>) | null> {
    const key = 'goat-account-session';
    const token = localStorage.getItem(key) ?? sessionStorage.getItem(key) ?? crypto.randomUUID();
    localStorage.setItem(key, token);
    if (!(await this.call<boolean>('claim_account_session', { session_token: token }))) return null;
    let released = false;
    let checking = false;
    let failures = 0;
    const pulse = async () => {
      if (released || checking) return;
      checking = true;
      try {
        if (await this.call<boolean>('heartbeat_account_session', { session_token: token })) {
          failures = 0;
          return;
        }
      } catch {
        // Duas falhas seguidas liberam o bloqueio em vez de manter uma sessão fantasma.
      } finally {
        checking = false;
      }
      if (++failures >= 2) {
        onConflict();
        await release();
      }
    };
    const heartbeat = setInterval(() => void pulse(), 15000);
    const onVisibility = () => void pulse();
    const release = async () => {
      if (released) return;
      released = true;
      clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', onVisibility);
      await this.call<void>('release_account_session', { session_token: token }).catch(() => undefined);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return release;
  }

  private async call<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
    const { data, error } = await this.supabase.rpc(name, args);
    if (error) throw new AccountError(error.code === 'P0001' ? error.message : error.code === '23505' ? 'essa tag já existe.' : OFFLINE);
    return data as T;
  }
}
