-- Execute only in a NEW/dedicated MG VARIEDADES project. No browser receives database credentials.
begin;
create table if not exists public.mg_limits (
  key text primary key, hits integer not null check(hits>=0), expires_at timestamptz not null
);
create index if not exists mg_limits_exp_idx on public.mg_limits(expires_at);
create table if not exists public.mg_cache (
  key text primary key, payload jsonb not null, expires_at timestamptz not null
);
create index if not exists mg_cache_exp_idx on public.mg_cache(expires_at);
create table if not exists public.mg_stats (
  day date not null, event text not null, shop text not null, total bigint not null default 1,
  primary key(day,event,shop)
);
create table if not exists public.mg_history (
  offer_key text not null, product_key text not null, shop text not null,
  price numeric(14,2) not null check(price>0), checked_at timestamptz not null,
  primary key(offer_key,checked_at)
);
create index if not exists mg_history_date_idx on public.mg_history(checked_at);
create table if not exists public.mg_alerts (
  device text not null, id text not null, offer_key text not null, query text not null,
  title text not null, model text not null, shop text not null,
  target numeric(14,2) not null check(target>0), subscription jsonb not null,
  notified boolean not null default false, last_checked timestamptz,
  primary key(device,id)
);
create index if not exists mg_alerts_due_idx on public.mg_alerts(last_checked asc nulls first);
alter table public.mg_limits enable row level security;
alter table public.mg_cache enable row level security;
alter table public.mg_stats enable row level security;
alter table public.mg_history enable row level security;
alter table public.mg_alerts enable row level security;
revoke all on public.mg_limits,public.mg_cache,public.mg_stats,public.mg_history,public.mg_alerts from anon,authenticated,public;
grant select,insert,update,delete on public.mg_limits,public.mg_cache,public.mg_stats,public.mg_history,public.mg_alerts to service_role;
create or replace function public.mg_take_limit(p_key text,p_max integer,p_seconds integer)
returns boolean language plpgsql security invoker set search_path='' as $$
declare n integer; bucket text; expires timestamptz;
begin
  if p_max<1 or p_seconds<60 or p_seconds>86400 or length(p_key)>128 then return false; end if;
  expires := to_timestamp((floor(extract(epoch from clock_timestamp())/p_seconds)+1)*p_seconds);
  bucket := p_key||':'||extract(epoch from expires)::text;
  insert into public.mg_limits(key,hits,expires_at) values(bucket,1,expires)
    on conflict(key) do update set hits=public.mg_limits.hits+1
    where public.mg_limits.hits<p_max returning hits into n;
  return n is not null and n<=p_max;
end $$;
create or replace function public.mg_count_event(p_event text,p_shop text)
returns void language sql security invoker set search_path='' as $$
  insert into public.mg_stats(day,event,shop,total) values((now() at time zone 'UTC')::date,p_event,p_shop,1)
  on conflict(day,event,shop) do update set total=public.mg_stats.total+1;
$$;
revoke all on function public.mg_take_limit(text,integer,integer),public.mg_count_event(text,text) from public,anon,authenticated;
grant execute on function public.mg_take_limit(text,integer,integer),public.mg_count_event(text,text) to service_role;
commit;
