-- 10K or pay database. Paste ALL of this into Supabase > SQL Editor and click Run.
-- It is safe to run again: it never deletes anything and keeps everyone's codes.
-- The result table at the bottom shows each person's private code.

create schema if not exists strut;   -- not exposed to the web; only the functions below are
revoke all on schema strut from public;

create table if not exists strut.members (
  id text primary key, name text not null, sort int not null,
  code text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 10)),
  synced_at timestamptz
);
create table if not exists strut.days (
  member_id text not null references strut.members(id),
  day date not null,
  steps int check (steps between 0 and 200000),
  source text not null default 'hand' check (source in ('hand','health')),
  ticked boolean not null default false,
  settle text check (settle in ('paid','pass')),
  updated_at timestamptz not null default now(),
  primary key (member_id, day)
);
create table if not exists strut.settings (id int primary key default 1 check (id = 1), pot_link text);
create table if not exists strut.classes (   -- yoga, run, spin...: one a week is the goal
  member_id text not null references strut.members(id),
  day date not null,
  kind text not null check (length(kind) between 1 and 24),
  primary key (member_id, day, kind)
);
alter table strut.classes enable row level security;
alter table strut.members enable row level security;
alter table strut.days enable row level security;
alter table strut.settings enable row level security;

insert into strut.members (id, name, sort) values
  ('eryn','Eryn',1), ('jasmine','Jasmine',2), ('claire','Claire',3), ('becks','Becks',4)
on conflict (id) do nothing;
insert into strut.settings (id) values (1) on conflict do nothing;

