-- Six-character town codes, good for 7 days, so a friend can join without a link.
create table game.codes (code text primary key, world_code text not null, expires_at timestamptz not null);
create index codes_world on game.codes (world_code);
create table game.tries (hour timestamptz primary key, n integer not null default 0);
alter table game.codes enable row level security; alter table game.tries enable row level security;

create function public.aurelia_code(p_world text, p_player text) returns text language plpgsql security definer set search_path = '' as $$
declare w bytea := game.key(p_world); p bytea := game.key(p_player); c text; abc text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea;
begin
  if not exists (select 1 from game.members where world = w and player = p) then return null; end if;
  select code into c from game.codes where world_code = p_world and expires_at > now() + interval '1 day' limit 1; if c is not null then return c; end if;
  b := extensions.gen_random_bytes(12); select string_agg(substr(abc, 1 + (get_byte(b, i * 2) * 256 + get_byte(b, i * 2 + 1)) % 31, 1), '') into c from generate_series(0, 5) i;
  insert into game.codes values (c, p_world, now() + interval '7 days'); return c;
end $$;

create function public.aurelia_join(p_code text) returns text language plpgsql security definer set search_path = '' as $$
declare t integer; r text;
begin
  insert into game.tries values (date_trunc('hour', now()), 1) on conflict (hour) do update set n = game.tries.n + 1 returning n into t;
  if t > 600 then raise exception 'busy' using errcode = '53400'; end if;
  select world_code into r from game.codes where code = upper(p_code) and expires_at > now(); return r;
end $$;
revoke all on function public.aurelia_code(text, text), public.aurelia_join(text) from public;
grant execute on function public.aurelia_code(text, text), public.aurelia_join(text) to anon, authenticated;
