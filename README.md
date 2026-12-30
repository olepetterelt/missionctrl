# MissionCtrl

[MissionCtrl.no](https://missionctrl.no/) is a space dashboard for following rocket launches, tracking the International Space Station, checking space weather, and exploring the night sky.

## Science operations

The dashed line shows the estimated ISS path over the past 15 minutes. Follow the blue arrows to the gold ring for the predicted position in 90 minutes. Earth turns beneath the station, so the ground track stays open.

Use **Aurora** to overlay the latest NOAA forecast on the ISS ground track. Drag the time slider or use the arrow keys to inspect the next 90 minutes. **Now** returns to the moving estimate. The telemetry card shows the last provider report separately.

Choose **Wallboard** for a full-screen display and **Pause** to freeze the console. **Exit wallboard** restores the dashboard. Browsers without native fullscreen use the available viewport. The science desk and worldwide observing events work without a saved location.

## Run locally

From the repository root, serve the files over HTTP. For example, with Python 3 installed, run `python -m http.server 8000` and open `http://localhost:8000/`. The static preview serves the pages, featured exploration stories, and browser-side feeds. The `/nasa`, `/n2yo`, `/space-data`, and `/exploration-feed` routes require the Cloudflare Pages Functions runtime.

## Data sources

See [Data automation](DATA-AUTOMATION.md) for the page inventory, sources, refresh intervals, fallback behavior and coverage limits. The new feeds need no new secrets. Existing Cloudflare bindings for NASA APOD and N2YO predictions still enable those existing routes.

Run the regression suite with `node --test tests/*.test.mjs` on Node 22 or newer.

## Changes and rollback

See [CHANGELOG.md](CHANGELOG.md) for changes, their rationale, and verification notes. To undo a release, open its merged pull request on GitHub, select **Revert**, and merge the resulting pull request. The rollback stays in the Git history.
