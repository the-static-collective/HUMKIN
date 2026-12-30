# iTwonCarp 003 — My Songs

The record shelf becomes a personal collection. A physical song card links to the
existing SIA public doorway, which still offers its exact edition for download.
Music editions alone expose **Collect in iTwonCarp**. Open that link, then Collect
song (or paste a printed link in Library). There is no account, one-use claim,
sale, entitlement, exclusivity or automatic change to the radio station.

* Each physical serial is retained; several unique cards for the same digest are
  displayed as one recording family. Recollecting a serial is idempotent.
* Search, favorite, remove, backup and restore/merge. References are saved in
  local browser storage; no audio is bundled. Import rechecks every serial;
  verified held references can be restored but cannot play/download.
* Inspect current SIA publication state before activation. Unknown, held or
  changed editions never silently substitute. SIA owns publication and paths.
  Current public registry is fetched without caching; collection remains visible
  when offline, but no new redemption or activation is claimed.
* Play and Add to score resolve the existing radio's composition catalog by the
  exact SHA-256 claim, never title resemblance. No match or multiple matches
  are explicit holds for composition/play (the verified SIA edition doorway
  still offers the download). Existing native receiver and nested Week Composer
  remain the playback and arrangement instruments. The match relies on
  owner-published catalog metadata, not a live audio-byte hash.
* Local storage is device-specific. Backup JSON is the transport between
  devices; no account sync or ownership enforcement is claimed.

## Inheritance

- HUMKIN PR #222 exact head 61f04d5494b9a5e5ed431389dfc69ca8a64dd3eb.
- HUMKIN PR #224 exact head 63ff95f0a0148878c8e7a1df03908423ce4349d9.
- SIA PR #16 exact head dfdfdf7cc769d3ee9593f1fe6e6234a2aefd1b8c.
- Native browser resolver retains its semantic contract; Object.hasOwn and
  Array.at(-1) were replaced with equivalent older-WebKit expressions.

The first authorized public serial now appears in the registry; no private catalog data or other reserved serials are published. Preserve the
actual reserved serials from the private printbank ledger; do not replace them
with synthetic fixtures. The R2 route is pinned to the existing published version. Actual deployment, scan, user-side download SHA-256 and listening remain separate gates.

## Verification

Run: `node --test tests/song-cards.test.mjs tests/week-composer.test.cjs tests/movement-composer.test.cjs tests/printbank-consumer.test.mjs tests/iphone-ios14.test.mjs`.

Optional mobile-width Chromium rehearsal: `node tests/song-cards-browser.cjs`
with Playwright installed and CHROMIUM pointing at an installed browser binary.
It deliberately intercepts outside requests and uses a fictional catalog, not songs.
Local Chromium wrapper was present but the required browser binary was missing;
browser acceptance is outstanding. Native SIA Vault trial used a one-second silent
WAV, redeemed two copies, migrated its location, added the exact identity to
the native score, and proved held refusal and saved collection restoration.

## Mobile field correction: Collection doorway

The first user successfully downloaded the exact public R2 song and reported
that the original receiver deep link showed the radio; tapping Library did
not reveal the shelf. The new direct `/fm/iphone/collect.html?redeem=<serial>`
loads the same collection module and same-origin local storage without
initializing the radio engine, audio element or native composer. An incoming
card is previewed with its authoritative title, never collected automatically.
The collection offers the existing edition link, favorite and backup controls,
and an explicit handoff into the composer. Normal radio library navigation
keeps its in-page mechanism but is now a true link with a working standalone
fallback. Its query opens the shelf without waiting for radio availability.
The service worker caches both shells separately and never caches the registry.
The printed QR and the single active serial are unchanged.

`tests/song-card-doorway.test.mjs` executes the actual shared app module on a
minimal DOM adapter with no radio at all, exercises preview, collect, duplicate
refusal, returned storage, and direct composer links. This is not a physical
phone/browser witness.
