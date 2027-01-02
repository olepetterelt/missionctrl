# MissionCtrl site roadmap

Keep dashboard tools optional and connect them to detailed views. Each section can ship independently through a tested pull request. Use public sources, include measurement dates and uncertainty, and keep core content usable without a location, account or new paid service.

## Completed

- [x] Deep Space Radar with JPL position estimates, travel times, playback and separate Deep Space Network activity.

- [x] Earth Observations with dated Aqua cloud fraction, USGS earthquake reports, NASA EONET storms, fires and volcanoes on all 3D globes.

- [x] Artemis launch readiness with interactive SLS hardware, 3D mission illustrations, split-screen viewing, event log and hold guidance.

- [x] Dashboard activity ticker with measured DSN signal bars, feed status, deep links, Artemis launch priority and reduced-motion controls.

- [x] Artemis III launch room with full-screen coverage, launch and ground-test schedules, NASA diagrams, rehearsal controls, crew, nearby observations, pad forecast and an optional Artemis II instrument replay.

- [x] Audit all 28 existing pages at desktop and mobile widths with external data both available and blocked. Fix the Eclipses overflow, unneeded location prompt, Solar System dependency failure and stale sitemap entry.
- [x] Artemis I–V mission walkthrough with flight records, dated plans, crew, primary sources and recent NASA dispatches. Recheck published objectives and dates when NASA revises the campaign.
- [x] Mars rover image archive, playback, camera filtering, comparison, zoom and links between Curiosity photos and Gale Crater weather.
- [x] Mars pressure and temperature history with selectable sols and source dates.
- [x] NASA composite exoplanet catalog, orbital schematics, comparison, transit simulator and saved data fallback.
- [x] Search and navigation across the specialist pages. Include local favorites, recent views and preferences.
- [x] Solar System time controls, tracking camera, planet distances and communication delays. Added planet textures.
- [x] Dedicated Deep Space Network view with actual station contacts and signal delay estimates.
- [x] Add the Artemis III profile, connect the Artemis II and III crews and align the history and timeline records.
- [x] Interactive Moon and Mars atlases with labeled landing sites, terrain sources and links to corresponding missions. Includes sol-by-sol Mars routes.
- [x] Launch site map, rocket comparisons, launch changes and calendar export.
- [x] Seven-night viewing planner, private observation journal and direct entry from ISS, pairing, eclipse and meteor events.
- [x] Near-Earth approach distances, timing uncertainties, filters and links to individual JPL orbit records.
- [x] Starship flight archive through Flight 16, individual stage outcomes, reflights, comparisons and an Artemis lander guide.
- [x] Historical timeline with exact date selection, shareable events, linked flight records and keyboard navigation.
- [x] Orbit Lab with animated two-body motion, speed and gravity, shareable examples and Artemis III staging orbits. Added true diameter scaling and surface comparisons on Planets.
- [x] Optional dashboard monitors for Artemis III, deep space signals, space weather, close approaches, crew, launches and observations.
- [x] Space weather center with NOAA storm scales, outlook, activity history, synchronized solar wind charts, CSV, bulletins and links to solar imagery.
- [x] Satellite sky paths, illumination windows, playback, calendar export and journal drafts. Unified UTC lists for visible passes.
- [x] Searchable spacecraft directory with mission highlights, station tracks and JPL light time estimates.
- [x] Space News with searchable agency and press feeds, saved stories, UTC date browsing, timeline and Artemis coverage links, and a dashboard topic selector.
- [x] Moon Explorer with 21 simulated orbits, orbital planes, signal times and physical comparisons. Added proportional orbital distances to the 3D Solar System.
- [x] Dashboard feed status with UTC timestamps and freshness limits for nine sources, plus faster recovery after outages.
- [x] Artemis I and II flight replays with archived JPL navigation, three flyby views, timeline bookmarks and linked range measurements.
- [x] Search and compare 21 astronaut profiles, explore ISS and Tiangong modules and visiting vehicles, and review selected crew rotations and Expedition 75 spacewalks.
- [x] On-demand cloud forecasts, hourly weather and sky criteria for the next 48 hours, with journal drafts.

## Next releases

- [ ] Additional mission histories and source-linked milestones. Update the Starship archive as new flights occur. Extend Artemis coverage as ground tests and flight operations occur.
- [ ] Extend the station history to earlier expeditions and retired stations. Keep dated biographies and spacewalk records up to date.
- [ ] Comet, debris and reentry views with uncertainty and distance context.
- [ ] Agency profiles and records.
- [ ] More science calculators, a glossary and a quiz. Evaluate broadcast coverage.
- [ ] Repeat accessibility, performance, stale-data, offline and phone checks after each release.

## Release checks

Run Node tests and compile Pages Functions. Check affected interactions in Chromium on mobile and desktop, then exercise the Cloudflare build and production endpoints. Keep updates reversible through GitHub and record remaining verification in CHANGELOG.md.
