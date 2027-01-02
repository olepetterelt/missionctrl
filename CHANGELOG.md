# Changelog

## 2027-01-02

### Operations request budget

- Share one launch snapshot across dashboard panels and publish all four launch room views together. Group daily science data, NASA dispatches, agency news and rover photos. Preserve per-source dates, retry paths and single-feed URLs for other pages.
- Check the schedule every 15 minutes outside event windows and every five minutes near a launch, webcast, hold or feed outage. Keep the second-by-second clock local. Check the DSN overview every 90 seconds and retain 45 seconds on the wallboard and 30 seconds on the dedicated network page. Reuse fresh station elements across pages for up to 15 minutes.
- Restore NASA photos with rollover images, a colon after the date label and no article link. Avoid using yesterday’s article from the explanation. Request a smaller image when NASA supports it and keep the original link.
- Initial production sample counted 19 dashboard Function responses and eight launch room responses. Initial preview measured 11 dashboard and four launch room responses. Confirmed the 768-pixel NASA preview, all nine dashboard feed timestamps and widths from 320 to 1874 px. All 142 Node tests and Pages compilation passed. Recheck the new cache headers and production after merge. Revert this merge via GitHub to restore the original polling and picture parser. No new bindings or paid services.

### Earth feed access and shareable views

- Fetch public EONET reports directly from NASA when an event category is selected. This avoids timeouts seen from Cloudflare. Omit credentials and referrer, validate reports and fall back to dated local records. Keep the previous endpoint compatible with cached clients.
- Preserve enabled Earth layers, cloud date and earthquake magnitude threshold in the URL. Keep a selected storm and its slider synchronized as other layers finish loading. Expand the ground track when the report column is hidden.
- All 135 Node tests and the worker build passed. Verified all three NASA categories with live responses, simulated source loss, filtering, date selection and phone widths in Chromium. Check the production content security policy and live feeds after preview. Revert this pull request to restore the previous source path.
- Deep Space Radar passed preview and public smoke tests, including all eight JPL trajectories, a fresh NASA report, full screen, playback and fallback after blocked requests.

### Deep Space Radar

- Add a rotatable seven-mission position map with three distance scales, a full-screen display, playback and shared target links. Separate estimated light travel and range rates from actual time-stamped DSN reports.
- Retrieve one fixed JPL Horizons target at a time with weekly date ranges, verify the origin, frame, units and epochs, and use a dated 75-day set if refresh fails. Suppress extrapolation beyond each set.
- All 134 Node tests and the Pages build passed. Chromium checks covered 320–1920 px, reduced motion, full screen, rotation, timeline controls and blocked feeds. Compare the preview and production trajectory sets and DSN reports. Use GitHub Revert on this merge to roll back.
- Confirmed the previous Earth release on production with USGS and Aqua imagery, including all three dated EONET fallbacks.

### Earth observations

- Add a dedicated globe, USGS earthquake snapshots, recorded EONET events and storm tracks, and a seven-day Aqua MODIS daytime cloud selector. Use the same optional layers on the dashboard and Satellites without requesting data until enabled.
- Validate coordinates, dates and sources in a fixed Cloudflare endpoint. Distinguish archived reports, data gaps and current satellite estimates.
- All 130 tests and the worker build passed. Verified real response fixtures, layer failure recovery controls, storm scrubbing and layouts from 320 to 1920 px in Chromium. USGS and clouds responded in preview. EONET timed out so the site now includes a clearly dated backup for those categories. Retest the fallback in preview and check production. Revert this PR to roll back.
- Verified the preceding Artemis release in preview and production, including rehearsal and split-screen controls with stubbed video.

### Artemis launch readiness

- Link the selectable SLS diagram to rehearsal milestones, distinguish pad and crew configurations and illustrate both docking tests, entry and parachute descent in a rotatable 3D sequence. These models explain the plan, not a real-time vehicle state.
- Add optional split-screen webcasts, a timestamped NASA log, explicit launch and practice hold guidance and a dismissible dashboard alert. Preserve current coverage as listings roll over.
- All 126 Node tests and the worker build passed. Tested 320–1920 px, full screen, configuration changes, scene playback, endpoint failures and two stubbed video frames in Chromium. Actual video availability and publisher permissions remain unverified. Check preview and production. Use Revert on the merged PR to roll back.

## 2026-12-31

### Dashboard activity ticker

- Replaced the second UTC clock beside Science operations with a ten-second activity rotation. Kept the navigation clock, device time, pause and wallboard controls. Link each item to its detail page, including the exact antenna when the contact is still available.
- Draw individual reported NASA DSN downlink rates on a logarithmic scale, clear expired rates and use the same nine-source status dialog for the header count. Distinguish reported and estimated ISS positions. Stop automatic rotation on hover, keyboard focus and reduced motion. Keep manual browsing available.
- Prioritize geomagnetic storms, imminent launches and the Artemis III launch room. Keep test coverage separate from launch. Carry recent Artemis status from the existing Launch Library snapshot across the transition into launch history, applying the history timestamp independently. A target passing cannot establish liftoff.
- All 124 Node tests and the Cloudflare worker build passed. Checked responsive layouts from 320 to 1874 pixels, manual and automatic rotation, wallboard, feed dialog, offline behavior, reduced motion, DSN link selection and a simulated Artemis hold in Chromium. Preview and production checks remain. Revert the merged PR to roll back. No new configuration, upstream polling or account required.
- Verified the preceding signal release in production. All 35 source pages matched and Lucy, Hope and Danuri returned current JPL estimates.

