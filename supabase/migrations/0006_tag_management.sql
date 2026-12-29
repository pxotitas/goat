-- Administração de tags com estilo e atribuição de cargos a outras contas.

alter table public.tags
  add column color text not null default '#ffe21a' check (color ~ '^#[0-9a-fA-F]{6}$'),
  add column icon text not null default 'none' check (icon in ('none', 'star', 'crown', 'shield', 'bolt', 'heart', 'diamond'));

create function private.is_tag_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and lower(name::text) in ('pxotitas', 'boruto')
  );
$$;

create function private.create_tag(tag_name text, tag_color text, tag_icon text) returns void
language plpgsql security definer set search_path = '' as $$
declare clean text := lower(btrim(tag_name));
begin
  if not private.is_tag_admin() then
    raise exception 'só owner e sub-owner podem administrar tags.' using errcode = 'P0001';
  end if;
  if clean is null or clean !~ '^[a-z0-9][a-z0-9 _-]{0,19}$' then
    raise exception 'use de 1 a 20 caracteres: letras, números, espaço, hífen ou _.' using errcode = 'P0001';
  end if;
  if coalesce(tag_color, '') !~ '^#[0-9a-fA-F]{6}$' then
    raise exception 'escolha uma cor válida.' using errcode = 'P0001';
  end if;
  if tag_icon not in ('none', 'star', 'crown', 'shield', 'bolt', 'heart', 'diamond') then
    raise exception 'ícone inválido.' using errcode = 'P0001';
  end if;
  insert into public.tags (name, color, icon) values (clean, tag_color, tag_icon);
end;
$$;

create or replace function private.create_tag(tag_name text) returns void
language sql security definer set search_path = '' as $$
  select private.create_tag(tag_name, '#ffe21a', 'none');
$$;

create function private.update_tag(tag_id bigint, tag_name text, tag_color text, tag_icon text) returns void
language plpgsql security definer set search_path = '' as $$
declare clean text := lower(btrim(tag_name));
begin
  if not private.is_tag_admin() then
    raise exception 'só owner e sub-owner podem administrar tags.' using errcode = 'P0001';
  end if;
  if clean is null or clean !~ '^[a-z0-9][a-z0-9 _-]{0,19}$' then
    raise exception 'use de 1 a 20 caracteres: letras, números, espaço, hífen ou _.' using errcode = 'P0001';
  end if;
  if coalesce(tag_color, '') !~ '^#[0-9a-fA-F]{6}$' then
    raise exception 'escolha uma cor válida.' using errcode = 'P0001';
  end if;
  if tag_icon not in ('none', 'star', 'crown', 'shield', 'bolt', 'heart', 'diamond') then
    raise exception 'ícone inválido.' using errcode = 'P0001';
  end if;
  update public.tags set name = clean, color = tag_color, icon = tag_icon where id = tag_id;
  if not found then raise exception 'tag não encontrada.' using errcode = 'P0001'; end if;
end;
$$;

create function private.delete_tag(tag_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_tag_admin() then
    raise exception 'só owner e sub-owner podem administrar tags.' using errcode = 'P0001';
  end if;
  delete from public.tags where id = tag_id and not protected;
  if not found then raise exception 'tag protegida ou não encontrada.' using errcode = 'P0001'; end if;
end;
$$;

create function private.profile_tag_ids(profile_name text) returns bigint[]
language plpgsql stable security definer set search_path = '' as $$
declare target uuid;
begin
  if not private.is_tag_admin() then
    raise exception 'só owner e sub-owner podem atribuir cargos.' using errcode = 'P0001';
  end if;
  select id into target from public.profiles where lower(name::text) = lower(btrim(profile_name));
  if target is null then raise exception 'conta não encontrada.' using errcode = 'P0001'; end if;
  return coalesce((select array_agg(tag_id order by tag_id) from public.profile_tags where user_id = target), array[]::bigint[]);
end;
$$;

create function private.assign_profile_tags(profile_name text, tag_ids bigint[]) returns void
language plpgsql security definer set search_path = '' as $$
declare target uuid;
begin
  if not private.is_tag_admin() then
    raise exception 'só owner e sub-owner podem atribuir cargos.' using errcode = 'P0001';
  end if;
  if coalesce(cardinality(tag_ids), 0) > 20 then
    raise exception 'escolha no máximo 20 tags.' using errcode = 'P0001';
  end if;
  select id into target from public.profiles where lower(name::text) = lower(btrim(profile_name));
  if target is null then raise exception 'conta não encontrada.' using errcode = 'P0001'; end if;
  delete from public.profile_tags where user_id = target;
  insert into public.profile_tags (user_id, tag_id)
  select target, t.id from public.tags t
  where t.id = any(coalesce(tag_ids, array[]::bigint[]))
  on conflict do nothing;
end;
$$;

drop function public.my_room_badge();
drop function private.my_room_badge();
create function private.my_room_badge()
returns table (tags jsonb, photo text)
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := private.require_user();
begin
  return query
  select
    coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name::text, 'color', t.color, 'icon', t.icon) order by t.name::text) filter (where t.id is not null), '[]'::jsonb),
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
create function public.my_room_badge()
returns table (tags jsonb, photo text)
language sql stable security invoker set search_path = '' as $$
  select * from private.my_room_badge();
