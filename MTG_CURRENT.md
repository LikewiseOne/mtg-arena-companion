# MTG Arena Companion handoff

## Current state

Version 0.1.0 is the first usable prototype. Product acceptance criteria and bounded milestones live in [PRODUCT_SPEC.md](PRODUCT_SPEC.md).

- Repository: https://github.com/LikewiseOne/mtg-arena-companion
- Pages target: https://likewiseone.github.io/mtg-arena-companion/
- Primary branch: main
- Last updated: December 15, 2026

## Completed

- Mobile-first dark fantasy dashboard, collection browser, deck library, match log and backup screen.
- Tapps CSV preview, row validation, collection replacement and search by card or edition.
- Deck creation, editable details, active deck switching, initial deck-list attachment and version snapshots.
- Match logging and corrections tied to a specific deck version, with optional opponent colors, queue and notes.
- Overall records, matchup breakdowns and deck/version filters. Draws are included in the win-rate denominator.
- Versioned JSON export and restore, plus PWA manifest and a build-generated offline app shell.
- Seeded The Immortal Army v1.0 as the active deck, Historic mono-white lifegain. Paste the exact Arena list using **Add original deck list**. New installations start with an empty match log.

## Design decisions

- React, TypeScript and Vite. Static Pages deployment and hash navigation.
- Schema v1 uses one browser-local data document. Data is specific to browser profile and origin. Move it between devices with JSON export and restore.
- The GitHub Free repository and hosted app are public. Keep collection exports, private deck lists, match logs and backups outside Git.
- Collection import replaces only the collection snapshot after preview. Restore replaces all browser-local app data after preview.
- A saved match keeps its original version ID. To make a deck change, create a new version. An empty original-list placeholder allows one attachment without changing its ID.

## Verification

- Three local regression tests passed for CSV parsing and validation, backup validation and matchup calculations.
- The current Tapps export parsed successfully with 2,740 source rows and zero rejected rows.
- Pages compilation and deployment are verified separately from the local data checks.

## Known issues and next steps

1. Verify Pages deployment and test the dashboard, import, deck and match flows on desktop and a narrow viewport.
2. Verify Home Screen installation and offline reopening on a physical iPhone.
3. Paste the actual Immortal Army list, then begin tracking new matches. Use the same opponent archetype label for comparable matchups.
4. Add owned-card coverage and wildcard planning in the next feature milestone. Defer automatic Tapps match ingestion, iOS log discovery and screenshot recognition.

To resume on another computer, clone the GitHub repository and run the setup from [README.md](README.md). Restore your latest JSON backup if you want the same play data on the new device.
