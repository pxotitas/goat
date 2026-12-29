-- Tags de conta, retrato opcional no TAB e um bloqueio temporário de sessão por conta.

create table public.tags (
  id bigint generated always as identity primary key,
  name extensions.citext not null unique,
  protected boolean not null default false,
  created_at timestamptz not null default now(),
  check (name::text ~ '^[a-z0-9][a-z0-9 _-]{0,19}$')
);

create table public.profile_tags (
  user_id uuid not null references public.profiles on delete cascade,
  tag_id bigint not null references public.tags on delete cascade,
  primary key (user_id, tag_id)
);

alter table public.tags enable row level security;
alter table public.profile_tags enable row level security;
revoke all on public.tags, public.profile_tags from anon, authenticated;
grant select on public.tags, public.profile_tags to authenticated;

create policy "jogadores veem as tags disponiveis" on public.tags for select to authenticated
  using (true);
create policy "cada pessoa ve as proprias tags" on public.profile_tags for select to authenticated
  using (user_id = (select auth.uid()));

insert into public.tags (name, protected) values ('owner', true), ('sub-owner', true);

insert into public.profile_tags (user_id, tag_id)
select 'd66a3a3e-4081-4330-8830-837c7403d49c'::uuid, id
from public.tags where name = 'owner';

insert into public.profile_tags (user_id, tag_id)
select 'c8aed883-1923-4d31-8461-72da4f4cb6b3'::uuid, id
from public.tags where name = 'sub-owner';

create table private.account_sessions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  token uuid not null,
  expires_at timestamptz not null
);
alter table private.account_sessions enable row level security;
revoke all on private.account_sessions from public, anon, authenticated;
grant usage on schema private to authenticated;

create function private.create_tag(tag_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_user();
  clean text := lower(btrim(tag_name));
begin
  if me <> 'd66a3a3e-4081-4330-8830-837c7403d49c'::uuid then
    raise exception 'só a conta owner pode criar tags.' using errcode = 'P0001';
  end if;
  if clean is null or clean !~ '^[a-z0-9][a-z0-9 _-]{0,19}$' then
    raise exception 'use de 1 a 20 caracteres: letras, números, espaço, hífen ou _.'
      using errcode = 'P0001';
  end if;
  insert into public.tags (name) values (clean);
end;
$$;

create function private.set_my_tags(tag_ids bigint[]) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_user();
begin
  if coalesce(cardinality(tag_ids), 0) > 20 then
    raise exception 'escolha no máximo 20 tags.' using errcode = 'P0001';
  end if;
  delete from public.profile_tags pt
  using public.tags t
  where pt.user_id = me and t.id = pt.tag_id and not t.protected;
  insert into public.profile_tags (user_id, tag_id)
  select me, t.id
  from public.tags t
  where t.id = any(coalesce(tag_ids, array[]::bigint[])) and not t.protected
  on conflict do nothing;
end;
$$;

create function private.my_room_badge()
returns table (tags text[], photo text)
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := private.require_user();
begin
  return query
  select
    coalesce(array_agg(t.name::text order by t.name::text) filter (where t.id is not null), array[]::text[]),
    case when s.data->>'tab-portrait' = 'photo' then v.photo else null end
  from public.profiles p
  left join public.profile_tags pt on pt.user_id = p.id
  left join public.tags t on t.id = pt.tag_id
  left join public.settings s on s.user_id = p.id
  left join public.showcases v on v.user_id = p.id
  where p.id = me
  group by s.data, v.photo;
end;
$$;

create function private.redeem_ticket_profile(ticket text)
returns table (id uuid, name text, tags text[], photo text)
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_user();
  visitor uuid;
begin
  delete from private.tickets t
    where t.hash = extensions.digest(ticket, 'sha256') and t.host = me and t.expires_at > now()
    returning t.guest into visitor;
  return query
  select
    p.id,
    p.name::text,
    coalesce((
      select array_agg(t.name::text order by t.name::text)
      from public.profile_tags pt join public.tags t on t.id = pt.tag_id
      where pt.user_id = p.id
    ), array[]::text[]),
    case when s.data->>'tab-portrait' = 'photo' then v.photo else null end
  from public.profiles p
  left join public.settings s on s.user_id = p.id
  left join public.showcases v on v.user_id = p.id
  where p.id = visitor;
end;
$$;

create function private.claim_account_session(session_token uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_user();
  claimed boolean;
begin
  insert into private.account_sessions as lease (user_id, token, expires_at)
  values (me, session_token, now() + interval '90 seconds')
  on conflict (user_id) do update
    set token = excluded.token, expires_at = excluded.expires_at
    where lease.expires_at <= now()
  returning true into claimed;
  return coalesce(claimed, false);
end;
$$;

create function private.heartbeat_account_session(session_token uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_user();
begin
  update private.account_sessions
  set expires_at = now() + interval '90 seconds'
  where user_id = me and token = session_token and expires_at > now();
  return found;
end;
$$;

create function private.release_account_session(session_token uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_user();
begin
  delete from private.account_sessions where user_id = me and token = session_token;
end;
$$;

create function public.create_tag(tag_name text) returns void
language sql security invoker set search_path = '' as $$
  select private.create_tag(tag_name);
$$;

create function public.set_my_tags(tag_ids bigint[]) returns void
language sql security invoker set search_path = '' as $$
  select private.set_my_tags(tag_ids);
$$;

create function public.my_room_badge()
returns table (tags text[], photo text)
language sql stable security invoker set search_path = '' as $$
  select * from private.my_room_badge();
$$;

create function public.redeem_ticket_profile(ticket text)
returns table (id uuid, name text, tags text[], photo text)
language sql security invoker set search_path = '' as $$
  select * from private.redeem_ticket_profile(ticket);
$$;

create function public.claim_account_session(session_token uuid) returns boolean
language sql security invoker set search_path = '' as $$
  select private.claim_account_session(session_token);
$$;

create function public.heartbeat_account_session(session_token uuid) returns boolean
language sql security invoker set search_path = '' as $$
  select private.heartbeat_account_session(session_token);
$$;

create function public.release_account_session(session_token uuid) returns void
language sql security invoker set search_path = '' as $$
  select private.release_account_session(session_token);
$$;

revoke all on function private.create_tag(text), private.set_my_tags(bigint[]), private.my_room_badge(), private.redeem_ticket_profile(text), private.claim_account_session(uuid), private.heartbeat_account_session(uuid), private.release_account_session(uuid) from public, anon, authenticated;
grant execute on function private.create_tag(text), private.set_my_tags(bigint[]), private.my_room_badge(), private.redeem_ticket_profile(text), private.claim_account_session(uuid), private.heartbeat_account_session(uuid), private.release_account_session(uuid) to authenticated;

revoke all on function public.create_tag(text), public.set_my_tags(bigint[]), public.my_room_badge(), public.redeem_ticket_profile(text), public.claim_account_session(uuid), public.heartbeat_account_session(uuid), public.release_account_session(uuid) from public, anon, authenticated;
grant execute on function public.create_tag(text), public.set_my_tags(bigint[]), public.my_room_badge(), public.redeem_ticket_profile(text), public.claim_account_session(uuid), public.heartbeat_account_session(uuid), public.release_account_session(uuid) to authenticated;

notify pgrst, 'reload schema';
