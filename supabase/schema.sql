-- ShrinkYourBills database setup.
-- Run once in Supabase: SQL Editor > New query > paste this file > Run.
-- Safe to run again: everything uses "if not exists" / "or replace".
--
-- Row Level Security is ON for every table with NO policies, so the public
-- (anon / publishable) key can read or write nothing. Only the server, using
-- the secret key (service_role), can touch these tables.

create extension if not exists pgcrypto;

-- Shared reports: the workload only, no email, no IP, no free text from the AI box.
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  workload jsonb not null,
  monthly_current numeric(14, 2) not null,
  monthly_savings numeric(14, 2) not null
);

-- Email signups. ip_hash is a salted SHA-256, never the raw IP.
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  email text not null check (char_length(email) <= 254),
  kind text not null check (kind in ('report', 'price_alert')),
  report_id uuid references public.reports(id) on delete set null,
  monthly_current numeric(14, 2),
  monthly_savings numeric(14, 2),
  ip_hash text,
  email_sent boolean not null default false
);
create index if not exists leads_created_at_idx on public.leads (created_at desc);

-- Fixed-window rate limit counters, shared by every server instance.
create table if not exists public.rate_counters (
  key text primary key,
  window_start timestamptz not null,
  count integer not null
);

-- Daily AI spend, used for the hard spend cap.
create table if not exists public.ai_spend (
  day date primary key,
  calls integer not null default 0,
  cost_usd numeric(12, 6) not null default 0
);

alter table public.reports enable row level security;
alter table public.leads enable row level security;
alter table public.rate_counters enable row level security;
alter table public.ai_spend enable row level security;

-- Counts one hit for p_key. Returns true if the caller is still within
-- p_limit hits per p_window_seconds. Atomic, so parallel requests can't slip through.
create or replace function public.hit_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  insert into rate_counters as rc (key, window_start, count)
  values (p_key, now(), 1)
  on conflict (key) do update
    set count = case when rc.window_start < now() - make_interval(secs => p_window_seconds) then 1 else rc.count + 1 end,
        window_start = case when rc.window_start < now() - make_interval(secs => p_window_seconds) then now() else rc.window_start end
  returning count into v_count;
  return v_count <= p_limit;
end;
$$;

-- True if today's AI spend (UTC) is still under p_cap_usd.
create or replace function public.ai_budget_ok(p_cap_usd numeric)
returns boolean
language sql
security definer
set search_path = public
as $$
  select coalesce((select cost_usd from ai_spend where day = (now() at time zone 'utc')::date), 0) < p_cap_usd;
$$;

-- Adds one AI call and its cost to today's total.
create or replace function public.record_ai_spend(p_cost_usd numeric)
returns void
language sql
security definer
set search_path = public
as $$
  insert into ai_spend (day, calls, cost_usd)
  values ((now() at time zone 'utc')::date, 1, p_cost_usd)
  on conflict (day) do update
    set calls = ai_spend.calls + 1, cost_usd = ai_spend.cost_usd + excluded.cost_usd;
$$;

-- Table access for the server only. Newer Supabase projects don't grant new
-- tables to the API roles automatically, so grant exactly what the app needs.
grant usage on schema public to service_role;
grant select, insert on table public.reports to service_role;
grant select, insert on table public.leads to service_role;
revoke all on table public.reports, public.leads, public.rate_counters, public.ai_spend from anon, authenticated;

-- Only the server (service_role) may call these.
revoke all on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.ai_budget_ok(numeric) from public, anon, authenticated;
revoke all on function public.record_ai_spend(numeric) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;
grant execute on function public.ai_budget_ok(numeric) to service_role;
grant execute on function public.record_ai_spend(numeric) to service_role;
