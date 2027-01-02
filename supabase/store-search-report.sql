-- Daily totals only. No visit, customer, device or order identifiers.
begin;
create schema if not exists store_reporting;
revoke all on schema store_reporting from public,anon,authenticated;
grant usage on schema store_reporting to authenticated,service_role;
create table if not exists store_reporting.search_daily (
  day date not null,
  term text not null check (length(term) between 2 and 64),
  searches integer not null default 1,
  no_results integer not null default 0,
  similar_only integer not null default 0,
  primary key(day,term)
);
alter table store_reporting.search_daily enable row level security;
revoke all on store_reporting.search_daily from public,anon,authenticated;

create or replace function store_reporting.record_store_search(p_term text,p_outcome text)
returns void language plpgsql security definer set search_path='' as $$
declare
  today date := (now() at time zone 'Europe/Kyiv')::date;
begin
  if p_term is null or length(p_term) not between 2 and 64
    or p_term collate "C" ~ '[^a-zа-яіїєґ0-9 ./''’_-]' or regexp_replace(p_term,'[ ./_-]','','g') ~ '[0-9]{7}'
    or p_outcome is null or p_outcome not in ('match','empty','similar')
  then raise exception 'Invalid search' using errcode='22023'; end if;
  delete from store_reporting.search_daily where day < today-29;
  insert into store_reporting.search_daily as d(day,term,no_results,similar_only)
  values (today,p_term,(p_outcome='empty')::int,(p_outcome='similar')::int)
  on conflict(day,term) do update set searches=d.searches+1,
    no_results=d.no_results+excluded.no_results,similar_only=d.similar_only+excluded.similar_only;
end $$;
create or replace function public.record_store_search(p_term text,p_outcome text)
returns void language sql security invoker set search_path='' as $$
  select store_reporting.record_store_search(p_term,p_outcome)
$$;
revoke all on function public.record_store_search(text,text),store_reporting.record_store_search(text,text) from public,anon,authenticated;
grant execute on function public.record_store_search(text,text),store_reporting.record_store_search(text,text) to service_role;

create or replace function store_reporting.store_search_report(p_days integer)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  today date := (now() at time zone 'Europe/Kyiv')::date;
begin
  if not exists (select 1 from public.profiles where id=auth.uid() and role='owner')
    then raise exception 'Owner required' using errcode='42501'; end if;
  if p_days is null or p_days not in (1,7,30)
    then raise exception 'Invalid period' using errcode='22023'; end if;
  return (
    with terms as (
      select term,sum(searches) as total,sum(no_results) as empty_count,sum(similar_only) as similar_count
      from store_reporting.search_daily where day between today-(p_days-1) and today group by term
    )
    select jsonb_build_object(
      'total',coalesce(sum(total),0),'empty',coalesce(sum(empty_count),0),'similar',coalesce(sum(similar_count),0),
      'popular',array(select jsonb_build_array(term,total) from terms order by total desc,term limit 15),
      'misses',array(select jsonb_build_array(term,empty_count) from terms where empty_count>0 order by empty_count desc,term limit 15),
      'alternatives',array(select jsonb_build_array(term,similar_count) from terms where similar_count>0 order by similar_count desc,term limit 15)
    ) from terms
  );
end $$;
create or replace function public.store_search_report(p_days integer)
returns jsonb language sql stable security invoker set search_path='' as $$
  select store_reporting.store_search_report(p_days)
$$;
revoke all on function public.store_search_report(integer),store_reporting.store_search_report(integer) from public,anon,authenticated,service_role;
grant execute on function public.store_search_report(integer),store_reporting.store_search_report(integer) to authenticated;
notify pgrst,'reload schema';
commit;