### Spacecraft light times

- Corrected a dashboard 400 response when NASA reports Lucy. Share the supported Horizons IDs between both antenna views and the fixed-target endpoint. Include Lucy, Hope and Danuri in the signal calculator. Keep contacts without a matched ephemeris visible without requesting an unrelated object.
- Verified all three target names and current one-way light times against JPL Horizons. DSN CAPS ID −176 resolves to a GRAIL stage in Horizons, and the CAPSTONE −1176 ephemeris has expired. Leave its estimate unavailable.
- All 118 tests and the worker build passed. Replayed NASA station XML in Chromium with fixture delays and checked mobile width, unsupported contacts and dashboard selection. Check the live function after deployment. Revert the merged PR to undo.
- Confirmed the preceding launch room release on all 35 production pages, including aligned Artemis navigation, NOAA and MET Norway data, countdown, full screen, fallback, diagrams, archive and outage cases. YouTube playback itself remains unverified.

### Artemis III launch room and navigation repair

- Added a full-screen launch room linked from Artemis, the dashboard, site search and navigation. Flight milestones, practice controls, NASA diagrams, crew profiles, dispatches and a separately labeled Artemis II instrument replay stay available alongside the player.
- Source video links from Launch Library 2 and open YouTube only on request. Request detailed Artemis listings, retain recent ground-test links for 24 hours and keep an active player through refreshes. Distinguish test coverage and tentative dates from a precise launch target. Only count to a fresh, precise Go target. NASA controls holds.
- Added a fixed NOAA weather endpoint for Kennedy and Cape Canaveral with validation and caching. Pair eight airfield readings with 24 hours of MET Norway forecasts. These data cannot determine launch clearance.
- Scoped the Artemis flight note rules to the content panels. They previously added a border and vertical spacing to the shared desktop dropdowns and mobile drawer.
- Verified the preceding observing release on all 34 production pages and confirmed refreshed public schedule feeds. All 117 Node tests and the Cloudflare worker build passed. Tested the Artemis header at 1874 px, mobile navigation, 320–1920 px layouts, full screen and fallback, timeline, replay, diagrams and the video frame with a stubbed player in Chromium. Production checks remain. The launch webcast and live Artemis III spacecraft telemetry are unconfirmed. Actual YouTube playback depends on the publisher. Revert the merged PR to roll back. No new credentials or migrations.

### Observing conditions

- Added an optional 48-hour forecast to the observing calendar, with dashboard and search links. Compare hourly cloud cover, temperature, wind and precipitation with ten-minute viewing criteria. The longest matching run can open a journal draft.
- Request a rounded 0.1° grid only on demand, use a fixed MET Norway endpoint with provider identification and expiry-aware caching, and credit the adapted data. Keep the seven-night sky plan usable independently of weather.
- Confirmed all 34 pages from the crew release in production and verified the dashboard, search, station diagrams and spacewalk profile links there. A delayed GitHub schedule caused old feed labels. Ran the existing refresh workflow and confirmed updated snapshots on the public data branch.
- All 111 Node tests and the worker build passed. Checked forecast selection, privacy, missing data, stale dates, the year boundary, example changes, journal drafting and offline behavior in Chromium or unit tests. Preview and production provider checks remain. Forecasts cannot guarantee visibility. Revert the merged GitHub PR to roll back. No new credentials or migrations.

### Crew directory, station modules and Expedition 75

- Replaced the static astronaut cards with 21 searchable biographies, an agency and mission filter, sortable career data, accessible profile dialogs and shareable two-person comparisons. Updated the histories of Fincke, Pettit, Kononenko and Whitson and separated completed flight totals from assignments. Linked dashboard crew records, station names and global search to the new views.
- Added selectable diagrams of 14 ISS and three Tiangong modules with launch years and functions. Match vehicles only to reported ports and keep uncertain assignments visible. Added a 2026 rotation summary and nine dated spacewalks from NASA with crew filtering and durations.
- Verified all 34 production pages for the Artemis replay release and played both trajectories. For this release, all 107 Node tests and the Pages worker build passed. Checked the 19 linked biography and mission sources. Chromium covered station and profile links, search, comparison persistence, keyboard dismissal, filters, failed and stale feeds and viewport widths from 320 px to 1440 px. Corrected the position of docking badges on narrow buttons.
- Remaining checks cover Cloudflare and production. Station diagrams show selected connections. Reports may lag real transfers, and biographical records are dated, with rounded mission lengths. Revert the merged PR in GitHub to roll back. No new configuration or migration.

### Artemis replay and globe rendering

