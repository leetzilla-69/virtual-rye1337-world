-- Worlds are opened with a secret code, players with a secret key. Only hashes are stored,
-- the tables are closed to clients, and every access goes through the two functions below.
create schema if not exists game;
revoke all on schema game from public, anon, authenticated;
create table game.worlds  (id bytea primary key, data jsonb not null default '{}', created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table game.players (id bytea primary key, data jsonb not null default '{}', created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table game.members (world bytea not null references game.worlds on delete cascade, player bytea not null, joined_at timestamptz not null default now(), primary key (world, player));
create index worlds_created on game.worlds (created_at);
create index players_created on game.players (created_at);
alter table game.worlds enable row level security; alter table game.players enable row level security; alter table game.members enable row level security;

create function game.key(k text) returns bytea language plpgsql immutable set search_path = '' as $$
begin
  if k is null or k !~ '^[a-z0-9]{20,40}$' then raise exception 'bad key' using errcode = '22023'; end if;
  return pg_catalog.sha256(pg_catalog.convert_to(k, 'UTF8'));
end $$;

-- Up to 4 people share a world. Returns false when it is full.
create function game.admit(w bytea, p bytea) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from game.worlds where id = w for update;
  if exists (select 1 from game.members where world = w and player = p) then return true; end if;
  if (select count(*) from game.members where world = w) >= 4 then return false; end if;
  insert into game.members (world, player) values (w, p); return true;
end $$;

create function public.aurelia_load(p_world text, p_player text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare w bytea := game.key(p_world); p bytea := game.key(p_player); r jsonb;
begin
  if exists (select 1 from game.worlds where id = w) and not game.admit(w, p) then return jsonb_build_object('full', true); end if;
  r := coalesce((select data from game.worlds where id = w), '{}'::jsonb);
  return r || jsonb_build_object('me', (select data from game.players where id = p));
end $$;

create function public.aurelia_save(p_world text, p_player text, p_kind text, p_data jsonb) returns boolean language plpgsql security definer set search_path = '' as $$
declare w bytea := game.key(p_world); p bytea := game.key(p_player);
begin
  if p_kind not in ('me', 'home', 'shop', 'clock', 'car', 'chess') or jsonb_typeof(p_data) <> 'object' or pg_column_size(p_data) > 32768 then raise exception 'bad record' using errcode = '22023'; end if;
  if p_kind = 'me' then
    if not exists (select 1 from game.players where id = p) and (select count(*) from game.players where created_at > now() - interval '1 hour') >= 300 then raise exception 'busy' using errcode = '53400'; end if;
    insert into game.players (id, data) values (p, p_data) on conflict (id) do update set data = excluded.data, updated_at = now(); return true;
  end if;
  if not exists (select 1 from game.worlds where id = w) then
    if (select count(*) from game.worlds where created_at > now() - interval '1 hour') >= 300 then raise exception 'busy' using errcode = '53400'; end if;
    insert into game.worlds (id) values (w) on conflict do nothing;
  end if;
  if not game.admit(w, p) then return false; end if;
  update game.worlds set data = data || jsonb_build_object(p_kind, p_data), updated_at = now() where id = w; return true;
end $$;

revoke all on all functions in schema game from public, anon, authenticated;
revoke all on function public.aurelia_load(text, text), public.aurelia_save(text, text, text, jsonb) from public;
grant execute on function public.aurelia_load(text, text), public.aurelia_save(text, text, text, jsonb) to anon, authenticated;
