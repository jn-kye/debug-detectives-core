-- Debug Detectives 2.0 — Supabase Free-Tier Schema
-- Paste this entire file into Supabase SQL Editor and run once per tier project.

create extension if not exists pgcrypto;

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  tier_id text not null,
  title text not null,
  status text not null default 'waiting' check (status in ('waiting', 'running', 'paused', 'ended')),
  duration_seconds integer not null default 2700,
  remaining_seconds integer not null default 2700,
  timer_started_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  slot_number integer not null check (slot_number between 1 and 10),
  name text not null,
  score integer not null default 0,
  current_round integer not null default 1 check (current_round between 1 and 5),
  completed_rounds integer[] not null default '{}',
  hints_used integer not null default 0,
  finished_at timestamptz,
  unique (session_id, slot_number)
);

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  client_token text not null,
  display_name text not null,
  joined_at timestamptz not null default now(),
  unique (team_id, client_token)
);

create table if not exists public.round_events (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  round_number integer not null check (round_number between 1 and 5),
  event_key text not null,
  event_type text not null,
  actor_name text not null,
  points_delta integer not null default 0,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (team_id, round_number, event_key)
);

-- Enable Realtime broadcasts on all 4 tables
alter publication supabase_realtime add table public.sessions, public.teams, public.team_members, public.round_events;

-- Row Level Security (public read for workshop UI; writes via controlled RPCs)
alter table public.sessions enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.round_events enable row level security;

create policy "Public read sessions" on public.sessions for select using (true);
create policy "Public read teams" on public.teams for select using (true);
create policy "Public read team_members" on public.team_members for select using (true);
create policy "Public read round_events" on public.round_events for select using (true);

-- RPC: Create a new session with 10 pre-populated team slots
create or replace function public.create_session(
  p_code text,
  p_tier_id text,
  p_title text,
  p_duration_seconds integer
) returns public.sessions
language plpgsql
security definer
as $$
declare
  v_session public.sessions;
  v_slot integer;
begin
  insert into public.sessions (code, tier_id, title, duration_seconds, remaining_seconds)
  values (upper(trim(p_code)), p_tier_id, trim(p_title), p_duration_seconds, p_duration_seconds)
  returning * into v_session;

  for v_slot in 1..10 loop
    insert into public.teams (session_id, slot_number, name)
    values (v_session.id, v_slot, 'Team ' || v_slot);
  end loop;

  return v_session;
end;
$$;

-- RPC: Join one of the 10 team slots (max 5 unique members per team)
create or replace function public.join_team_slot(
  p_session_code text,
  p_slot_number integer,
  p_client_token text,
  p_display_name text,
  p_custom_team_name text default null
) returns jsonb
language plpgsql
security definer
as $$
declare
  v_session public.sessions;
  v_team public.teams;
  v_member public.team_members;
  v_count integer;
begin
  select * into v_session from public.sessions where code = upper(trim(p_session_code));
  if v_session.id is null then
    raise exception 'Session code not found';
  end if;

  select * into v_team from public.teams
  where session_id = v_session.id and slot_number = p_slot_number
  for update;

  if v_team.id is null then
    raise exception 'Team slot not found';
  end if;

  select * into v_member from public.team_members
  where team_id = v_team.id and client_token = p_client_token;

  if v_member.id is null then
    select count(*) into v_count from public.team_members where team_id = v_team.id;
    if v_count >= 5 then
      raise exception 'Team % is already full (5/5 members)', p_slot_number;
    end if;

    insert into public.team_members (team_id, client_token, display_name)
    values (v_team.id, p_client_token, trim(p_display_name))
    returning * into v_member;

    if v_count = 0 and p_custom_team_name is not null and length(trim(p_custom_team_name)) > 0 then
      update public.teams set name = left(trim(p_custom_team_name), 28)
      where id = v_team.id
      returning * into v_team;
    end if;
  else
    update public.team_members set display_name = trim(p_display_name)
    where id = v_member.id
    returning * into v_member;
  end if;

  return jsonb_build_object('session', to_jsonb(v_session), 'team', to_jsonb(v_team), 'member', to_jsonb(v_member));
end;
$$;

-- RPC: Atomic team event with first-correct-wins deduplication via UNIQUE(team_id, round_number, event_key)
create or replace function public.record_team_event(
  p_team_id uuid,
  p_round_number integer,
  p_event_key text,
  p_event_type text,
  p_actor_name text,
  p_points_delta integer,
  p_payload jsonb default '{}'::jsonb,
  p_mark_round_complete boolean default false,
  p_is_hint boolean default false,
  p_all_done boolean default false
) returns jsonb
language plpgsql
security definer
as $$
declare
  v_inserted_id uuid;
  v_team public.teams;
begin
  insert into public.round_events (team_id, round_number, event_key, event_type, actor_name, points_delta, payload)
  values (p_team_id, p_round_number, p_event_key, p_event_type, p_actor_name, p_points_delta, p_payload)
  on conflict (team_id, round_number, event_key) do nothing
  returning id into v_inserted_id;

  if v_inserted_id is null then
    select * into v_team from public.teams where id = p_team_id;
    return jsonb_build_object('applied', false, 'team', to_jsonb(v_team));
  end if;

  update public.teams
  set
    score = greatest(0, score + p_points_delta),
    hints_used = hints_used + (case when p_is_hint then 1 else 0 end),
    completed_rounds = case
      when p_mark_round_complete and not (p_round_number = any(completed_rounds))
        then array_append(completed_rounds, p_round_number)
      else completed_rounds
    end,
    current_round = case
      when p_mark_round_complete and current_round = p_round_number and p_round_number < 5
        then p_round_number + 1
      else current_round
    end,
    finished_at = case
      when p_all_done and finished_at is null then now()
      else finished_at
    end
  where id = p_team_id
  returning * into v_team;

  return jsonb_build_object('applied', true, 'team', to_jsonb(v_team));
end;
$$;

-- RPC: Host session timer control
create or replace function public.update_session_timer(
  p_session_id uuid,
  p_status text,
  p_remaining_seconds integer
) returns public.sessions
language plpgsql
security definer
as $$
declare
  v_session public.sessions;
begin
  update public.sessions
  set
    status = p_status,
    remaining_seconds = greatest(0, p_remaining_seconds),
    timer_started_at = case when p_status = 'running' then now() else null end
  where id = p_session_id
  returning * into v_session;

  return v_session;
end;
$$;
