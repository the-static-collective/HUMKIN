create table public.humkin_public_releases (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid(),
 title text not null check(char_length(btrim(title)) between 1 and 160),
 track_ids uuid[] not null check(cardinality(track_ids) between 1 and 200 and array_position(track_ids,null) is null),
 published_at timestamptz not null default now()
);
alter table public.humkin_public_releases enable row level security;
revoke all on public.humkin_public_releases from public,anon,authenticated;
grant select(id,title,track_ids,published_at) on public.humkin_public_releases to anon,authenticated;
grant insert(title,track_ids) on public.humkin_public_releases to authenticated;
create policy release_read on public.humkin_public_releases for select to anon,authenticated using(true);
create policy release_insert on public.humkin_public_releases for insert to authenticated with check(owner_id=auth.uid() and lower(coalesce(auth.jwt()->>'email',''))='us@abundent.org' and not exists(select 1 from unnest(track_ids) as u(track_id) where not exists(select 1 from public.humkin_radio_tracks t where t.id=u.track_id and t.enabled and t.published_at is not null and t.kind='song' and t.storage_provider='r2' and t.r2_upload_verified_at is not null)));
