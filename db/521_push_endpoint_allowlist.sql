-- Browser push addresses must be on a browser vendor's push service (security audit, Dec 2026).
-- A saved subscription is an address the server later POSTs to, so it must never be an internal host or an arbitrary site.
-- Rows already saved are left alone (the sender refuses unsafe ones anyway); only new or changed rows are checked.
create or replace function push_endpoint_ok() returns trigger language plpgsql as $$
begin
  if new.endpoint is null or new.endpoint !~* '^https://([a-z0-9-]+\.)*(googleapis\.com|push\.apple\.com|notify\.windows\.com|push\.services\.mozilla\.com|mozilla\.com)(/|$)' or length(new.endpoint) > 2000 then
    raise exception 'invalid push address' using errcode = '22023';
  end if;
  return new;
end $$;
drop trigger if exists push_subs_endpoint_ok on push_subs;
create trigger push_subs_endpoint_ok before insert or update of endpoint on push_subs for each row execute function push_endpoint_ok();
drop trigger if exists platform_web_push_endpoint_ok on platform_web_push;
create trigger platform_web_push_endpoint_ok before insert or update of endpoint on platform_web_push for each row execute function push_endpoint_ok();
-- rollback: drop trigger push_subs_endpoint_ok on push_subs; drop trigger platform_web_push_endpoint_ok on platform_web_push; drop function push_endpoint_ok();
