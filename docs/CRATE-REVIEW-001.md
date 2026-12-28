# Crate Review 001 — load, check, choose, release

Existing owner-only Crate Loader: `/fm/load/`. Existing album assembly:
`/fm/load/#collection-library`. The underlying Supabase / R2 storage contract,
owner permissions, release editor, broadcast workers and current schedule are unchanged.

1. Sign in and check private R2 readiness.
2. Choose the source folder or recordings, review inferred title/artist/album and
   check the summary. MP3s over 50 MiB need local preparation; keep original masters.
3. Stage privately. Retry after interruptions; verified files and known hashes skip
   duplicate work as before. Individual errors appear beside their files.
4. Search private drafts by title/artist/album. Select matching songs or individual
   checkboxes (including selections retained across searches). Clear deliberately.
5. Publish only the selected eligible songs after confirmation. The selection is
   bound to exact catalog row identity and observed metadata/verification state;
   changed or missing rows hold the entire selection at refresh. Bumpers and
   unverified private R2 uploads cannot enter bulk selection. Single-row review remains.
6. Use Collection Library for the independently ordered public album, then inspect
   station schedule receipts. Catalog publication is not proof of live playback.

The catalog is read in ordered 500-row ranges instead of one capped request.
A duplicate ID across pages holds refresh; concurrent changes are not a
transactional snapshot. Existing server-side verification remains authoritative.
Selection is tab-local, not persisted. This is not a new upload backend or
byte-chunk resume protocol, nor does it publish any recordings automatically.

## Local verification

Run the new pure selection/preflight test and prior loader, R2, singles and folder
metadata checks. These exercise code and contracts with synthetic rows, not live
credentials or user audio. Actual browser/owner-session staging and publication,
Cloud HOUSE sync, and physical mobile use are separate field tests.

The executable checks also exercise the loader's own pagination and publication
functions against isolated transport doubles: 1,203 catalog rows fetched, selected
rows only dispatched, changed metadata held before confirmation. Chromium smoke
test could not launch in the development environment (browser executable missing);
no browser, owner-session or live-data acceptance is claimed.
