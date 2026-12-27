-- The admin gives money to a player. It waits here until that player's game picks it up, and each gift is paid once.
create table game.gifts (id bigint generated always as identity primary key, player bytea not null references game.players on delete cascade, amount integer not null check (amount between 1 and 1000000), at timestamptz not null default now(), taken_at timestamptz);
create index gifts_waiting on game.gifts (player) where taken_at is null;
alter table game.gifts enable row level security;

create function public.aurelia_gift(p_id text, p_amount integer) returns boolean language plpgsql security definer set search_path = '' as $$
declare i bytea;
begin
  if not game.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  if p_id is null or p_id !~ '^[0-9a-f]{64}$' then raise exception 'bad id' using errcode = '22023'; end if; i := decode(p_id, 'hex');
  if p_amount is null or p_amount < 1 or p_amount > 1000000 then raise exception 'bad amount' using errcode = '22023'; end if;
  if not exists (select 1 from game.players where id = i) or exists (select 1 from game.blocked where player = i) then return false; end if;
  insert into game.gifts (player, amount) values (i, p_amount); return true;
end $$;

-- Only the owner of the secret player key can take the gifts of that player.
create function public.aurelia_claim(p_player text) returns bigint language plpgsql security definer set search_path = '' as $$
declare p bytea := game.key(p_player); n bigint;
begin
  if exists (select 1 from game.blocked where player = p) then return 0; end if;
  with t as (update game.gifts set taken_at = now() where player = p and taken_at is null returning amount) select coalesce(sum(amount), 0) into n from t;
  return n;
end $$;

revoke all on function public.aurelia_gift(text, integer), public.aurelia_claim(text) from public, anon, authenticated;
grant execute on function public.aurelia_gift(text, integer) to authenticated;
grant execute on function public.aurelia_claim(text) to anon, authenticated;
