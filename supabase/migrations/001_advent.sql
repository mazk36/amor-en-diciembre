-- Run once in a new Supabase project, using the SQL editor.
create table public.members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin','partner'))
);
-- This is one shared calendar: exactly one owner and one recipient.
create unique index one_member_per_role on public.members(role);
create table public.surprises (
  day integer primary key check (day between 1 and 25),
  draft jsonb not null default '{"title":"Una sorpresa para ti","color":"#c7a66b","blocks":[]}',
  published jsonb,
  updated_at timestamptz not null default now()
);
insert into public.surprises(day) select generate_series(1,25);
create table public.openings (
  user_id uuid not null references public.members(user_id) on delete cascade,
  day integer not null references public.surprises(day),
  opened_at timestamptz not null default clock_timestamp(),
  primary key(user_id,day)
);
alter table public.members enable row level security;
alter table public.surprises enable row level security;
alter table public.openings enable row level security;
create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.members where user_id = auth.uid() and role = 'admin');
$$;
create policy own_membership on public.members for select to authenticated using (user_id = auth.uid());
create policy admin_surprises on public.surprises for select to authenticated using (public.is_admin());
create policy admin_update on public.surprises for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy own_or_admin_openings on public.openings for select to authenticated using (user_id=auth.uid() or public.is_admin());
-- No client can insert/delete openings or grant roles, including the admin.
revoke all on public.members, public.surprises, public.openings from anon, authenticated;
grant select on public.members, public.openings to authenticated;
grant select, update(draft,published,updated_at) on public.surprises to authenticated;

create function public.calendar_status() returns jsonb language plpgsql security definer set search_path = '' as $$
declare t timestamptz := clock_timestamp(); d date := (t at time zone 'America/Lima')::date; result jsonb;
begin
  if not exists(select 1 from public.members where user_id=auth.uid()) then raise exception 'unauthorized'; end if;
  select jsonb_build_object('serverNow',t,'localDate',d,'days',jsonb_agg(jsonb_build_object(
    'day',s.day,'state',case
      when o.day is not null then 'opened'
      when d = make_date(2026,12,s.day) then 'today'
      when d > make_date(2026,12,s.day) then 'missed'
      else 'locked' end
  ) order by s.day)) into result from public.surprises s
    left join public.openings o on o.day=s.day and o.user_id=auth.uid();
  return result;
end $$;

create function public.open_gift(gift_day integer) returns jsonb language plpgsql security definer set search_path = '' as $$
declare t timestamptz; d date; gift jsonb;
begin
  -- Serialize all openings for this recipient; date is read AFTER the lock.
  perform 1 from public.members where user_id=auth.uid() and role='partner' for update;
  if not found then raise exception 'unauthorized'; end if;
  t := clock_timestamp(); d := (t at time zone 'America/Lima')::date;
  if gift_day is null or gift_day not between 1 and 25 then raise exception 'invalid day'; end if;
  if not exists(select 1 from public.openings where user_id=auth.uid() and day=gift_day)
    and d <> make_date(2026,12,gift_day) then
    return jsonb_build_object('error',case when d < make_date(2026,12,gift_day) then 'future' else 'missed' end);
  end if;
  select published into gift from public.surprises where day=gift_day for share;
  if gift is null then return jsonb_build_object('error','preparing'); end if;
  insert into public.openings(user_id,day,opened_at) values(auth.uid(),gift_day,t) on conflict do nothing;
  return jsonb_build_object('day',gift_day,'gift',gift);
end $$;

create function public.read_gift(gift_day integer) returns jsonb language plpgsql security definer set search_path = '' as $$
declare gift jsonb;
begin
  if not exists(select 1 from public.members where user_id=auth.uid() and role='partner') then raise exception 'unauthorized'; end if;
  if not exists(select 1 from public.openings where user_id=auth.uid() and day=gift_day) then
    return jsonb_build_object('error','locked');
  end if;
  select published into gift from public.surprises where day=gift_day;
  return jsonb_build_object('day',gift_day,'gift',gift);
end $$;

revoke all on function public.is_admin(), public.calendar_status(), public.open_gift(integer), public.read_gift(integer) from public, anon;
grant execute on function public.is_admin(), public.calendar_status(), public.open_gift(integer), public.read_gift(integer) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('surprises','surprises',false,52428800,array['image/jpeg','image/png','image/webp','video/mp4','video/webm','audio/mpeg','audio/mp4','audio/ogg','audio/wav','audio/webm']);
-- Only the owner can upload. Assets are immutable; use a new random path per upload.
create policy owner_upload on storage.objects for insert to authenticated with check (bucket_id='surprises' and public.is_admin());
create policy owner_read on storage.objects for select to authenticated using (bucket_id='surprises' and public.is_admin());
create function public.can_read_asset(asset_path text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists(
    select 1 from public.openings o join public.surprises s on s.day=o.day
    join public.members m on m.user_id=o.user_id
    where o.user_id=auth.uid() and m.role='partner'
    and exists(select 1 from jsonb_array_elements(s.published->'blocks') b where b->>'path'=asset_path)
  );
$$;
revoke all on function public.can_read_asset(text) from public, anon;
grant execute on function public.can_read_asset(text) to authenticated;
create policy opened_assets on storage.objects for select to authenticated using (bucket_id='surprises' and public.can_read_asset(name));
