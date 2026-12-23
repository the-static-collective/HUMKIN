# HUMKIN Radio home 001

Source cut on 2026-12-22 from the-static-collective/HUMKIN at 4b632cc3cd7f612a844a3a662d55cc9b5f81d130. Design in [Figma](https://www.figma.com/design/P9kWDoZHTFtFA8FOzlKdkr?node-id=1-2). The desktop and mobile designs use existing HUMKIN postcard illustrations.

## Preservation

The old root is mutant-pop.html, Git blob ababc416d7d51d2250e58fb22d4505baabf0506b. Keep it at the same directory level for music, offline registration and gift links. The root forwards the original track and mix parameters and album anchors. A previous sales submission used the album as the homepage. Send future record-specific traffic to /mutant-pop.html. The original installed pocket album retains its own start URL.

All existing HTML entry points remain available. Extract any original version from the pinned tree above for reuse. The public directory includes the following links. References /m/ and /p/ need a specific song or packet, /oauth/consent/ needs a sign-in flow and tools/radio-broadcast/on_air.html belongs to the local transmitter. These stay out of the public menu. The new /fm/nightshift/ spelling forwards to /fm/night-shift/. Branch-only designs remain on their branches.

### Players & broadcasts

- [Classic FM](../fm/)
- [Night Shift](../fm/night-shift/)
- [Radio & Records](../fmstudio/)
- [Pocket receiver](../fm/iphone/)
- [Long Wave](../fm/long-wave/)
- [Stem Orchard phonograph](../fm/living/phonograph.html)
- [Mesh Radio](../fm/mesh-radio/)
- [Radio House](../fm/network/)
- [Cloud schedule](../fm/schedule/)
- [The Song That Found You](../radio/)

### Records & sharing

- [Mutant Pop](../mutant-pop.html)
- [everywhere;near you](../releases/everywhere-near-you/)
- [Three-song postcards](../mutant-pop.html#mixtape)
- [Surprise song](../surprise.html)
- [Song relay](../relay.html)
- [Little Music Player](../embed.html)
- [The Commons](../commons.html)
- [DJ desk](../dj.html)
- [Put HUMKIN Somewhere](../somewhere.html)
- [Print a poster](../poster.html)
- [Tip jar](../support.html)
- [Privacy](../privacy.html)

### Explore the station

- [Top 42](../fm/top42/)
- [Station archive](../fm/archive/)
- [Request line](../fm/line/)
- [Station guilds](../fm/participate/)
- [Orchard](../fm/orchard/)
- [Living Orchard](../fm/orchard/network.html)
- [Save the Hour](../fm/orchard/save-the-hour.html)
- [Gambit workbench](../fm/orchard/gambits.html)
- [My Little Signal](../fm/signal/)
- [Mesh library](../fm/mesh/)
- [Living discography](../fm/living/)

### Studio & operators

- [Tower](../tower/)
- [Crate loader](../fm/load/)
- [Station manager](../fm/manage/)
- [Request inbox](../fm/line/manage/)
- [Production room](../fm/studio/)
- [Lumi cart finisher](../fm/studio/lumi-static/)
- [Seed garden](../fm/studio/robot-seeds.html)
- [Gambit review](../fm/orchard/gambits-review.html)
- [Guild review](../fm/participate/review.html)

## Receiver and checks

Home uses the FM Studio engine with an optional stream resolver. One Audio instance. Live first, then the shared Night Shift cloud program, Long Wave and finally a clearly marked time-based fallback using the small FM rotation. Explicit Night Shift stays on the cloud feed. Road Shuffle draws from the 21-track FM rotation. Clock fallback does not reproduce the advanced Classic FM program planner. Selecting Listen Live again retunes. Original players remain independent. Opening another page leaves this player.

The receiver uses dated cues when available. Cloud schedule labels can lead buffered audio. No queue, tower, account, worker, DNS or music changes. LOADOUT station-manager reference only, c0af9aed6d2f55ca7a2790ec1d180ecc69ee5fc7.

On a disposable checkout, run the existing preview assembly first, then node tests/site.test.mjs, node tests/record-shelf.test.mjs, node tests/postcard-buttons.test.mjs and node --test tests/fmstudio-live-dial.test.mjs tests/night-shift-receiver.test.mjs. Serve the root over HTTP. Check the three dial choices, switch sources, stop, and revisit /?track=04#songs and /?mix=01.02.03&art=rose-mary. Try Explore with the keyboard. Widths checked locally from 320 to 1440 px. Browser playback reached the shared cloud path. No claim of primary transmitter reception or physical phone background testing.

Only merge when ready to change the homepage. The repository defines a Pages deployment on main. Verify the deployment separately. Revert the change set together to roll back the root, manifest, shell, receiver and catalog.