- Added archived NASA/JPL flight paths for Artemis I and II, with a rotating overview and three lunar flyby close-ups. Link playback, a scrub chart, UTC and elapsed time, altitude, light time and fourteen milestones. Added shareable views and links from the dashboard, mission records, timeline, astronauts, search and navigation.
- Preserve one-minute positions near the bodies and on each side of the transition to ten-minute samples. Wait for complete texture loads to avoid caching black globes in the replay and Moon Explorer. Use the same guard in Orbit Lab.
- Confirmed the prior feed status deployment on all 33 production pages with nine current feeds at verification. For this release, all 100 Node tests and the Pages Functions build passed. Checked recorded extrema, flight boundaries, flyby projections and interpolation. Chromium covered views from 320 px to desktop, playback, units, URL restoration, profile and mission links, search, dashboard navigation and a blocked archive followed by a retry.
- Preview and production checks remain. Positions interpolate archived solutions, including predictions, and exclude launch and splashdown. Revert the merged pull request through GitHub to roll back. No new accounts, configuration or migrations.

### Dashboard feed status and recovery

- Added a Feeds button to the dashboard event log. It follows nine existing sources, separates modeled ISS positions from reports, shows UTC observation or collection times and age limits, filters out current feeds and follows the pause control.
- Shortened the cache lifetime for delayed launch snapshots. Recheck long-interval feeds within 15 minutes after a failure in a visible tab and resume overdue checks when returning. Reject expired and future records, preserve newer snapshots during outages and show UTC collection times across the site.
- Confirmed the Moon Explorer release on all 33 production pages and checked the orbital controls. The refreshed launch schedule has reached production. The time of a schedule check does not establish a launch date.
- Verified 91 Node tests and the Pages Functions build. Tested delayed, estimated and missing records, keyboard dismissal, filtering, pause and resume in Chromium from 320 px to desktop. Checked all 33 pages with recorded feeds and blocked requests on desktop and phone.
- Remaining checks cover the Cloudflare preview and production. Freshness depends on provider timestamps and the device clock. Revert the merged pull request through GitHub to roll back. No setup or migration required.

### Moon Explorer and Solar System distance scale

- Added orbital simulations for 21 moons around six planets, with adjustable viewing angles, true-size and marker modes, time controls, physical comparisons, contextual links and shareable settings. Integrated with global search, planets, the 3D Solar System, Artemis and Orbit Lab. Reused the two-body solver and orthographic texture projection.
- Added a proportional orbital distance setting, optional enlarged bodies, view links retaining scale choices and overlap checks for labels in the Solar System. Updated the camera before projecting labels.
- Confirmed all 32 pages of the news release in production, including archived Artemis coverage, reading list, incoming updates and the daily picture on both pages. The launch snapshot was over two hours old. Ran the existing public workflow, verified fresh records on the data branch and retained stale labels during edge cache propagation.
- Verified 84 tests, including orbit closure, the path at 25 positions on every orbit, light time, gravitational speeds and opposite orbital directions for Triton and Proteus. Compiled the worker and tested all 21 profiles, playback, sharing, search, Orbit Lab integration, proportional spacing and mobile selection in Chromium.
- Remaining checks cover Cloudflare preview and production. The viewer uses a simplified shared plane and illustrative phases. Use Horizons for observation planning. Revert the merged PR and merge the revert through GitHub to roll back. No setup or migration required.

### News archive and dashboard topic selection

- Combined NASA, ESA and Spaceflight News API stories with UTC date browsing, publisher and topic filters, search, source status and a local reading list. Replaced fixed trending topics and substring checks that treated “mission” as an ISS story. Kept the picture of the day, ISS images and original publisher links.
- Added Artemis launch and splashdown coverage, recent timeline links and a dashboard topic menu. Offer incoming headlines explicitly to keep the list stable. Check the date archive against UTC day boundaries and show cached source ages on outages.
- Verified the previous satellite release on all 32 production pages after propagation, including pass playback, journal transfer, UTC lists and rover fallback. All 79 Node tests and the Pages Functions build passed for this release. Local Chromium checks covered seven source feeds, filters, saved story persistence, April 1 launch coverage, interrupted requests, blocked feeds, small screens, incoming stories and navigation from Artemis, the dashboard and the timeline.
- The preview passed the reading list, archive and dashboard checks. A missing daily image led to a NASA Science fallback when the keyed endpoint is unavailable. Verified the parser on the December 31 page, including date and credit. All 80 tests and the worker build passed. Remaining checks cover the updated Cloudflare build and production. Archive coverage varies by publisher and date. Saving keeps stories in this browser. Revert the merged PR in GitHub and merge the revert PR to roll back. No new account, configuration or migration required.

### Satellite pass planner, spacecraft profiles and observing fixes

- Replaced the short pass list with a sky chart, time scrubber, replay, peak and lighting filters, seven example cities, calendar export and an optional journal draft. Added links from the dashboard, Night Sky and Observing Calendar. Unified those three visible-pass lists on UTC, including ongoing passes and short durations. Corrected the N2YO minimum-visibility parameter name while accepting older links.
- Rebuilt the spacecraft directory with 17 searchable mission profiles, sources and JPL signal estimates on demand. Removed static operational counts and obsolete Voyager figures. Separated the Mars camera controls from the story anchors and fixed the Perseverance outage fallback showing Curiosity.
- Verified the preceding dashboard release on all 32 production pages and exercised the live monitors, charts and CSV. All 75 Node tests and the Pages worker build passed. Chromium checked pass filters, playback, dated downloads, unsaved and saved journal entries, a high-latitude gap, a stale orbit, saved and example locations, Voyager details, responsive widths and rover links. A Hawaii browser with a Norwegian observer showed consistent UTC passes. Checked mission source links and replaced the retired Galileo URL.
- The first preview caught a playback race on busy displays. Playback now starts from the first animation frame timestamp. The preview also verified the UTC lists and rover fallback. Remaining checks cover the revised deployment. Pass windows use a cylindrical shadow and geometric elevations. Clouds, terrain and object brightness can prevent sightings. Revert the merged GitHub PR and merge the revert to roll back. No new keys, migrations or setup.

