# MTG Arena Companion handoff

## Current state

Version 0.2.0 adds experimental Arena match capture to the GitHub Pages app. Acceptance criteria and bounded development milestones are in [PRODUCT_SPEC.md](PRODUCT_SPEC.md).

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
- A Windows helper watches the current and previous Arena logs and stores completed match captures locally while its window is running.
- Match log accepts multiple Arena log files or helper capture JSON. The Windows browser can pair to the helper on loopback. Captured matches are linked to a deck version in a batch and deduplicated by match ID.

## Design decisions

- React, TypeScript and Vite serve a static app on GitHub Pages. Navigation uses URL hashes.
- The Pages workflow installs the locked dependencies, runs tests and type-checks the production build.
- Browser storage is specific to each profile and origin. JSON export and restore move data between devices.
- The app source is public. Keep collection exports, deck lists, match logs and backups out of Git.
- CSV import replaces the collection snapshot. JSON restore replaces all local data after confirmation.
- Match history references stable version IDs. Attach the original Arena list to the empty v1.0 record before saving changes as new versions.

## Verification

- GitHub Actions built, tested and deployed the production app.
- Regression coverage includes CSV handling, backup validation, matchup calculations, Arena match parsing, and duplicate and incomplete capture handling.
- Browser checks covered importing a full Tapps export, searching the collection, deck-version creation, match logging and edits, analytics filtering, persistence after reload, and JSON export and restore.
- Dashboard and match log fit an iPhone-width viewport. Test records were removed after verification.

## Known issues and next steps

1. Validate against a completed match on the current Windows client. Detailed Logs is enabled on the development PC, but the game was downloading an update and its logs contained no completed matches.
2. Obtain a current iPhone UTC log after a completed match. Use it to verify match compatibility and whether iPhone needs a screenshot-assisted fallback. Verify Safari Home Screen installation and offline reopening on a physical iPhone.
3. Verify what Arena exposes for changing owned-card counts. The available match logs do not establish a complete collection source. The current Tapps export is the baseline.
4. Use **Deck library → Add original deck list** to attach the exact Immortal Army v1.0 Arena export. Continue owned-card coverage and wildcard planning after capture validation.

To resume on another computer, clone the source repository and follow [README.md](README.md). Restore a JSON backup to bring existing play data to the new browser.

## Capture release verification

The v0.2 Pages build and seven regression tests passed. A synthetic Windows session exercised log rotation, persistence, pairing authorization, and duplicate suppression. The deployed app previewed a synthetic result at phone width with no horizontal overflow. Close all open companion tabs and relaunch if an older offline build is still visible.

## iPhone screenshot feasibility

The iPhone Files check did not expose the Arena session log. Local OCR of the center crop read DEFEAT on a real iPhone result screenshot and returned no text on the paired battlefield-only screenshot. This was a Windows OCR experiment. It did not validate the iPhone browser or the Victory screen.

The next bounded milestone is a browser-local result screenshot importer in Match Log. Prefill a result only when the centered result text is recognized. Ask for manual selection when recognition is uncertain. Review the deck version and optional matchup before saving. Verify Victory and Defeat, battlefield-only input, and photo selection on an iPhone. Leave battlefield parsing and automatic collection updates for separate milestones.
