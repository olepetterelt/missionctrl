# MissionCtrl

[MissionCtrl.no](https://missionctrl.no/) is a space dashboard for following rocket launches, tracking the International Space Station, checking space weather, and exploring the night sky.

## Run locally

From the repository root, serve the files over HTTP. For example, with Python 3 installed, run `python -m http.server 8000` and open `http://localhost:8000/`. The static preview serves the pages, featured exploration stories, and browser-side feeds. The `/nasa`, `/n2yo`, `/space-data`, and `/exploration-feed` routes require the Cloudflare Pages Functions runtime.

## Data sources

See [Data automation](DATA-AUTOMATION.md) for the page inventory, sources, refresh intervals, fallback behavior and coverage limits. The new feeds need no new secrets. Existing Cloudflare bindings for NASA APOD and N2YO predictions still enable those existing routes.

Run the regression suite with **node --test tests/space-data.test.mjs** on Node 22 or newer.

## Changes and rollback

See [CHANGELOG.md](CHANGELOG.md) for changes, their rationale, and verification notes. To undo a release, open its merged pull request on GitHub, select **Revert**, and merge the resulting pull request. The rollback stays in the Git history.