### Dashboard monitors and Space Weather

- Added four optional monitors with nine choices, including NASA Artemis III updates, JPL signal travel times and user-selected journal or launch reminders. Enabled site search on the dashboard. Fixed inconsistent flyby times, unknown launch dates, missing ISS telemetry during feed failures and stale mission descriptions.
- Added a NOAA Space Weather page with scales, effects, outlook, three-hour Kp history, linked solar wind charts, CSV and searchable bulletins. Fixed storm banners that persisted after reports expired, inconsistent Kp rounding and search dismissal.
- Verified the previous Orbit Lab release in production. All 69 tests and the Pages Functions build passed. Checked all 32 pages at desktop and phone widths in Chromium with feeds blocked and replayed. Exercised monitor persistence, pause, simulated storms, ISS fallback, linked approach times, chart scrubbing, CSV, bulletin filtering and a partial instrument outage.
- Remaining checks cover Cloudflare deployment and external feed availability. Forecasts and modeled orbits are estimates. Revert the merged pull request via GitHub and merge the revert PR to roll back. No credentials or migration required.

### Orbit Lab and planet comparisons

- Added an animated two-body orbit model for the eight planets and the Moon. Kepler motion, a speed chart, altitude, gravity, time controls and shareable settings use JPL mean radii and gravitational parameters. The Artemis III examples model parked and staging orbits using NASA’s published altitudes. They omit maneuvers and rendezvous.
- Replaced arbitrary planet icon sizes with mean-diameter scaling, added comparison modes, distinguished sidereal rotation from solar days and corrected mixed radius conventions. Connected the lab to planet profiles, Artemis, Satellites and non-dashboard search. Set search assets to revalidate to reduce the chance of stale results after a release.
- Verified the Starship and timeline production release, including the flight search link on a second run. The Starship schedule returned four entries flagged as last available. All 61 Node tests passed, including orbital energy, angular momentum, repeated periods, extremes and invalid inputs. Compiled the Pages worker and checked the sitemap against all 31 page routes. Chromium checks covered those routes at desktop and phone widths with blocked and replayed feeds. Exercised all eight example orbits, playback, reduced motion, input validation, sharing via the URL, proportional disk sizing, the Artemis round trip and search locally.
- Remaining checks cover the Cloudflare deployment. The model excludes atmosphere, terrain, other bodies and maneuvers. Revert the merged GitHub pull request and merge the resulting PR to roll back. No setup or schema changes.

### Starship flight records and timeline navigation

- Replaced the stale Flight 12 target and grouped flights with individual Launch Library records through Flight 16. Show separate ship and booster outcomes, launch intervals, orbital identifiers, hardware reuse and a shareable comparison. Keep future launches in a separate live schedule. Added Artemis III docking context and removed the outdated claim that Starship was the only lunar lander under development.
- Connected Artemis, Rockets, search and the historical timeline. Added six dated records including the Artemis II flyby and Artemis III rollout. The scrubber selects the nearest matching event. Added keyboard controls, date search, filtered navigation and links that restore the selected event.
- Confirmed the observing and flyby tools on missionctrl.no, including saved-site journal actions and the production ISS pass endpoint. Passed 57 Node tests and compiled the Pages worker. Checked 30 routes with feeds blocked and replayed in Chromium. Exercised comparison, reloading selected flights, filter changes, timeline controls, search and cross-links at phone and desktop widths.
- This flight archive uses a dated December 30 snapshot. Future flight summaries require editorial updates. Verify the deployed routes and upcoming schedule after publication. Roll back with Revert on the merged GitHub PR and merge the resulting PR. No configuration changes.

## 2026-12-30

### Observing Calendar and near-Earth encounters

- Added seven-day elevation and darkness estimates for a saved location or one of five examples. Select a window, ISS pass, planet pairing, eclipse or local meteor prediction to draft a journal entry. Local-only records support editing, search, outcome filters, export and duplicate-safe import. No dashboard UI changes.
- Added a seven-day JPL distance chart with lunar-distance filters, sorting, uncertainty ranges and individual object links. Show the time scale and account for the current TDB to UTC offset. The published snapshot is limited to 30 objects inside 0.05 AU and can be shorter than a full week between updates.
- Confirmed production Atlas, rocket and launch interactions. Passed 54 Node tests and compiled Pages Functions. Audited 30 pages at desktop and phone widths with blocked and recorded feeds. Tested all nine observing targets, saved and example locations, opening meteor and eclipse events, journal editing, importing invalid and duplicate backups and reloading selected flybys. Live endpoint checks remain after publication.
- Use Revert on the merged GitHub pull request and merge the resulting PR to roll back. Journal data stays in browser storage and can be restored from JSON when the feature is available.

