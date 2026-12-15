# MTG Arena Companion product specification

## Product

A personal, zero-cost companion for MTG Arena. Use it on iPhone and Windows to import a Tapps collection, keep a history of deck changes, log matches between games, and export results for collection-aware ChatGPT review. The first active deck is **The Immortal Army**, Historic mono-white lifegain.

## First release

| Area | Acceptance criteria |
| --- | --- |
| Dashboard | Show logged matches, current win rate, deck and collection counts, recent matches, and matchup records. Allow filtering matchup results by deck and version. Show sample sizes. |
| Collection | Import Tapps CSV with `Count,Name,Edition,Condition,Language,Foil,Tag`. Handle quotes, commas, BOM and common line endings. Preview totals and row errors. Replace the snapshot only after a successful preview and confirmation. Search by card or set. |
| Deck library | Create a deck, save text deck lists as version snapshots, select the active deck, and see version history. Seed the known Immortal Army metadata and leave the list available for the user's Arena export. |
| Match logging | Default to the active deck and its latest version. Require a result. Allow matchup, opponent colors, queue and notes. Retain the deck/version association and allow later corrections. |
| Portability | Export a versioned JSON backup and analysis package. Restore an explicitly selected backup. Keep data local per browser and origin. |
| PWA | Usable at phone and desktop widths. Deploy a static build under a GitHub Pages project path. Cache the app shell for offline use after first load. Provide an installable manifest. |

No runtime account, API keys, paid hosting, analytics, or server. Code and assets can be published to GitHub while play data stays in browser storage. The source of truth for the app is Git. The source of truth for play data is the browser and user-managed backups. Keep user exports and test inputs out of Git.

## Repository structure

- `src/App.tsx` and `src/components/` contain the interface.
- `src/model.ts` defines app data, defaults, backup validation and statistics.
- `src/collection.ts` parses Tapps exports.
- `src/styles.css` contains the shared theme and responsive layout.
- `public/` contains local artwork, icons and the app manifest.
- `scripts/` handles the offline app shell build.
- `.github/workflows/` contains the Pages deployment.
- `MTG_CURRENT.md` records the handoff and verification status.

Use React and TypeScript with Vite and a versioned localStorage document. Keep navigation within one static page with hash-based sections. Use dependency locking and a project-relative Pages build. Agree on any major architecture change before adding a server or sync service.

## Milestones

1. **Foundation and playable prototype.** Initialize the dedicated repository and handoff, then deliver the four screens, CSV import, version snapshots, match logging and simple analytics. Verify build, core workflows, retention after reload and small-screen layout.
2. **Delivery and real-device check.** Verify the Pages build and offline behavior. Publish after public visibility is confirmed. Verify iPhone Safari installation and log a real session.
3. **Free-to-play planning.** Compare deck lists to owned copies, track candidate upgrades and wildcards, and extend version and matchup reporting as actual match volume grows.
4. **Tapps match data.** Obtain a representative export, map fields and identify a safe deduplication key. Add import only after testing repeat imports and overlap with manual matches.
5. **iOS capture feasibility.** Determine which logs iOS and Arena expose through supported means. Prototype screenshot recognition with user-selected photos and explicit review before saving results. Treat both paths as investigations.

## Direct Arena tracking priority

The next feature milestone is direct capture, with iPhone as the primary play device. A user-approved, free Windows helper reads and retains completed match results from Arena’s local logs and supplies them to the PWA. The import screen also accepts Arena log files and capture JSON for device-to-device use. Link imported results to a deck version in batches and deduplicate by Arena match ID.

For iPhone, test whether a supported exported Arena log contains usable match results. Measure the number of steps before developing a screenshot-assisted fallback. Investigate collection changes and full owned-card counts separately. Preserve the existing collection snapshot until new data can be verified against it.
