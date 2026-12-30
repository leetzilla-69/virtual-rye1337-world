-- Two-step sign-in. Whoever has added a phone code must have entered it: a password alone opens neither the account nor the admin page.
create function game.strong() returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2' or not exists (select 1 from auth.mfa_factors where user_id = auth.uid() and status = 'verified') $$;
revoke all on function game.strong() from public, anon, authenticated;

create or replace function game.is_admin() returns boolean language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); e text;
begin
  if u is null or not game.strong() then return false; end if;
  select lower(email) into e from auth.users where id = u and email_confirmed_at is not null; if e is null then return false; end if;
  update game.admins set user_id = u where email = e and user_id is null;
  return exists (select 1 from game.admins where user_id = u and email = e);
end $$;

create or replace function public.aurelia_account(p_world text, p_player text, p_join boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); a game.accounts; m jsonb; e text;
begin
  if u is null then raise exception 'sign in first' using errcode = '42501'; end if; if not game.strong() then raise exception 'code needed' using errcode = '42501'; end if;
  perform game.key(p_world); perform game.key(p_player);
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