### Moon and Mars Atlas, launch map and vehicle comparison

- Added a globe with Apollo and Mars landing coordinates, a lunar south pole reference, surface distance measurements and dated JPL tracks for Curiosity and Perseverance. Linked rover sols to images, weather and the local route plot. Sol indexing is approximate. The source and regeneration procedure are in atlas/README.md.
- Added launch location and provider filters, local watchlists with reported schedule changes, three clock options, georeferenced site counts and tentative iCalendar downloads. Corrected the rocket operator filters and added a two-vehicle comparison with deep links.
- Verified the previous search, signal and orbit release on missionctrl.no. Passed 48 Node tests. Checked the atlas and launch views in Chromium, including touch-width layouts, landing coordinates, a track-to-weather lookup, map filters, saved records across reloads, a simulated delay and calendar export. All 20 launches in the retrieved schedule had matching coordinates. Future listings may lack locations.
- The atlas is a dated archive and the calendar export is a snapshot. Deployed links and availability remain to be checked after publication. Use Revert on the merged GitHub pull request and merge the resulting PR to roll back. No site configuration or migrations are required.

### Search, Deep Space Network, Artemis crews and Solar System

- Added search, opt-in recent views and local favorites outside the dashboard. Added profile links for planets, agencies, astronauts, rockets and missions. Search uses the saved exoplanet snapshot and the profile index generated by scripts/search-index.mjs.
- Added a Deep Space Network page with antenna pointing, station and signal filters, a contact log, and JPL Horizons travel times. Included SOHO, Roman, SWFO and ESCAPADE Blue after confirming their identifiers with Horizons. The Mars option explicitly uses the planet center because the published Perseverance trajectory stops in February 2026.
- Added the assigned Artemis III crew and mission profile, connected astronauts with their tours, and corrected conflicting Artemis records on Missions, Timeline, This Day and Astronauts. Checked NASA and ESA bios and the December 2026 JPL satellite discovery table.
- Fixed extra rotations applied to planet positions and circular paths that disagreed with the plotted orbits. Added date selection, UTC, tracking, planet textures, shared views and distance and signal calculations. The two-argument orbit calculation used by other pages is unchanged.
- Confirmed the prior science release on missionctrl.no. Passed 42 Node tests and the worker build. Audited 29 routes with blocked and recorded feeds in Chromium. Tested search, profiles and favorites, DSN filters and station layouts from 320 to 1920 pixels, and Solar System tracking, sharing and time controls. Remaining checks cover the deployed pages and live feeds. JPL data may have gaps.
- Use Revert on the merged GitHub pull request and merge the resulting PR to roll back. No configuration changes are required. Saved views remain local to the browser.

### Artemis and planetary science

- Added Artemis I–V walkthroughs, NASA reports, crew and hardware references. Applied NASA’s corrected total distance for Artemis II. Marked future operations as targets.
- Connected the rover gallery and weather charts by Curiosity sol. Added search, playback, zoom and comparison to the imagery. Replaced the sample exoplanets with the NASA composite catalog, comparison tools, system schematics and a transit simulator. Bundled dated fallback tables for interrupted feeds.
- Removed the automatic location prompt outside the dashboard, corrected the sitemap and mobile eclipse layout, and served Three.js locally with a no-WebGL fallback. Added the site roadmap and source notes.
- Passed 38 Node tests and compiled the Cloudflare worker. Checked all 28 routes at 1280 and 360 pixels with blocked and replayed feeds. Exercised the four upgraded pages in Chromium and checked the Solar System with WebGL both enabled and disabled. Deployment checks and ongoing upstream availability remain to be verified.
- To roll back, use Revert on the merged pull request and merge the resulting PR. No settings, database or credential changes are needed.

### Earth layers, Solar Observatory and local observing tools

- Added seven independent 3D Earth layers and north/south camera shortcuts on Dashboard and Satellites. Kept the optional location prompt out of the way on these routes so the global views work without setup. Projected the OVATION forecast onto Earth and kept the timestamped solar coronagraph in a separate inset. Allowed image loads only from the additional NOAA host.
- Added a Solar Observatory page with six image channels, comparison, replay, flare navigation and a GOES X-ray plot. Linked the page from navigation and space weather. Corrected flare reporting to use NOAA’s peak class.
- Replaced the schematic Aurora oval with northern and southern NOAA replays and corrected the Kp interval and solar wind selection. Added a shared night planner and 24-hour sky preview. Replaced the forced ISS marker with observer-relative SGP4 geometry.
- Passed 29 Node tests. Checked Chromium at widths from 320 to 1440 pixels using captured feeds, toggled Earth layers and both map modes, and checked the planner, image playback and flare jumps. Loaded live NOAA imagery and measurements locally. Hosted verification remains for the combination of Pages orbital feeds, the image policy and the new routes.
- To roll back, choose Revert on the merged GitHub pull request and merge the resulting pull request. No configuration or storage migration is required.

### Globe, deep-space communications and wallboards

