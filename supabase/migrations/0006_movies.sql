-- Movie nights: one session per world. The server keeps the place in the film and its own clock,
-- so every device works out the same second. The list of films watched is only kept when two people agree.
create table game.movies (world bytea primary key references game.worlds on delete cascade, s jsonb, rev bigint not null default 0, at timestamptz not null default now(), history jsonb not null default '[]');
alter table game.movies enable row level security;
revoke all on game.movies from public, anon, authenticated;

create function public.aurelia_movie(p_world text, p_player text, p_do text, p_data jsonb default '{}') returns jsonb language plpgsql security definer set search_path = '' as $$
declare w bytea := game.key(p_world); p bytea := game.key(p_player); me text := left(encode(game.key(p_player), 'hex'), 16); m game.movies; t timestamptz := clock_timestamp(); v double precision; src jsonb; changed boolean := false;
begin
  if exists (select 1 from game.blocked where player = p) then raise exception 'removed' using errcode = '42501'; end if;
  if not exists (select 1 from game.members where world = w and player = p) then return jsonb_build_object('out', true); end if;
  if p_do is null or p_do not in ('get', 'open', 'play', 'pause', 'seek', 'control', 'close', 'agree', 'forget') or p_data is null or jsonb_typeof(p_data) <> 'object' or pg_column_size(p_data) > 3000 then raise exception 'bad request' using errcode = '22023'; end if;
  if p_do = 'get' then select * into m from game.movies where world = w;
  else
    insert into game.movies (world) values (w) on conflict do nothing; select * into m from game.movies where world = w for update;
    if p_do = 'open' then
      src := p_data -> 'src'; if jsonb_typeof(src) is distinct from 'object' or coalesce(src ->> 't', '') not in ('video', 'hls', 'youtube', 'vimeo', 'file', 'link') or length(coalesce(src ->> 'u', '')) not between 1 and 1500 or length(coalesce(src ->> 'n', '')) > 120 then raise exception 'bad source' using errcode = '22023'; end if;
      m.s := jsonb_build_object('src', src, 'playing', false, 'pos', 0, 'host', me, 'control', 'both', 'sid', m.rev + 1, 'agreed', '[]'::jsonb); m.at := t; changed := true;
    elsif p_do = 'forget' then
      if jsonb_typeof(p_data -> 'i') = 'number' then m.history := m.history - (p_data ->> 'i')::int; changed := true; end if;
    elsif m.s is not null then
      if p_do in ('play', 'pause', 'seek') and (m.s ->> 'control' = 'both' or m.s ->> 'host' = me) then
        if jsonb_typeof(p_data -> 'pos') is distinct from 'number' then raise exception 'bad place' using errcode = '22023'; end if;
        v := (p_data ->> 'pos')::double precision; if v < 0 or v > 86400 then raise exception 'bad place' using errcode = '22023'; end if;
        m.s := m.s || jsonb_build_object('pos', v, 'playing', case p_do when 'play' then true when 'pause' then false else (m.s ->> 'playing')::boolean end); m.at := t; changed := true;
      elsif p_do = 'control' and m.s ->> 'host' = me and p_data ->> 'v' in ('both', 'host') then m.s := m.s || jsonb_build_object('control', p_data ->> 'v'); changed := true;
      elsif p_do = 'close' and (m.s ->> 'control' = 'both' or m.s ->> 'host' = me) then m.s := null; changed := true;
      elsif p_do = 'agree' and not (m.s -> 'agreed') ? me then
        m.s := m.s || jsonb_build_object('agreed', (m.s -> 'agreed') || to_jsonb(me)); changed := true;
        if jsonb_array_length(m.s -> 'agreed') = 2 then
          m.history := jsonb_build_array(jsonb_build_object('n', coalesce(m.s #>> '{src,n}', ''), 'd', floor(extract(epoch from t) * 1000))) || m.history;
          if jsonb_array_length(m.history) > 200 then m.history := m.history - 200; end if;
        end if;
      end if;
    end if;
    if changed then m.rev := m.rev + 1; update game.movies set s = m.s, rev = m.rev, at = m.at, history = m.history where world = w; end if;
  end if;
  return jsonb_build_object('rev', coalesce(m.rev, 0), 's', m.s, 'at', floor(extract(epoch from coalesce(m.at, t)) * 1000), 'now', floor(extract(epoch from clock_timestamp()) * 1000), 'me', me, 'history', coalesce(m.history, '[]'::jsonb), 'done', changed);
end $$;
revoke all on function public.aurelia_movie(text, text, text, jsonb) from public;
grant execute on function public.aurelia_movie(text, text, text, jsonb) to anon, authenticated;
