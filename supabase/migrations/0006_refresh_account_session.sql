create or replace function private.claim_account_session(session_token uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_user();
  claimed boolean;
begin
  insert into private.account_sessions as lease (user_id, token, expires_at)
  values (me, session_token, now() + interval '90 seconds')
  on conflict (user_id) do update
    set token = excluded.token, expires_at = excluded.expires_at
    where lease.token = excluded.token or lease.expires_at <= now()
  returning true into claimed;
  return coalesce(claimed, false);
end;
$$;
