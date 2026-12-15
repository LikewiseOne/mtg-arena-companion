# MTG Arena Companion

A local-first journal for MTG Arena. Import a Tapps collection, keep Arena deck lists as version snapshots, log results and export your data for analysis.

[Open the app](https://likewiseone.github.io/mtg-arena-companion/)

## Run locally

Use Node.js 24 LTS with npm.

~~~sh
npm ci
npm run dev
~~~

Run **npm test** and **npm run build** before pushing. **npm run preview** serves the production build and supports the offline shell on localhost.

## GitHub Pages

In Settings → Pages, select **GitHub Actions** as the source. Push app changes to **main** to run the Pages workflow. The workflow sets the project base path from the repository name.

## On iPhone

Open the Pages URL in Safari, tap **Share**, then **Add to Home Screen**. Import the Tapps CSV from Files. Use **Backup** to export JSON or restore data from another device.

## Arena match capture

The Windows helper collects completed matches while it runs, even when the web app is closed. It uses Arena’s local output logs. Enable **Detailed Logs (Plugin Support)** from **Options → View Account**, then restart Arena if the setting changed.

1. Install the free Node.js 24 LTS runtime if needed.
2. Open **Start Windows Tracker.cmd** from the unzipped or cloned repository and leave its window running while you play.
3. On the same PC, open the live app and go to **Match log → Import Arena matches → Connect the Windows helper**. Copy the helper’s pairing code and allow loopback access if the browser prompts.
4. Choose the matching deck and version and add the captured results as a batch.

The helper also writes **arena-captures.json** under **%LOCALAPPDATA%\MTG Arena Companion**. Import that file in **Match log → Import Arena matches** to use captures on another device or if the browser can’t connect. Use **node scripts/windows-capture.mjs --once** for a one-time scan.

For iPhone games, export Arena’s own logs using [Wizards’ iOS log instructions](https://mtgarena-support.wizards.com/hc/en-us/articles/360058644672-Creating-Log-Files-on-iOS), then choose the **UTC_Log** files in **Import Arena matches**. Live iPhone capture is limited by iOS app isolation. Whether an iPhone export contains full match outcomes needs verification on a current device.

The tracking feature uses Arena match identifiers to prevent repeat imports. Records with incomplete results or an unidentified seat are skipped. Your Tapps collection remains a snapshot until a reliable source for owned-card counts is verified.

The browser stores game data per browser profile and origin. The hosted site serves public application code and assets. Take a JSON backup before clearing browser data or moving to another device. The app shell can reopen offline after the first complete visit.

See [the specification](PRODUCT_SPEC.md) for scope and milestones and [the handoff](MTG_CURRENT.md) for current state.
