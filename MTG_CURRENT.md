# MTG Arena Companion handoff

## Current state

Version 0.1.0 is live on GitHub Pages. Acceptance criteria and bounded development milestones are in [PRODUCT_SPEC.md](PRODUCT_SPEC.md).

- [Live app](https://likewiseone.github.io/mtg-arena-companion/)
- [Source repository](https://github.com/LikewiseOne/mtg-arena-companion) on main
- Updated December 15, 2026

## Completed

- Responsive dark fantasy dashboard, collection browser, deck library, match log and backup screen.
- Tapps CSV preview and validation, collection replacement, and search by card or edition.
- Deck creation, editable details, active deck switching, initial list attachment and version history.
- Match logging and corrections tied to the selected deck version, with optional colors, queue and notes.
- Overall and matchup records, filterable by deck and version. Win rate includes draws in the denominator.
- Versioned JSON export and restore. Installable manifest and a build-generated offline app shell.
- The Immortal Army v1.0 is seeded as the active deck. It is a Historic mono-white lifegain deck.

## Design decisions

- React, TypeScript and Vite serve a static app on GitHub Pages. Navigation uses URL hashes.
- The Pages workflow installs the locked dependencies, runs tests and type-checks the production build.
- Browser storage is specific to each profile and origin. JSON export and restore move data between devices.
- The app source is public. Keep collection exports, deck lists, match logs and backups out of Git.
- CSV import replaces the collection snapshot. JSON restore replaces all local data after confirmation.
- Match history references stable version IDs. Attach the original Arena list to the empty v1.0 record before saving changes as new versions.

## Verification

- GitHub Actions built, tested and deployed the production app.
- Three regression tests passed for CSV handling, backup validation and matchup calculations.
- Browser checks covered importing a full Tapps export, searching the collection, deck-version creation, match logging and edits, analytics filtering, persistence after reload, and JSON export and restore.
- Dashboard and match log fit an iPhone-width viewport. Test records were removed after verification.

## Known issues and next steps

1. Verify Safari Home Screen installation and offline reopening on a physical iPhone.
2. Use **Deck library → Add original deck list** to attach the exact Immortal Army v1.0 Arena export. New browser profiles start with an empty match log.
3. Add owned-card coverage and wildcard planning in the next feature milestone.
4. Gather a representative Tapps match export before implementing ingestion. Investigate iOS log access and screenshot recognition as separate work.

To resume on another computer, clone the source repository and follow [README.md](README.md). Restore a JSON backup to bring existing play data to the new browser.
