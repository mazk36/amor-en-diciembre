-- Configure the hash separately in the Supabase SQL editor; never store the admin link in git.
create schema if not exists advent_private;
revoke all on schema advent_private from public, anon, authenticated;
create table advent_private.admin_secret (hash text not null);
create table advent_private.opened (day integer primary key references public.surprises(day), opened_at timestamptz not null default clock_timestamp());
create or replace function public.is_link_admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from advent_private.admin_secret where hash = encode(extensions.digest(coalesce(nullif(current_setting('request.headers',true),'')::jsonb->>'x-advent-admin',''),'sha256'),'hex'));
$$;
revoke all on function public.is_link_admin() from public;
grant execute on function public.is_link_admin() to anon,authenticated;
grant select,update(draft,published,updated_at) on public.surprises to anon;
create policy link_admin_read on public.surprises for select to anon using(public.is_link_admin());
create policy link_admin_update on public.surprises for update to anon using(public.is_link_admin()) with check(public.is_link_admin());
create policy link_admin_upload on storage.objects for insert to anon with check(bucket_id='surprises' and public.is_link_admin());
create policy link_admin_asset on storage.objects for select to anon using(bucket_id='surprises' and public.is_link_admin());
create function public.public_can_read_asset(asset_path text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from advent_private.opened o join public.surprises s on s.day=o.day where exists(select 1 from jsonb_array_elements(s.published->'blocks') b where b->>'path'=asset_path));
$$;
revoke all on function public.public_can_read_asset(text) from public;
grant execute on function public.public_can_read_asset(text) to anon,authenticated;
create policy public_opened_assets on storage.objects for select to anon using(bucket_id='surprises' and public.public_can_read_asset(name));
create function public.public_calendar() returns jsonb language plpgsql security definer set search_path='' as $$
declare t timestamptz:=clock_timestamp(); d date:=(t at time zone 'America/Lima')::date; result jsonb;
begin
 select jsonb_build_object('serverNow',t,'localDate',d,'days',jsonb_agg(jsonb_build_object('day',s.day,'state',case when o.day is not null then 'opened' when d=make_date(2026,12,s.day) then 'today' when d>make_date(2026,12,s.day) then 'missed' else 'locked' end) order by s.day)) into result from public.surprises s left join advent_private.opened o on o.day=s.day;
 return result;
end $$;
create function public.public_gift(gift_day integer, do_open boolean) returns jsonb language plpgsql security definer set search_path='' as $$
declare t timestamptz; d date; gift jsonb;
begin
 if gift_day is null or gift_day not between 1 and 25 then return jsonb_build_object('error','locked'); end if;
 perform pg_advisory_xact_lock(6712534); t:=clock_timestamp(); d:=(t at time zone 'America/Lima')::date;
 if not exists(select 1 from advent_private.opened where day=gift_day) then
   if not do_open then return jsonb_build_object('error','locked'); end if;
   if d<>make_date(2026,12,gift_day) then return jsonb_build_object('error',case when d<make_date(2026,12,gift_day) then 'future' else 'missed' end); end if;
 end if;
 select published into gift from public.surprises where day=gift_day for share;
 if gift is null then return jsonb_build_object('error','preparing'); end if;
 insert into advent_private.opened(day,opened_at) values(gift_day,t) on conflict do nothing;
 return jsonb_build_object('day',gift_day,'gift',gift);
end $$;
create function public.public_openings_admin(gift_day integer) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not public.is_link_admin() then raise exception 'unauthorized'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('opened_at',opened_at)) from advent_private.opened where day=gift_day),'[]'::jsonb);
end $$;
revoke all on function public.public_calendar(),public.public_gift(integer,boolean),public.public_openings_admin(integer) from public;
grant execute on function public.public_calendar(),public.public_gift(integer,boolean),public.public_openings_admin(integer) to anon,authenticated;
