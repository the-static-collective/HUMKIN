
create schema humkin_room_private;
revoke all on schema humkin_room_private from public, anon, authenticated;
create table public.humkin_listening_rooms (
 station text primary key check (station in ('station-one','lo-fi','mutant')),
 is_open boolean not null default true
);
insert into public.humkin_listening_rooms(station) values ('station-one'),('lo-fi'),('mutant');
create table public.humkin_listening_room_messages (
 id bigint generated always as identity primary key,
 station text not null references public.humkin_listening_rooms(station),
 display_name text not null check (char_length(display_name) between 1 and 40),
 body text not null check (char_length(body)<=400),
 kind text not null check (kind in ('presence','comment','request')),
 is_host boolean not null default false,
 hidden boolean not null default false,
 created_at timestamptz not null default clock_timestamp()
);
create index humkin_room_station_time on public.humkin_listening_room_messages(station,created_at desc);
create index humkin_room_message_time on public.humkin_listening_room_messages(created_at);
create table humkin_room_private.rate_events (
 actor_hash text not null, created_at timestamptz not null default clock_timestamp()
);
create index humkin_room_rate_time on humkin_room_private.rate_events(created_at);
create index humkin_room_rate_actor on humkin_room_private.rate_events(actor_hash,created_at);
alter table public.humkin_listening_rooms enable row level security;
alter table public.humkin_listening_room_messages enable row level security;
alter table humkin_room_private.rate_events enable row level security;
revoke all on public.humkin_listening_rooms,public.humkin_listening_room_messages from public,anon,authenticated;
grant select on public.humkin_listening_rooms,public.humkin_listening_room_messages to anon,authenticated;
create policy humkin_room_read on public.humkin_listening_rooms for select to anon,authenticated using (true);
create policy humkin_room_recent on public.humkin_listening_room_messages for select to anon,authenticated using (created_at > now() - interval '24 hours');
create function humkin_room_private.is_host() returns boolean
 language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.users u where u.id=auth.uid() and lower(u.email)='us@abundent.org' and u.email_confirmed_at is not null)
 $$;
revoke all on function humkin_room_private.is_host() from public,anon,authenticated;
create function public.humkin_room_host_status() returns boolean
 language sql stable security definer set search_path='' as $$select humkin_room_private.is_host()$$;
revoke all on function public.humkin_room_host_status() from public,anon,authenticated;
grant execute on function public.humkin_room_host_status() to authenticated;
create function public.humkin_room_post(p_station text,p_guest_key text,p_name text,p_kind text,p_body text)
 returns bigint language plpgsql security definer set search_path='' as $$
 declare host boolean; actor text; n text; b text; new_id bigint;
 begin
  if p_station is null or p_station not in ('station-one','lo-fi','mutant') or p_kind is null or p_kind not in ('presence','comment','request') then raise exception 'Invalid room or message.'; end if;
  host:=humkin_room_private.is_host();
  if host then actor:='host:'||auth.uid()::text; n:='HUMKIN';
  else
   if p_guest_key is null or p_guest_key !~ '^[0-9a-f]{32}$' then raise exception 'Invalid guest session.'; end if;
   actor:='guest:'||md5(p_guest_key);
   n:=btrim(coalesce(p_name,''));
   if char_length(n) not between 1 and 40 or n ~ '[[:cntrl:]]' or lower(n) in ('humkin','host','admin','moderator','humkin host') then raise exception 'Choose a guest nickname.'; end if;
  end if;
  b:=case when p_kind='presence' then 'I am here.' else btrim(coalesce(p_body,'')) end;
  if char_length(b) not between 1 and 400 or b ~ '[[:cntrl:]]' then raise exception 'Enter a message of 1–400 characters on one line.'; end if;
  if not pg_try_advisory_xact_lock(207112018,1) then raise exception 'Room busy; try again shortly.'; end if;
  if not host and not exists(select 1 from public.humkin_listening_rooms where station=p_station and is_open) then raise exception 'The host has paused guest posting.'; end if;
  delete from humkin_room_private.rate_events where created_at < now()-interval '1 minute';
  if not host and (select count(*) from humkin_room_private.rate_events)>=20 then raise exception 'Room rate limit; try again in a minute.'; end if;
  if exists(select 1 from humkin_room_private.rate_events where actor_hash=actor and created_at>now()-interval '8 seconds') then raise exception 'Wait a few seconds before posting again.'; end if;
  if p_kind='presence' and not host and exists(select 1 from humkin_room_private.rate_events where actor_hash=actor) then raise exception 'Wait a minute before ringing the doorbell.'; end if;
  insert into humkin_room_private.rate_events(actor_hash) values(actor);
  delete from public.humkin_listening_room_messages where created_at < now()-interval '24 hours';
  insert into public.humkin_listening_room_messages(station,display_name,body,kind,is_host) values(p_station,n,b,p_kind,host) returning id into new_id;
  return new_id;
 end $$;
revoke all on function public.humkin_room_post(text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.humkin_room_post(text,text,text,text,text) to anon,authenticated;
create function public.humkin_room_moderate(p_station text,p_message_id bigint,p_open boolean)
 returns void language plpgsql security definer set search_path='' as $$
 begin
  if auth.uid() is null or not humkin_room_private.is_host() then raise exception 'Host only.'; end if;
  if p_station is null or p_station not in ('station-one','lo-fi','mutant') then raise exception 'Invalid room.'; end if;
  if p_message_id is not null then update public.humkin_listening_room_messages set hidden=true,body='',display_name='Removed' where station=p_station and id=p_message_id;
  elsif p_open is not null then update public.humkin_listening_rooms set is_open=p_open where station=p_station;
  else raise exception 'No moderation action.'; end if;
 end $$;
revoke all on function public.humkin_room_moderate(text,bigint,boolean) from public,anon,authenticated;
grant execute on function public.humkin_room_moderate(text,bigint,boolean) to authenticated;
alter publication supabase_realtime add table public.humkin_listening_room_messages, public.humkin_listening_rooms;