- Added a rotatable 3D Earth with six selectable spacecraft from the existing orbital feed. Kept the 2D ISS forecast and optional aurora layer. Added local, attributed day and night textures so the viewer needs no third-party renderer.
- Connected NASA DSN active signals and supported JPL one-way light-time estimates through a keyless Pages Function. Added a timestamped event log with source filters, freshness checks and bounded session storage in memory.
- Added three editable, browser-local wallboard profiles so independent tabs can show different spacecraft and side panels without accounts or configuration.
- Passed 23 Node tests and compiled the Cloudflare worker. Used Chromium with captured feeds to check all targets, map switching, rotation, zoom, pause, antenna selection, filters, outage behavior and saved layouts in a second tab. Checked 320–1440 px dashboards and all three default wallboards through 1920 × 1080.
- Verify live NASA and JPL requests and deployed assets after deployment. To roll back, use GitHub Revert on the merged PR. The unused local profiles can remain in the browser.

### ISS map cache compatibility

- Verified the three map assets from #29 in production. During propagation the new tracker briefly loaded alongside the old orbit module. Its shorter sample array could break drawing, and browsers can cache the files for four hours.
- Versioned both module URLs and the shared map stylesheet together on the dashboard and Satellites. Ran 16 Node tests and checked both pages in Chromium. Verify the versioned assets on the live routes after deployment. Revert this pull request through GitHub to restore the original URLs.

### ISS ground track

- Marked the past 15 minutes with a dashed trail and the next 90 minutes with arrows and a gold endpoint. The map now distinguishes the current position from a slider prediction. Earth rotates beneath the orbit, so the forecast ends away from the starting point.
- Moved time labels clear of the route. At 19:17:02 UTC the +30m label obscured the line at the right edge. Replayed that timestamp and verified visible track pixels on both edges.
- Passed 16 Node tests including a regression for the forecast and date-line crossing. Checked the dashboard and Satellites in Chromium with captured and unavailable feeds, mobile through wallboard sizes, the slider, pause and reduced motion. Production assets remain to be checked after deployment. To roll back, revert the merged pull request through GitHub.

### Visible ISS passes

- Production verification of #27 confirmed the dashboard deployment and the initial meteor calendar publication. The N2YO response for Stavanger reported zero visible passes and omitted its list, which the dashboard interpreted as an outage.
- Added an empty list at the Pages Function only for an explicit zero count. Preserved actual errors and nonempty predictions. Ran the 15 Node tests and compiled the worker. Recheck the zero-pass response after deployment. Revert this pull request through GitHub to roll back.

### Science operations dashboard

- Put the Earth map, UTC clock, ISS report, space-weather charts and launch countdown at the top so the dashboard can double as a wallboard. Added pause, reduced motion, a 90-minute ISS forecast, day/night shading and an optional timestamped NOAA aurora layer. Reused the map on Satellites and distinguished SGP4 estimates from provider reports.
- Added rover image browsing, exoplanet discoveries and NASA Science and ESA headlines. Handled the adjacent namespace declarations in NASA Science RSS and corrected the ordering of NOAA wind observations.
- Replaced the fixed meteor guide with nine annual IMO forecasts and local observing windows on the dashboard and Observing Calendar. Added a twice-monthly data workflow, bundled 2026 and 2027 tables, and worldwide eclipse listings for observers without a location.
- Ran 14 Node tests, compiled the Pages Functions worker with Wrangler and regenerated both tables from the IMO PDFs. Checked Chromium from 320 to 1440 pixels wide and wallboards through 1920 × 1080 with captured feeds, delayed and blocked requests, location changes, photo controls, pause, reduced motion, layer toggles, the orbit slider and launch window rollover. Also checked Satellites, Observing Calendar, Mars Rovers and Agencies.
- Production checks remain for Cloudflare routes, the N2YO binding and GitHub Actions publication to `data/meteors`. To roll back, revert the merged feature pull request through GitHub. The standalone data branch can remain in place.

## 2026-12-01

### Page layout refresh

- Brought back a quieter charcoal palette across the dashboard, catalogs, and observing tools. Unified page spacing and headings and kept the existing top bar.
- Streamlined the dashboard briefing, avoided repeating the same launch in two cards, and served the archive photo from the site. Repaired the rocket comparison bars, improved narrow-screen layouts, and made long feed lists expandable.
- Checked all 28 routes at desktop and mobile widths in Chromium, using captured source responses for feed checks. Ran the seven data regression tests. Revert the merged PR through GitHub to roll back.

## 2026-11-29

### Always-available dashboard lead

- Added a lead card that prioritizes a nearby visible ISS pass, a timed launch, or a published milestone. It falls back to a clearly labeled Mars archive story with a bundled NASA/JPL-Caltech image.
- Kept location selection optional on the dashboard. Checked desktop and mobile fallback behavior with location unset and feeds blocked, along with feature priority, location changes, and expiration. Revert the merged PR through GitHub to roll back.

### Observing and spaceflight explorer pages

- Added Observing Calendar, Space Stations, Launch Replay, Near-Earth Objects, and Moon Planner. Reused the existing grouped navigation, data routes, location setting, and astronomy calculations.
- Added station and docking data to the hourly Launch Library snapshot and requested detailed historical launch records for replay links. Incomplete docking lists and unavailable data are labeled.
- Verified five pages at desktop and mobile widths in Chromium with real provider responses, plus seven regression tests. Production verification is pending. Revert the merged PR through GitHub to roll back.