$$;

drop function public.redeem_ticket_profile(text);
drop function private.redeem_ticket_profile(text);
create function private.redeem_ticket_profile(ticket text)
returns table (id uuid, name text, tags jsonb, photo text)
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
      select jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name::text, 'color', t.color, 'icon', t.icon) order by t.name::text)
      from public.profile_tags pt join public.tags t on t.id = pt.tag_id
      where pt.user_id = p.id
    ), '[]'::jsonb),
    case when s.data->>'tab-portrait' = 'photo' then v.photo else null end
  from public.profiles p
  left join public.settings s on s.user_id = p.id
  left join public.showcases v on v.user_id = p.id
  where p.id = visitor;
end;
$$;
create function public.redeem_ticket_profile(ticket text)
returns table (id uuid, name text, tags jsonb, photo text)
language sql security invoker set search_path = '' as $$
  select * from private.redeem_ticket_profile(ticket);
$$;

create function public.is_tag_admin() returns boolean
language sql stable security invoker set search_path = '' as $$
  select private.is_tag_admin();
$$;
create function public.create_tag(tag_name text, tag_color text, tag_icon text) returns void
language sql security invoker set search_path = '' as $$
  select private.create_tag(tag_name, tag_color, tag_icon);
$$;
create function public.update_tag(tag_id bigint, tag_name text, tag_color text, tag_icon text) returns void
language sql security invoker set search_path = '' as $$
  select private.update_tag(tag_id, tag_name, tag_color, tag_icon);
$$;
create function public.delete_tag(tag_id bigint) returns void
language sql security invoker set search_path = '' as $$
  select private.delete_tag(tag_id);
$$;
create function public.profile_tag_ids(profile_name text) returns bigint[]
language sql stable security invoker set search_path = '' as $$
  select private.profile_tag_ids(profile_name);
$$;
create function public.assign_profile_tags(profile_name text, tag_ids bigint[]) returns void
language sql security invoker set search_path = '' as $$
  select private.assign_profile_tags(profile_name, tag_ids);
$$;

revoke all on function private.is_tag_admin(), private.create_tag(text), private.create_tag(text, text, text), private.update_tag(bigint, text, text, text), private.delete_tag(bigint), private.profile_tag_ids(text), private.assign_profile_tags(text, bigint[]), private.my_room_badge(), private.redeem_ticket_profile(text) from public, anon, authenticated;
grant execute on function private.is_tag_admin(), private.create_tag(text), private.create_tag(text, text, text), private.update_tag(bigint, text, text, text), private.delete_tag(bigint), private.profile_tag_ids(text), private.assign_profile_tags(text, bigint[]), private.my_room_badge(), private.redeem_ticket_profile(text) to authenticated;

revoke all on function public.is_tag_admin(), public.create_tag(text, text, text), public.update_tag(bigint, text, text, text), public.delete_tag(bigint), public.profile_tag_ids(text), public.assign_profile_tags(text, bigint[]), public.my_room_badge(), public.redeem_ticket_profile(text) from public, anon, authenticated;
grant execute on function public.is_tag_admin(), public.create_tag(text, text, text), public.update_tag(bigint, text, text, text), public.delete_tag(bigint), public.profile_tag_ids(text), public.assign_profile_tags(text, bigint[]), public.my_room_badge(), public.redeem_ticket_profile(text) to authenticated;

notify pgrst, 'reload schema';
