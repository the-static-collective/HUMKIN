# TOWER — Collection Library 001

Source: extends the recovered TOWER 002 branch (#213, 1188184c1847db153c3cf9ae5e184c381062a821). Owner reports local individual-recording drag-and-drop worked well; multi-station physical testing remains unconfirmed.

Open Crate Loader → Frequency builder → Albums, playlists & station composition. Unlock the existing owner session. Create an album or playlist from approved recording references, or seed an album from matching catalog tags. Album tags are not authoritative track ordering: current catalog projection does not supply track numbers, so review the title-sorted initial order. Edit collection membership and sequence, duplicate or rename; drag whole collection cards into the selected existing station, reorder by stable occurrence ID, choose ordered/shuffle and 0/1/2/3 repeat weight. Direct recordings are also permitted. The same collection can be referenced by multiple stations. Removing a reference does not delete media. Removing a collection referenced by a station is refused.

Library and station compositions autosave in browser localStorage under the owner ID. JSON backup/restore is explicit, not cross-device sync or encrypted storage. Current owner catalog query retains its existing limit; not yet a complete 20,000-recording import. No new media uploads, database writes, account credentials, hosting or workflow required.

Load station into running order produces a bounded explicit track sequence for the existing Tower review/export. A new shuffle is generated at load; the actual loaded draft is the reviewable sequence. Weights repeat entire sets, not long-run probabilities. The existing export limits are preserved: this adapter refuses over 200 positions and missing/unapproved items, never silently truncates. It does not bypass anti-repeat, rights, source verification or publication gates. Changing a collection does not change an already exported or on-air program. Large-library segmented rolling scheduling and cloud persistence are subsequent work.

Review commands:
`node --test tests/tower-collection-library.test.mjs`
`node --check fm/load/collection-library.mjs`
`node --check fm/load/feature-desk.mjs`

Known predecessor merge issue: #213 head CI has nine successful workflows and a failed larger-HOUSE draft rehearsal (run 46041383030). The current catalog exceeds the pre-existing 500-entry Cloud Autopilot cap. No cap increase, policy waiver or publication performed. #213 also carries secondary-frequency experimental publisher changes. Keep both under review rather than merging overlapping predecessor branches #210/#212 individually.

No browser/device test or production deployment asserted for this branch. 

## Rolling rehearsal / pop-in 002 — December 18

The owner explicitly prioritizes near-live alteration, editing, remixing and temporary pop-ins. The same collection editor now provides a 30/60/120/200-position rolling rehearsal, with independent per-station cursors within the active browser session, deterministic shuffle between windows, a temporary track or collection pop-in and explicit load into the existing review draft. Pop-in positions do not consume the underlying rotation. The pure planner accepts a protected prefix, but the rehearsal UI does not assert that any cue is protected or actually playing. The existing read-only published timeline is distinct.

A composition edit resets the local rehearsal cursor; preserving an actual broadcaster cursor through concurrent edits requires an authoritative revision-aware adapter. Advancing a rehearsal is not an aircheck or actual playout progress. No live microphone, automatic publishing, audio mixing, cross-device persistence or new station mutation endpoint was implemented. Long pop-ins exceeding the selected window are refused, not truncated. The existing Night Shift-only authenticated track controls remain unchanged. Future live integration should use broadcaster-confirmed cue IDs, compare-and-swap revision checks, a protected buffer, atomic boundary adoption, interruption/return receipts, and a separate deliberate microphone/takeover path. Do not use a perpetual GitHub Actions job as the scheduler.

Validation: six synthetic checks on the planner and a separate parse/recheck of both committed modules with 1,000-track rotation and protected-prefix/pop-in return. Added `tests/tower-collection-window.test.mjs` for Node regression runs; no CI or browser execution claimed in this pass.

## Near-live desk / batch staging 003 — December 18

Owner preference: tailor programming in the moment to known listeners; two protected tracks (current plus next), three or five editable tracks, batch meaningful changes to minimize unnecessary Worker/R2 writes. Five is the default, with 3/5/10/30/60/120/200 selectable. The two simulated protected cues are displayed separately and retained when the composition is edited. The future rehearsal cursor resets against the new composition; a deliberate rehearsal advance or reset selects new simulated protected cues. Stage upcoming edits together passes only the editable sequence into existing Tower review, never the protected prefix. Local edits make no Worker requests. This is manual batch staging, not an automatic cloud batching or publication adapter; live lock truth and revision-aware cursor reconciliation remain to be implemented. Existing HLS six-segment window and Worker behavior unchanged. Pop-ins larger than the chosen editable window require expanding it. The pure planner checks and committed module parse/rechecks passed; browser and CI tests remain unverified.