### Grouped desktop navigation

- Restored the desktop top bar with four direct links and six topic menus. Smaller screens use the categorized drawer with the same destinations.
- Verified active-page styling, keyboard dismissal and menu layout at seven widths in Chromium. Revert the merged PR through GitHub to roll back.

### Categorized navigation sidebar

- Replaced the top link grid with a left-hand sidebar and six collapsible categories. The category for the current page opens automatically and highlights the current page. Mars Rovers stays pinned in the top bar.
- Verified all 22 links, accordion behavior, and keyboard dismissal in Chromium across desktop, short landscape, and mobile layouts. Production verification is pending. Revert the merged PR through GitHub to roll back.

### Responsive top menu

- Switch the shared navigation to a scrollable dropdown when the row runs out of space. Keep Mars Rovers pinned, preserve the current-page indicator, and return keyboard focus to the menu button on Escape.
- Verified the menu in Chromium at nine viewport sizes, including short landscape windows and widths from 280 to 2560 pixels. Production verification is pending. Revert the merged PR through GitHub to roll back.

### Production feed snapshots

- Added hourly Launch Library 2 snapshots after production feed requests returned 502. Switched the JPL News slot to official NASA Science RSS after JPL blocked both production and the scheduled runner. Scheduled refreshes retain the last successful value and honor provider throttling.
- Verified the adapter tests and JPL RSS parsing locally. Production snapshot checks follow deployment. Revert this PR through GitHub to roll back.

### Cloudflare Pages snapshot compatibility

- Read the bundled small-body seed through the Pages asset binding to avoid JSON import syntax in the Functions build. The scheduled data branch remains the source of refreshed snapshots.

### Automated observations and spaceflight data

- Added keyless crew and station feeds, shared launch schedules, measured Curiosity weather, comet and asteroid data, satellite elements and pass predictions, exoplanet statistics, eclipse catalogs, meteor calendars, NOAA alerts, official agency RSS, and NASA photo records.
- Replaced generated Mars weather, random Moon times, synthetic reentry forecasts, stale live roster entries, and the Aurora page’s misidentified forecast. Added approximate JPL planetary positions and shared local observing calculations.
- Added cache-backed snapshots and provider rate-limit handling. JPL small-body snapshots refresh sequentially on a separate GitHub data branch, keeping JPL API calls outside the website.
- Verified source payloads, a Horizons reference position, and Chromium rendering with real-source data. The checked local worker could not reach some upstreams directly. Production egress, the scheduled workflow, and cache behavior still need deployment verification. Revert the merged PR through GitHub to roll back.

### Next moonrise in the Night Sky panel

- Added the estimated time and compass direction of the next moonrise when the Moon is below the horizon. Both dashboard panels use the same calculation.
- Verified the above- and below-horizon views in Chromium and checked that the Stavanger estimate crosses the model's horizon. Production verification is pending. Revert the merged PR through GitHub to roll back.

### Moon reference for the dashboard Night Sky

- Highlighted the Moon and added directions for finding stars and planets from it. The panel gives compass directions and altitude when the Moon is below the horizon.
- Verified both Moon states, left and right turns across north, and chart interactions in Chromium at desktop and mobile sizes. Production verification is pending. Revert the merged PR through GitHub to roll back.

### Dashboard Night Sky colors

- Matched the Night Sky surfaces, borders, and controls to the dashboard's charcoal palette. Kept the chart guides readable and the object colors distinct.
- Verified the card background, responsive layouts, and object interactions in Chromium. Production verification is pending. Revert the merged PR through GitHub to roll back.

### Dashboard Night Sky layout

- Enlarged the sky chart, improved compass and marker contrast, and added a list of visible objects with altitude and direction. The list opens the same object details as the chart and stacks below it on smaller screens.
- Verified the desktop and mobile layouts in Chromium with Stavanger selected. Checked hover, object details, and keyboard focus during chart refreshes. Production verification is pending. Revert the merged PR through GitHub to roll back.

### Timeline, Sky, and news fixes

- Fixed Timeline syntax, made its era ranges continuous so Apollo 11 appears, and kept event dates consistent across time zones.
- Showed an unavailable state when the Sky ISS pass request fails and when NASA’s Picture of the Day cannot load. The dashboard and News now share the APOD renderer.
- Cleared the featured News card for empty filters, preserved filters across refreshes, and fixed pagination. News and APOD render feed text as text and use validated links.
- Verified JavaScript syntax and exercised era coverage, API failure states, APOD image and video cards, and News filtering and pagination with local fixtures. Production verification is pending. Revert the merged PR through GitHub to roll back.

## 2026-11-25

### Mars Rovers navigation and shared styles

- Pinned Mars Rovers in the top bar outside the scrolling links and mobile menu. Updated the shared script URL on all pages so browsers fetch the same navigation.
- Moved the common Mars Weather and Mars Rovers page styles into one stylesheet. Rover research uses a single list panel, and the raw image cards give photos more vertical space.
- Checked shared navigation markup, the script version on all pages, stylesheet reuse, and the rover feed containers. Live browser verification is pending. Revert the merged PR through GitHub to roll back.

### Mars Rovers layout

