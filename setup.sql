-- รันใน Supabase SQL Editor หนึ่งครั้ง คัดลอกค่าจากแถวสุดท้ายไปเก็บเป็น Secret ใน Worker เท่านั้น
-- ไม่แตะตาราง works หรือฟังก์ชันหัวใจเดิม
begin;
create schema if not exists waifu_private;
revoke all on schema waifu_private from public, anon, authenticated;

create table if not exists waifu_private.read_key (
  singleton boolean primary key default true check (singleton),
  secret text not null
);
insert into waifu_private.read_key (secret)
values (replace(gen_random_uuid()::text || gen_random_uuid()::text,'-',''))
on conflict (singleton) do nothing;

create table if not exists waifu_private.read_days (
  slug text not null,
  day_th date not null,
  clicks bigint not null default 0 check(clicks >= 0),
  primary key (slug,day_th)
);
create table if not exists waifu_private.recent_reads (
  slug text not null,
  bucket text not null,
  last_at timestamptz not null,
  primary key (slug,bucket)
);
create index if not exists recent_reads_time_idx on waifu_private.recent_reads (last_at);
alter table waifu_private.read_key enable row level security;
alter table waifu_private.read_days enable row level security;
alter table waifu_private.recent_reads enable row level security;
revoke all on waifu_private.read_key, waifu_private.read_days, waifu_private.recent_reads
from public, anon, authenticated;

create or replace function public.waifu_record_read(p_slug text, p_bucket text, p_token text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare
  stamp timestamptz := statement_timestamp();
begin
  if not exists (select 1 from waifu_private.read_key k where k.secret = p_token) then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  if p_slug is null or length(p_slug) > 200 or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
     or p_bucket is null or p_bucket !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid read' using errcode = '22023';
  end if;

  -- กันกดซ้ำในช่วง 30 วินาที แม้มีหลายคำขอเข้าพร้อมกัน
  insert into waifu_private.recent_reads as r (slug,bucket,last_at)
    values (p_slug,p_bucket,stamp)
    on conflict (slug,bucket) do update set last_at = excluded.last_at
    where r.last_at <= excluded.last_at - interval '30 seconds';
  if not found then return false; end if;

  insert into waifu_private.read_days as d (slug,day_th,clicks)
    values (p_slug, (stamp at time zone 'Asia/Bangkok')::date, 1)
    on conflict (slug,day_th) do update set clicks = d.clicks + 1;
  delete from waifu_private.recent_reads where last_at < stamp - interval '5 minutes';
  return true;
end;
$$;

create or replace function public.waifu_read_totals()
returns table(slug text, week_clicks bigint, all_clicks bigint)
language sql stable security definer set search_path = ''
as $$
  select d.slug,
    coalesce(sum(d.clicks) filter (where d.day_th >= date_trunc('week',now() at time zone 'Asia/Bangkok')::date),0)::bigint,
    sum(d.clicks)::bigint
  from waifu_private.read_days d
  group by d.slug;
$$;
revoke all on function public.waifu_record_read(text,text,text) from public, anon, authenticated;
revoke all on function public.waifu_read_totals() from public, anon, authenticated;
grant execute on function public.waifu_record_read(text,text,text) to anon, authenticated;
grant execute on function public.waifu_read_totals() to anon, authenticated;
notify pgrst, 'reload schema';
commit;
select secret as "WAIFU_CLICK_TOKEN" from waifu_private.read_key;