-- Who does this code belong to? Locks the row so double taps can't spend a fourth note.
create or replace function strut.who(p_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare v text;
begin
  select id into v from strut.members
   where code = upper(regexp_replace(coalesce(p_code,''), '[^A-Za-z0-9]', '', 'g')) for update;
  if v is null then raise exception 'That code isn''t right. Check it and try again.'; end if;
  return v;
end $$;

-- Dates run from the practice days to 31 Dec 2027; "tomorrow" is allowed for trips abroad.
create or replace function strut.check_day(p_day date) returns void
language plpgsql set search_path = '' as $$
begin
  if p_day is null or p_day < date '2026-12-27' or p_day > date '2027-12-31'
     or p_day > (now() at time zone 'Europe/London')::date + 1 then
    raise exception 'That day can''t be logged.';
  end if;
end $$;

create or replace function public.strut_state(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me text := strut.who(p_code);
begin
  return jsonb_build_object(
    'me', v_me,
    'potLink', (select pot_link from strut.settings where id = 1),
    'members', (select jsonb_agg(jsonb_build_object('id',id,'name',name,'synced',synced_at) order by sort) from strut.members),
    'classes', coalesce((select jsonb_agg(jsonb_build_object('m',member_id,'d',day,'kind',kind) order by day, kind) from strut.classes), '[]'::jsonb),
    'days', coalesce((select jsonb_agg(jsonb_build_object('m',member_id,'d',day,'steps',steps,'source',source,'ticked',ticked,'settle',settle)) from strut.days), '[]'::jsonb));
end $$;

-- By hand: tick the day off and/or type a step count. Clears any forfeit on a ticked day.
create or replace function public.strut_log(p_code text, p_day date, p_steps int, p_ticked boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me text := strut.who(p_code);
begin
  perform strut.check_day(p_day);
  if p_steps < 0 or p_steps > 200000 then raise exception 'That step count doesn''t look right.'; end if;
  insert into strut.days as d (member_id, day, steps, source, ticked)
  values (v_me, p_day, p_steps, 'hand', coalesce(p_ticked,false))
  on conflict (member_id, day) do update set
    source = case when excluded.steps is distinct from d.steps then 'hand' else d.source end,
    steps = excluded.steps, ticked = excluded.ticked,
    settle = case when excluded.ticked or excluded.steps >= 10000 then null else d.settle end,
    updated_at = now();
  return public.strut_state(p_code);
end $$;

-- Missed it: 'paid' (£5 added to the pot), 'pass' (a "My mum wrote me a note for today" card) or null to undo.
create or replace function public.strut_settle(p_code text, p_day date, p_how text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me text := strut.who(p_code);
begin
  perform strut.check_day(p_day);
  if p_day < date '2027-01-01' then raise exception 'Practice days are free. It starts on 1 January.'; end if;
  if p_how is not null and p_how not in ('paid','pass') then raise exception 'Unknown choice.'; end if;
  if p_how = 'pass' and (select count(*) from strut.days where member_id = v_me and settle = 'pass' and day <> p_day) >= 3 then
    raise exception 'You''ve used all three of mum''s notes. It''s £5 in the pot.';
  end if;
  insert into strut.days as d (member_id, day, settle) values (v_me, p_day, p_how)
  on conflict (member_id, day) do update set settle = excluded.settle,
    ticked = case when excluded.settle is null then d.ticked else false end, updated_at = now();
  return public.strut_state(p_code);
end $$;

-- Add (p_on true) or remove an exercise class.
create or replace function public.strut_class(p_code text, p_day date, p_kind text, p_on boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me text := strut.who(p_code); v_kind text := trim(coalesce(p_kind,''));
begin
  perform strut.check_day(p_day);
  if length(v_kind) not between 1 and 24 then raise exception 'Give the class a short name.'; end if;
  if p_on then insert into strut.classes values (v_me, p_day, v_kind) on conflict do nothing;
  else delete from strut.classes where member_id = v_me and day = p_day and kind = v_kind; end if;
  return public.strut_state(p_code);
end $$;

create or replace function public.strut_pot_link(p_code text, p_link text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform strut.who(p_code);
  p_link := nullif(trim(p_link), '');
  if p_link is not null and p_link !~* '^https://([a-z0-9-]+\.)*revolut\.(com|me)(/[^\s"<>]*)?$' then
    raise exception 'Use a link that starts https://revolut.me or https://revolut.com';
  end if;
  update strut.settings set pot_link = p_link where id = 1;
  return public.strut_state(p_code);
end $$;

-- Called by the iPhone Shortcut. Never lowers a total, so a half-finished sync can't undo a day.
create or replace function public.strut_sync(p_code text, p_steps text, p_date text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare v_me text := strut.who(p_code); v_day date; v_n numeric; v_total int;
begin
  v_n := substring(replace(coalesce(p_steps,''), ',', '') from '^\s*(\d+)')::numeric;
  if v_n is null then raise exception 'No steps arrived. Unlock the phone, allow Health access and run it again.'; end if;
  if v_n > 200000 then raise exception 'That step count doesn''t look right.'; end if;
  v_day := coalesce(substring(p_date from '^\s*(\d{4}-\d{2}-\d{2})')::date, (now() at time zone 'Europe/London')::date);
  perform strut.check_day(v_day);
  insert into strut.days as d (member_id, day, steps, source) values (v_me, v_day, v_n::int, 'health')
  on conflict (member_id, day) do update set
    source = case when excluded.steps >= coalesce(d.steps,0) then 'health' else d.source end,
    steps = greatest(coalesce(d.steps,0), excluded.steps),
    settle = case when d.settle = 'pass' and excluded.steps >= 10000 then null else d.settle end,
    updated_at = now()
  returning steps into v_total;
  update strut.members set synced_at = now() where id = v_me;
  return to_char(v_total, 'FM999,999') || case when v_total >= 10000 then ' steps. Done for today!'
    else ' steps. ' || to_char(10000 - v_total, 'FM999,999') || ' to go.' end;
end $$;

revoke execute on all functions in schema strut from public;
revoke execute on function public.strut_state(text), public.strut_log(text,date,int,boolean),
  public.strut_settle(text,date,text), public.strut_class(text,date,text,boolean), public.strut_pot_link(text,text), public.strut_sync(text,text,text) from public;
grant execute on function public.strut_state(text), public.strut_log(text,date,int,boolean),
  public.strut_settle(text,date,text), public.strut_class(text,date,text,boolean), public.strut_pot_link(text,text), public.strut_sync(text,text,text) to anon, authenticated;
notify pgrst, 'reload schema';

select name, substr(code,1,5) || '-' || substr(code,6) as private_code from strut.members order by sort;
