-- Public delivery, not private staging, is the release prerequisite.
-- Both deployed R2 bridge and direct-upload publisher record r2_synced_at
-- after successful checksum/source validation, object write, size check and public probe.
-- No track timestamps are backfilled; no release rows are inserted.
alter policy release_insert on public.humkin_public_releases to authenticated
with check (
 owner_id = auth.uid()
 and lower(coalesce(auth.jwt()->>'email',''))='us@abundent.org'
 and not exists (
  select 1 from unnest(track_ids) as u(track_id)
  where not exists (
   select 1 from public.humkin_radio_tracks t
   where t.id=u.track_id and t.enabled and t.published_at is not null
     and t.kind='song' and t.storage_provider='r2'
     and t.r2_synced_at is not null and t.bytes>0
     and t.sha256 ~ '^[a-f0-9]{64}$'
     and t.r2_object_key='tracks/'||t.id::text||'/'||t.sha256||'.mp3'
  )
 )
);
