create or replace function public.count_signup(ip_hash text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.limit_rate('signup:' || ip_hash, 20, interval '1 hour');
  perform private.limit_rate('signup:todos', 200, interval '1 day');
end;
$$;

create function public.count_turn_credentials(ip_hash text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.limit_rate('turn:' || ip_hash, 60, interval '1 hour');
  perform private.limit_rate('turn:todos', 10000, interval '1 day');
end;
$$;

revoke all on function public.count_turn_credentials(text) from public, anon, authenticated;
grant execute on function public.count_turn_credentials(text) to service_role;

notify pgrst, 'reload schema';
