-- The admin can see who plays, and block somebody. Blocking keeps the character, so it can be undone.
create table game.blocked (player bytea primary key, name text not null default '', at timestamptz not null default now());
alter table game.blocked enable row level security;

create function public.aurelia_players() returns jsonb language plpgsql security definer set search_path = '' as $$
declare mine bytea;
begin
  if not game.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  select game.key(world_code) into mine from game.accounts where user_id = auth.uid();
  return coalesce((select jsonb_agg(to_jsonb(q) order by q.blocked, q.ago) from (
    select encode(p.id, 'hex') as id, left(coalesce(p.data ->> 'name', ''), 18) as name, floor(extract(epoch from now() - p.updated_at))::bigint as ago, u.email as email, coalesce(u.id = auth.uid(), false) as me,
      exists (select 1 from game.members m where m.player = p.id and m.world = mine) as home, (select count(*) from game.members m where m.world in (select world from game.members where player = p.id)) as housemates, b.player is not null as blocked
    from game.players p left join game.accounts a on game.key(a.player_key) = p.id left join auth.users u on u.id = a.user_id left join game.blocked b on b.player = p.id order by p.updated_at desc limit 200) q), '[]'::jsonb);
end $$;

create function public.aurelia_block(p_id text, p_on boolean) returns boolean language plpgsql security definer set search_path = '' as $$
declare i bytea;
begin
  if not game.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  if p_id !~ '^[0-9a-f]{64}$' then raise exception 'bad id' using errcode = '22023'; end if; i := decode(p_id, 'hex');
  if exists (select 1 from game.accounts a join game.admins d on d.user_id = a.user_id where game.key(a.player_key) = i) then return false; end if;
  if p_on then insert into game.blocked (player, name) select id, left(coalesce(data ->> 'name', ''), 18) from game.players where id = i on conflict do nothing; delete from game.members where player = i;
  else delete from game.blocked where player = i; end if;
  return true;
end $$;

create or replace function public.aurelia_load(p_world text, p_player text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare w bytea := game.key(p_world); p bytea := game.key(p_player); r jsonb;
begin
  if exists (select 1 from game.blocked where player = p) then return jsonb_build_object('removed', true); end if;
  if exists (select 1 from game.worlds where id = w) and not game.admit(w, p) then return jsonb_build_object('full', true); end if;
  r := coalesce((select data from game.worlds where id = w), '{}'::jsonb);
  return r || jsonb_build_object('me', (select data from game.players where id = p), 'notice', (select notice from game.settings));
end $$;

create or replace function public.aurelia_save(p_world text, p_player text, p_kind text, p_data jsonb) returns boolean language plpgsql security definer set search_path = '' as $$
declare w bytea := game.key(p_world); p bytea := game.key(p_player);
begin
  if exists (select 1 from game.blocked where player = p) then raise exception 'removed' using errcode = '42501'; end if;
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

revoke all on function public.aurelia_players(), public.aurelia_block(text, boolean) from public, anon;
grant execute on function public.aurelia_players(), public.aurelia_block(text, boolean) to authenticated;
