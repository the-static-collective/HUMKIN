# ADD MUSIC 001 — the owner is the operator

The normal entrance is /fm/load/. Mesh Radio points to it instead of requiring
inventory import, graph editing, or a separate publish-all action.

1. Sign in if needed. Existing same-origin session and Proton/email login remain.
2. Choose files or a folder. Optional artist/album fallback; existing folder
   inference and sidecar handling remain in the loader.
3. Click **ADD [N] SONGS TO RADIO**. This is the owner's explicit instruction to
   publish this selection; no second approval or draft list visit.
4. See per-file progress, already-on-radio duplicates and errors. Stop between
   work items; retry incomplete files using the same action.

The upload still traverses private R2 preparation, presigned PUT, byte digest
verification, publication and public-delivery/catalog-commit acknowledgement.
Only selected file hashes are checked and published. Verified private versions
of those exact bytes can resume. Held catalog entries, legacy private storage,
spoken features and mismatched identities are reported, not reclassified.
Three simultaneous tasks remain bounded. No new credentials or storage
infrastructure, no automatic upload on file selection, no deletion of originals.
Previously completed rows and unrelated drafts are not touched.

Advanced toggles the existing crate, editing, ordered releases and operational
controls. Existing advanced deep links reveal them automatically.
The normal face no longer directs users to the retired Actions-based Cloud Sync.
Catalog presence does not prove an independent Cloud HOUSE schedule update.

Tests: isolated direct flow, exact SHA retry, existing/held/bad verification
controls; actual loader handler simulated with two exact uploads, one duplicate
and a pre-completed row. Previous crate, R2, singles, folder and Mesh checks pass.
No real owner-session, public audio upload, browser/mobile test, or deployment
occurred in development.
