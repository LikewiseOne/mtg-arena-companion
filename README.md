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

The browser stores game data per browser profile and origin. The hosted site serves public application code and assets. Take a JSON backup before clearing browser data or moving to another device. The app shell can reopen offline after the first complete visit.

See [the specification](PRODUCT_SPEC.md) for scope and milestones and [the handoff](MTG_CURRENT.md) for current state.
