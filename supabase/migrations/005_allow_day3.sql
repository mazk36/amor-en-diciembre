-- Excepción solicitada: días 2 y 3 abiertos tarde, sin cambiar las reglas de los demás días.
create or replace function public.public_calendar() returns jsonb language plpgsql security definer set search_path='' as $$
declare t timestamptz:=clock_timestamp(); local_time timestamp:=t at time zone 'America/Lima'; d date:=local_time::date; result jsonb;
begin
 select jsonb_build_object('serverNow',t,'localDate',d,'days',jsonb_agg(jsonb_build_object('day',s.day,'state',case when o.day is not null then 'opened' when s.day in (2,3) and d>make_date(2026,12,s.day) then 'today' when d=make_date(2026,12,s.day) and local_time::time>=time '22:00' then 'today' when d>make_date(2026,12,s.day) then 'missed' else 'locked' end) order by s.day)) into result from public.surprises s left join advent_private.opened o on o.day=s.day;
 return result;
end $$;
create or replace function public.public_gift(gift_day integer, do_open boolean) returns jsonb language plpgsql security definer set search_path='' as $$
declare t timestamptz; d date; local_time timestamp; gift jsonb;
begin
 if gift_day is null or gift_day not between 1 and 25 then return jsonb_build_object('error','locked'); end if;
 perform pg_advisory_xact_lock(6712534); t:=clock_timestamp(); local_time:=t at time zone 'America/Lima'; d:=local_time::date;
 if not exists(select 1 from advent_private.opened where day=gift_day) then
   if not do_open then return jsonb_build_object('error','locked'); end if;
   if d < make_date(2026,12,gift_day) or (d=make_date(2026,12,gift_day) and local_time::time < time '22:00') then return jsonb_build_object('error','future'); end if;
   if d > make_date(2026,12,gift_day) and gift_day not in (2,3) then return jsonb_build_object('error','missed'); end if;
 end if;
 select published into gift from public.surprises where day=gift_day for share;
 if gift is null then return jsonb_build_object('error','preparing'); end if;
 insert into advent_private.opened(day,opened_at) values(gift_day,t) on conflict do nothing;
 return jsonb_build_object('day',gift_day,'gift',gift);
end $$;
