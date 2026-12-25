-- Limits, memory and daily plans for the AI townspeople. Only the edge function (service role) may call these.
alter table game.worlds add column town_day integer, add column town_at timestamptz;
create table game.ai_use (day date not null default current_date, who bytea not null, kind text not null, n integer not null default 0, primary key (day, who, kind));
create table game.memories (player bytea not null, npc text not null, note text not null, updated_at timestamptz not null default now(), primary key (player, npc));
alter table game.ai_use enable row level security; alter table game.memories enable row level security;

create function game.spend(p_who bytea, p_kind text, p_max integer) returns boolean language plpgsql security definer set search_path = '' as $$
declare c integer;
begin
  insert into game.ai_use (who, kind, n) values (p_who, p_kind, 1) on conflict (day, who, kind) do update set n = game.ai_use.n + 1 where game.ai_use.n < p_max returning n into c;
  return c is not null;
end $$;

create function public.aurelia_ai_gate(p_world text, p_player text, p_kind text, p_npc text, p_day integer) returns jsonb language plpgsql security definer set search_path = '' as $$
declare w bytea := game.key(p_world); p bytea := game.key(p_player); town jsonb;
begin
  if not exists (select 1 from game.members where world = w and player = p) then return jsonb_build_object('ok', false, 'why', 'member'); end if;
  select data -> 'town' into town from game.worlds where id = w;
  if p_kind = 'talk' then
    if not game.spend(p, 'talk', 80) or not game.spend('\x00'::bytea, 'talk', 380) then return jsonb_build_object('ok', false, 'why', 'limit'); end if;
    return jsonb_build_object('ok', true, 'town', town, 'note', (select note from game.memories where player = p and npc = p_npc));
  elsif p_kind = 'plan' then
    update game.worlds set town_day = p_day, town_at = now() where id = w and town_day is distinct from p_day and (town_at is null or town_at < now() - interval '30 minutes');
    if not found then return jsonb_build_object('ok', false, 'why', 'recent'); end if;
    if not game.spend(w, 'plan', 14) or not game.spend('\x00'::bytea, 'plan', 100) then return jsonb_build_object('ok', false, 'why', 'limit'); end if;
    return jsonb_build_object('ok', true, 'town', town);
  end if;
  return jsonb_build_object('ok', false, 'why', 'kind');
end $$;

create function public.aurelia_ai_put(p_world text, p_player text, p_npc text, p_note text, p_town jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare w bytea := game.key(p_world); p bytea := game.key(p_player);
begin
  if p_note is not null then insert into game.memories (player, npc, note) values (p, left(p_npc, 20), left(p_note, 400)) on conflict (player, npc) do update set note = excluded.note, updated_at = now(); end if;
  if p_town is not null and pg_column_size(p_town) < 16384 then update game.worlds set data = data || jsonb_build_object('town', p_town), updated_at = now() where id = w; end if;
end $$;

revoke all on function game.spend(bytea, text, integer) from public, anon, authenticated;
revoke all on function public.aurelia_ai_gate(text, text, text, text, integer), public.aurelia_ai_put(text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.aurelia_ai_gate(text, text, text, text, integer), public.aurelia_ai_put(text, text, text, text, jsonb) to service_role;
