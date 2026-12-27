-- Websites the admin does not want on the TV. Everybody may read the list, only admins change it.
alter table game.settings add column if not exists sites text[] not null default '{}';
create or replace function public.aurelia_sites(p_do text default 'get', p_site text default null) returns text[] language plpgsql security definer set search_path = '' as $$
declare s text := lower(btrim(coalesce(p_site, '')));
begin
  if p_do in ('add', 'remove') then
    if not game.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
    if s !~ '^[a-z0-9-]+(\.[a-z0-9-]+)+$' or length(s) > 100 then raise exception 'not a site' using errcode = '22023'; end if;
    if p_do = 'add' then update game.settings set sites = array_append(sites, s) where one and not s = any(sites) and cardinality(sites) < 200;
    else update game.settings set sites = array_remove(sites, s) where one; end if;
  end if;
  return (select sites from game.settings where one);
end $$;
revoke all on function public.aurelia_sites(text, text) from public;
grant execute on function public.aurelia_sites(text, text) to anon, authenticated;
