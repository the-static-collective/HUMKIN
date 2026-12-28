# HUMKIN Face Workshop 001

A standalone, data-only page composer at /compose/. Open compose/index.html locally
or use the isolated preview after it is deployed. WordPress-style block patterns
without requiring PHP, another CMS, a new database or an additional server.

## Working surface

- Four distinct starter faces and a blank page, editable front/backstage pages.
- Reorder, copy, remove or add mastheads, text, native HUMKIN instrument doors,
  a little record-player block and empty space. Edit the content and page look;
  phone/desktop preview; preview deliberately has no network or audio playback.
- Save locally, export/import an editable project, save a reusable single-page
  template and add its pages to another project.
- Export a standalone HTML page or deterministic ZIP with all pages, project JSON,
  source manifest and readme. No publication is triggered.

## Native inheritance

The donor manifest pins exact commits and Git blobs for actual main surfaces:
the album, classic FM, FM Studio, Pocket Receiver, Add Music, Station Manager,
Cloud schedule, Mesh Radio and native little record player. All source blobs
were fetched and independently matched to their Git blob identifiers.
The held Unceremonious homepage (#218) supplies design influence, not a new live
route. Static OS Site Forge's data-only recipe/content distinction and bounded
packaging method are adapted, not native Python execution.

The composer authors the wrapper and navigation, not backend logic. Instrument
doors open original routes (including collection and feature deep links) with
their existing authentication. The little record player uses the original
embed.html with its existing all/track/mix parameters only in exported pages.
No copied audio, credentials, custom executable imports, automatic broadcasts,
database mutation or station control migration. Front navigation never includes
owner pages automatically. Owner pages are marked as such and link to actual
owner-authenticated screens, not a replacement auth layer.

Public packages should exclude backstage pages unless those links are wanted;
the package itself does not host or change anything. Native services require
network access, while drafting and packaging work without network.

## Proof

Run node scripts/build-face-workshop.cjs then node tests/face-workshop.test.cjs.
The test runs actual core generation and editor events with isolated DOM/storage
doubles, and covers native route parameters, refused executable input, exposure
boundaries, saved project reopening and deterministic ZIP. An independent unzip
integrity check verifies generated archive entries. Physical phone and actual
embedded playback not yet tested. No production deployment.
