-- Optional email accounts. An account remembers one player key and one world code, so signing in restores both.
create table game.accounts (user_id uuid primary key references auth.users on delete cascade, player_key text not null unique, world_code text not null, created_at timestamptz not null default now());
-- An admin is named by email, then tied for good to the first confirmed account that signs in with it.
create table game.admins (email text primary key, user_id uuid unique references auth.users on delete set null);
create table game.settings (one boolean primary key default true check (one), notice text not null default '', ai_on boolean not null default true);
insert into game.settings default values; insert into game.admins (email) values ('admin@example.com'); -- use the admin's own address when setting up; it is not kept in this public repository
alter table game.accounts enable row level security; alter table game.admins enable row level security; alter table game.settings enable row level security;

create function game.is_admin() returns boolean language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); e text;
begin
  if u is null then return false; end if;
  select lower(email) into e from auth.users where id = u and email_confirmed_at is not null; if e is null then return false; end if;
  update game.admins set user_id = u where email = e and user_id is null;
  return exists (select 1 from game.admins where user_id = u and email = e);
end $$;

create function public.aurelia_account(p_world text, p_player text, p_join boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); a game.accounts; m jsonb; e text;
begin
  if u is null then raise exception 'sign in first' using errcode = '42501'; end if; perform game.key(p_world); perform game.key(p_player);
  select * into a from game.accounts where user_id = u; select raw_user_meta_data, email into m, e from auth.users where id = u;
  if not found or e is null then raise exception 'no user' using errcode = '42501'; end if;
  if a.user_id is null then
    if m ->> 'player' ~ '^[a-z0-9]{20,40}$' and m ->> 'world' ~ '^[a-z0-9]{20,40}$' then p_player := m ->> 'player'; if not p_join then p_world := m ->> 'world'; end if; end if;
    insert into game.accounts (user_id, player_key, world_code) values (u, p_player, p_world) on conflict do nothing returning * into a;
    if a.user_id is null then select * into a from game.accounts where user_id = u; end if;
    if a.user_id is null then return jsonb_build_object('taken', true); end if;
  elsif p_join then update game.accounts set world_code = p_world where user_id = u returning * into a; end if;
  return jsonb_build_object('player', a.player_key, 'world', a.world_code, 'email', e, 'admin', game.is_admin());
end $$;

create function public.aurelia_admin(p_do text, p_text text, p_on boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not game.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  if p_do = 'notice' then update game.settings set notice = left(coalesce(p_text, ''), 160) where one; elsif p_do = 'ai' then update game.settings set ai_on = coalesce(p_on, true) where one; end if;
  return (select jsonb_build_object('notice', s.notice, 'ai', s.ai_on,
    'players', (select count(*) from game.players), 'today', (select count(*) from game.players where updated_at > now() - interval '24 hours'), 'worlds', (select count(*) from game.worlds), 'accounts', (select count(*) from game.accounts),
    'talks', coalesce((select n from game.ai_use where day = current_date and who = '\x00' and kind = 'talk'), 0), 'plans', coalesce((select n from game.ai_use where day = current_date and who = '\x00' and kind = 'plan'), 0)) from game.settings s);
end $$;

create or replace function public.aurelia_load(p_world text, p_player text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare w bytea := game.key(p_world); p bytea := game.key(p_player); r jsonb;
begin
  if exists (select 1 from game.worlds where id = w) and not game.admit(w, p) then return jsonb_build_object('full', true); end if;
  r := coalesce((select data from game.worlds where id = w), '{}'::jsonb);
  return r || jsonb_build_object('me', (select data from game.players where id = p), 'notice', (select notice from game.settings));
end $$;

create or replace function game.spend(p_who bytea, p_kind text, p_max integer) returns boolean language plpgsql security definer set search_path = '' as $$
declare c integer;
begin
  if not (select ai_on from game.settings) then return false; end if;
  insert into game.ai_use (who, kind, n) values (p_who, p_kind, 1) on conflict (day, who, kind) do update set n = game.ai_use.n + 1 where game.ai_use.n < p_max returning n into c;
  return c is not null;
end $$;

revoke all on function game.is_admin(), game.spend(bytea, text, integer) from public, anon, authenticated;
revoke all on function public.aurelia_account(text, text, boolean), public.aurelia_admin(text, text, boolean) from public, anon;
grant execute on function public.aurelia_account(text, text, boolean), public.aurelia_admin(text, text, boolean) to authenticated;