- Matched Mars Rovers to the Mars Weather and Missions page width, typography, section headings, and card surfaces. Featured stories use two columns on desktop, live grids use three, and all cards stack on phones.
- Checked the heading hierarchy, feed containers, links, and responsive CSS against the existing page styles. Visual browser verification is pending. Use GitHub’s **Revert** action on the merged layout PR to roll back.

### Automatic mission and rover updates

- Fixed two issues found in production. Curiosity now uses NASA’s raw image listing, and the browser requests Launch Library 2 events directly with a 15-minute session cache after the Cloudflare request returned a gateway error. Photojournal cards also use lead images embedded in NASA’s RSS articles. Checked the upstream response shapes and CORS headers. Final deployment verification is pending.

- Connected the Mission Watchlist and dashboard to public Launch Library 2 events, including published webcasts and date precision. Connected Mars Rovers to NASA research updates, Photojournal releases, and raw image feeds, with newer rover photos eligible for the dashboard.
- Added a cached Cloudflare Pages Function to refresh public feeds without new keys. Visible pages refresh every 15 minutes and keep the last successful results during feed failures. Featured editorial stories remain available as fallbacks.
- Verified JavaScript syntax and tested route selection, caching headers, malformed responses, event dates and webcasts, rover metadata, failure retention, and hidden-tab behavior with fixtures. Live upstream payloads, deployment, and browser layout still need verification.
- Close the automation PR before merge or use GitHub’s **Revert** action after merge.

### Mission Watchlist and Mars Rovers

- Added a watchlist for Moon and Mars, deep space, commercial spaceflight, and space telescope milestones. The dashboard highlights the next dated event, with a webcast when published. Passed windows await an official update.
- Added Curiosity and Perseverance photos with camera, capture date, sol, and credit, plus dated research summaries and links to NASA originals, raw galleries, and mission updates. Added a dashboard photo and cross-links with Mars Weather so visitors can follow rover science.
- Updated Ingenuity descriptions to reflect the end of its 72-flight mission. Added Mars Rovers to shared navigation and the sitemap.
- Verified JavaScript syntax, milestone selection and expiry, rover captions and dashboard links, and both NASA image URLs. Browser and production checks are pending. Close the PR before merge or use the GitHub **Revert** action after merge.

### Artemis

- Versioned the navigation script on the dashboard, Missions, and Artemis so visitors get the new Artemis tab even if their browser cached the previous menu. Added a revalidation policy for the shared script.

- Added a dedicated Artemis tab and sitemap entry. The page compares Artemis I–V, documents completed-flight measurements and crews, and separates NASA's future targets from confirmed results.
- Added mission milestones, published Artemis III docking and orbit figures, lunar landing plans, vehicle specifications, and primary-source links so readers can check the figures and follow changes to the campaign.
- Checked navigation, page anchors, and the static route. Live deployment verification is pending.

### Today in Space

- Moved the latest headlines, next launch, and Tonight near you to the top of the dashboard so visitors can see the daily briefing before the detailed telemetry. The launch card shows a UTC launch window and a webcast link when the feed provides them.
- Checked dashboard script syntax and briefing card rendering. Production verification is pending.

### ISS live camera

- Configured the ISS camera to load with the dashboard and autoplay muted so visitors can start watching without pressing Play, subject to their browser's autoplay settings.

- Replaced the private YouTube video with the public feed embedded on NASA's ISS Earth-viewing page. Added links to NASA's camera page and station views playlist so viewers can try the official sources if the dashboard player is unavailable.
- Removed the crew-schedule playback claim because the feed comes from an external camera. Verified NASA's embed source and confirmed that YouTube identifies the replacement as NASA's public stream.

### Tonight near you

- Added a location-based dashboard panel that combines planets above the horizon during darkness, the next moonrise in the coming 24 hours, the next predicted visible ISS pass, and an aurora estimate based on the latest valid Kp reading. It brings observing conditions together without adding a provider or requiring a new API key.
- Updated the dashboard's astronomical calculations to support times other than the present, and reused the ISS pass request for the panel and the existing pass list. Times in the new panel are shown in UTC.
- Verified the dashboard script parses and tested the panel with fixed dates, locations, and mocked ISS responses. Production verification is pending.

### Dashboard feeds

- Updated the dashboard ISS tracker to use the public Where the ISS at? feed with N2YO as a fallback. It shows measured values when available and labels retained coordinates as last known.
- Updated launch countdowns to respect the provider’s status and time precision. An expired target time now shows “Awaiting update” until the provider confirms liftoff.
- Replaced placeholder space-weather measurements with NOAA observations and timestamps. Local aurora visibility is labeled as an estimate.
- Replaced hard-coded news with direct article links from the existing feed. Failed refreshes retain the last successful results for the open session.
- Paused dashboard feed polling in hidden tabs to reduce unnecessary requests.
- Added a README explaining the project, how to preview it locally, which feeds require server-side keys, and how to roll back a release.

Verified JavaScript syntax and exercised successful, invalid, and failed responses with mocked data. Live deployment verification is pending.

### Rollback

If the update has been merged, use GitHub’s **Revert** action on the merged pull request and merge the resulting revert pull request. This records the rollback in the commit history. If the update is still under review, close the pull request to keep it off the default branch.
