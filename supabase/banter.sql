-- 10K or pay: adds the Banter tab. Paste ALL of this into Supabase > SQL Editor and click Run.
-- Your codes, steps and classes stay exactly as they are. Safe to run again.

create table if not exists strut.posts (
  id bigint generated always as identity primary key,
  member_id text not null references strut.members(id),
  target text,   -- empty for a new message; otherwise what it replies to
  body text not null check (length(body) between 1 and 280),
  at timestamptz not null default now()
);
create table if not exists strut.reacts (
  member_id text not null references strut.members(id),
  target text not null,
  emoji text not null,
  at timestamptz not null default now(),
  primary key (member_id, target, emoji)
);
alter table strut.posts enable row level security;
alter table strut.reacts enable row level security;
alter table strut.classes add column if not exists at timestamptz not null default now();

create or replace function public.strut_state(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me text := strut.who(p_code);
begin
  return jsonb_build_object(
    'me', v_me,
    'potLink', (select pot_link from strut.settings where id = 1),
    'members', (select jsonb_agg(jsonb_build_object('id',id,'name',name,'synced',synced_at) order by sort) from strut.members),
    'classes', coalesce((select jsonb_agg(jsonb_build_object('m',member_id,'d',day,'kind',kind,'at',at) order by day, kind) from strut.classes), '[]'::jsonb),
    'posts', coalesce((select jsonb_agg(jsonb_build_object('id',id,'m',member_id,'t',target,'body',body,'at',at) order by id) from strut.posts where at > now() - interval '45 days'), '[]'::jsonb),
    'reacts', coalesce((select jsonb_agg(jsonb_build_object('m',member_id,'t',target,'e',emoji,'at',at) order by at) from strut.reacts where at > now() - interval '45 days'), '[]'::jsonb),
    'days', coalesce((select jsonb_agg(jsonb_build_object('m',member_id,'d',day,'steps',steps,'source',source,'ticked',ticked,'settle',settle,'at',updated_at)) from strut.days), '[]'::jsonb));
end $$;

create or replace function strut.check_target(p_target text) returns void
language plpgsql set search_path = '' as $$
begin
  if p_target !~ '^(post:[0-9]{1,18}|(day|streak):[a-z]{1,20}:[0-9]{4}-[0-9]{2}-[0-9]{2}|class:[a-z]{1,20}:[0-9]{4}-[0-9]{2}-[0-9]{2}:.{1,24})$' then
    raise exception 'That can''t be replied to.';
  end if;
end $$;

-- Say something, or reply when p_target is given.
create or replace function public.strut_post(p_code text, p_body text, p_target text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me text := strut.who(p_code); v_body text := trim(coalesce(p_body,''));
begin
  if length(v_body) not between 1 and 280 then raise exception 'Keep it between 1 and 280 characters.'; end if;
  perform strut.check_target(p_target);
  insert into strut.posts (member_id, target, body) values (v_me, p_target, v_body);
  return public.strut_state(p_code);
end $$;

-- Remove your own message, with its replies and reactions.
create or replace function public.strut_unpost(p_code text, p_id bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me text := strut.who(p_code);
begin
  if not exists (select 1 from strut.posts where id = p_id and member_id = v_me) then
    raise exception 'You can only delete your own messages.';
  end if;
  delete from strut.reacts where target = 'post:' || p_id;
  delete from strut.posts where id = p_id or target = 'post:' || p_id;
  return public.strut_state(p_code);
end $$;

-- Tap once to react, again to take it back.
create or replace function public.strut_react(p_code text, p_target text, p_emoji text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me text := strut.who(p_code);
begin
  perform strut.check_target(p_target);
  if p_target is null or p_emoji is null or p_emoji not in ('😂','👏','💅','🐌','🤥','🔥') then raise exception 'Unknown reaction.'; end if;
  delete from strut.reacts where member_id = v_me and target = p_target and emoji = p_emoji;
  if not found then insert into strut.reacts (member_id, target, emoji) values (v_me, p_target, p_emoji); end if;
  return public.strut_state(p_code);
end $$;

revoke execute on function strut.check_target(text), public.strut_post(text,text,text), public.strut_unpost(text,bigint), public.strut_react(text,text,text) from public;
grant execute on function public.strut_post(text,text,text), public.strut_unpost(text,bigint), public.strut_react(text,text,text) to anon, authenticated;
notify pgrst, 'reload schema';

select 'Banter is ready' as result;
