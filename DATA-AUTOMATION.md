# MissionCtrl data automation

The dashboard distinguishes observations, published schedules, catalog records, and calculated estimates. Intervals below are minimum checks while a page is visible. A source timestamp describes the observation or forecast. “Checked” describes a successful fetch, which can still return historical observations.

## Shared feeds and new integrations

| Feed and pages | Publisher and behavior | Browser refresh / edge freshness |
| --- | --- | --- |
| Crew on Dashboard and Astronauts | [Launch Library 2](https://thespacedevs.com/llapi) active astronauts joined by ID to ISS and Tiangong expedition records. Filters non-human and deceased records. Other crew remain listed when the source lacks a station assignment. | 30 min / 3 h |
| Station schedule and Mission Watchlist on Dashboard and Missions | Launch Library 2 future events, station membership, date precision, and webcasts when available. Covers published station activities within the source window. | 30 min / 3 h |
| Dashboard, Launches, Rockets | Shared Launch Library 2 upcoming schedule with provider, pad, vehicle, window, and published status. Expired targets do not establish launch success. Webcasts appear when supplied by the catalog. | 15 min on Dashboard and Launches; 60 min on Rockets / 1 h |
| Artemis and Starship | Program-specific Launch Library 2 schedules alongside selected flight and vehicle profiles. | 60 min / 3 h |
| Timeline | Recent Launch Library 2 launch records with their published status. Curated historical milestones remain searchable. | 3 h / 3 h |
| Reentry | Launch Library 2 published spacecraft release and reentry events alongside historical examples and [ESA’s debris statistics](https://www.esa.int/Space_Safety/Space_Debris/Space_debris_by_the_numbers). | 3 h / 3 h |
| Mars Weather | [NASA Curiosity REMS](https://mars.nasa.gov/msl/weather/) observed daily temperature extrema, pressure, and wind. Missing fields show as unavailable. Latest and previous sols show their observation dates. | 6 h / 6 h |
| Dashboard Earth close approaches | [NASA/JPL CNEOS CAD](https://ssd-api.jpl.nasa.gov/doc/cad.html), the next seven days within 0.05 AU. Reports nominal distance, velocity and timing uncertainty. | 30 min / 1 h |
| Comets | [NASA/JPL SBDB](https://ssd-api.jpl.nasa.gov/doc/sbdb_query.html) recently determined orbital solutions. Approximates directions after dark for supported objects near the solution epoch and perihelion. | Catalog daily; local estimates every 15 min and on location change / 24 h |
| Dashboard and Satellites | [CelesTrak GP](https://celestrak.org/NORAD/elements/) elements for stations and selected visual satellites including Hubble when listed. [MIT-licensed satellite.js 6.0.1](https://www.npmjs.com/package/satellite.js/v/6.0.1) supplies local SGP4 geometric pass estimates. Rejects orbital epochs older than three days. | 3 h and on location or satellite change / 3 h |
| Dashboard and Exoplanets | [NASA Exoplanet Archive TAP](https://exoplanetarchive.ipac.caltech.edu/docs/TAP/usingTAP.html) confirmed planet count and a sample of discoveries from this and last year, sorted by discovery year. | 24 h / 24 h |
| History | [NASA/JPL CNEOS](https://ssd-api.jpl.nasa.gov/doc/fireball.html) recent atmospheric fireball reports, locations and estimated energy when published. | 6 h / 6 h |
| Eclipses | [NASA solar](https://eclipse.gsfc.nasa.gov/SEcat5/SE2001-2100.html) and [lunar](https://eclipse.gsfc.nasa.gov/LEcat5/LE2001-2100.html) catalogs, next global maximum and NASA visibility maps. | 24 h / 24 h |
| Full Sky meteor calendars | [International Meteor Organization](https://www.imo.net/) current and next-year PDF links, checked before listing. | 24 h / 24 h |
| Aurora alerts | [NOAA SWPC](https://www.swpc.noaa.gov/products/alerts-watches-and-warnings) latest published watches, warnings and alert issue times. | 15 min / 15 min |
| Dashboard, News and Agencies | [NASA](https://www.nasa.gov/rss-feeds/), [NASA Science](https://science.nasa.gov/feed/), and [ESA](https://www.esa.int/rssfeed/TopNews) RSS headlines and publication dates. | 60 min / 60 min |
| News photography | [NASA Image and Video Library](https://images.nasa.gov/) sample of ISS photo records with original catalog links, creation dates, and credit when supplied. | 24 h / 24 h |

The feed adapters use public metadata and link to publisher records. NASA and NOAA observations retain attribution. The vendored orbit library ships with its license. Publisher availability, attribution and acceptable-use terms still apply. Launch Library 2 returned HTTP 429 and a retry interval in source testing. The [JPL API policy](https://ssd-api.jpl.nasa.gov/) prohibits embedding these APIs and asks clients to send one request at a time. A single GitHub Actions job downloads the three datasets sequentially every six hours. It publishes normalized records with individual timestamps to a dedicated data branch; page requests read the snapshot and never call JPL. A bundled seed covers the initial release. Failed downloads retain the previous record, marked stale after 12 hours and expired after seven days.

Launch Library 2 uses hourly snapshots on a dedicated GitHub data branch because request-time upstream access failed in production. The website labels snapshots older than two hours as last available and expires them after seven days. The small-body download remains on its six-hour schedule.

Successful payloads are cached at the Cloudflare edge for up to seven days, with revalidation on the listed schedule. Rate-limit responses defer subsequent attempts for the affected feed. A browser can keep a last-known snapshot for seven days, labeled on failure. A new browser may show an unavailable state when it has no snapshot. Edge caches are best-effort and can differ by data center. The site uses the existing Pages infrastructure and no KV, database, subscriptions or added credentials.

## Science operations console

- The globe uses the existing CelesTrak feed for ISS, Tiangong (Tianhe), Hubble, Terra, Aqua and Envisat when present. It projects the interpolated ground coordinates with altitude above a 6,371 km sphere, hiding positions behind Earth. The speed is inertial. The orbit and day/night lighting are estimates. The backdrop stars are decorative.
- Earth day and night maps are the unmodified [Solar System Scope 2K textures](https://www.solarsystemscope.com/textures/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The renderer blends them at the current solar terminator.
- The Pages Function at `/dsn` retrieves [NASA DSN Now](https://eyes.nasa.gov/dsn/data/dsn.xml) as plain text with a 30-second upstream cache. The visible dashboard checks every 90 seconds, its wallboard every 45 seconds and the dedicated network page every 30 seconds. The browser groups active up/down signals by complex, antenna and spacecraft and sums reported downlink bitrates. Failed requests and samples over three minutes old are marked last known. Changes reflect sampled states, not exact acquisition times.
- For the selected link, `/dsn?id=…` accepts only allowlisted JPL spacecraft IDs. [Horizons](https://ssd.jpl.nasa.gov/horizons/) observer quantity 21 gives one-way light time to Earth's center in minutes. Interpolate between hourly values and display the estimate in seconds or minutes. This excludes station offsets and processing delays. Unsupported or missing results show a dash.
- The event log holds the last 100 distinct reports in tab memory. It records DSN snapshots and changes, current ISS positions, NOAA wind/Kp observations and launch schedule reports. The browser stores three display profiles locally. No new credentials, account or database are needed.

- The dashboard and Satellites share the same map. [Natural Earth land](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/) is public domain, projected at a hundredth of a degree in the bundled SVG. Day and night use the geometric solar horizon at the selected time.
- The map uses ISS orbital elements from the existing CelesTrak feed. Satellite.js samples SGP4 positions every minute for 90 minutes. The moving marker interpolates between samples and respects reduced motion. The trajectory refreshes with each position check. Elements older than 72 hours suppress the forecast. The separate telemetry card retains the timestamp of the last report and flags a failed refresh or a report older than 90 seconds.
- [NOAA OVATION](https://services.swpc.noaa.gov/json/ovation_aurora_latest.json) loads on demand, then every five minutes while enabled. The overlay shows grid values of 6 or higher and retains the NOAA forecast time during orbit playback. Forecasts more than 15 minutes past their target time or based on observations over 90 minutes old are suppressed. Activity alone cannot establish visibility.
- Active NOAA wind samples are sorted by observation time. The console checks wind and Kp every minute. The wind chart covers the hour ending at the newest sample and breaks at gaps over two minutes. The Kp panel shows 24 recent one-minute estimates. Readings over 15 minutes old are labeled as last available.
- The rover gallery uses up to three recent frames per rover, ordered by capture date where available. An archive frame remains available on failure. Photos and agency stories stay in place during refreshes. The exoplanet sample is ordered by discovery year, then name.
- The observation queue shows NASA global eclipse dates until the user picks a location. Local dark hours use solar altitude below −6°. N2YO visible passes are checked at location selection and every 30 minutes while visible. Times are in UTC.

### Solar Observatory and night planner

- [NOAA SWPC](https://services.swpc.noaa.gov/) animation manifests supply SUVI 171, 195 and 304 Å composites, SOHO LASCO C2 images and northern and southern OVATION forecasts. Selected frames load on demand. Latest mode refreshes every five minutes. Playback samples long intervals to limit downloads, while manual selection can access each available image. Comparisons require a pair within five minutes. SUVI timestamps use the midpoint of each composite interval. OVATION timestamps refer to forecast runs.
- The X-ray chart uses the GOES primary 0.1–0.8 nm one-minute series and flare reports from the last 24 hours of the seven-day feed. Gaps in measurements are left open. The globe inset displays the latest available C2 frame at its capture time. It can lag UTC. The three DSN pins identify complex locations, regardless of antenna activity.
- The 3D aurora option samples the same geographic grid as the 2D ground track. North and south shortcuts change the camera latitude. Day/night shading can be disabled to see the full surface.
- Night Sky and Aurora sample geometric Sun and Moon altitudes every ten minutes over 24 hours. The planner looks for the longest interval below −12° solar altitude with the Moon down, falling back to a moonlit dark interval. No terrain, cloud or extinction model is applied. Without a saved location the chart uses an explicitly labeled Oslo example.
- Night Sky uses satellite.js SGP4 and observer-relative elevation and azimuth from CelesTrak elements within 72 hours of the chart time. Geometrically above the horizon does not guarantee a visible pass. N2YO remains the source for the separate visible ISS list.

### Meteor calendars

The dashboard and Observing Calendar read nine major showers per edition from the IMO Working List of Visual Meteor Showers. The site includes 2026 and 2027 data. The `update-showers.yml` workflow checks the current and following calendars on the first and fifteenth of each month, using Node 22 and Poppler’s `pdftotext`. Only validated tables are written to `data/meteors`. A missing next edition, changed PDF layout or failed job leaves published records intact. The Pages Function reads the data branch daily. The browser also reads the bundled editions directly.

The calendar provides a UTC maximum date, radiant coordinates and zenithal hourly rate (ZHR) under ideal conditions. The local estimate samples every ten minutes from 12 hours before that UTC date to 12 hours after it ends, skipping elapsed times. It picks the longest interval with the Sun at least 12° below the horizon and the radiant at least 20° above it. It uses a fixed radiant at maximum and excludes cloud cover, moonlight and terrain. A window does not guarantee a particular meteor count.

## Existing feeds, calculations, and reference pages

| Page or component | Source and behavior |
| --- | --- |
| Dashboard ISS and navigation | Where the ISS at? positions about every 30 s with existing N2YO fallback. NOAA navigation Kp indicator. OpenStreetMap Nominatim location lookup on demand. UTC and local clocks are computed in the browser. |
| Full Sky and Dashboard Night Sky | Shared approximate lunar/solar calculations and [JPL planetary elements](https://ssd.jpl.nasa.gov/planets/approx_pos.html). The full sky computes Sun and Moon crossings, astronomical dusk, and close planet pairs above 10° during darkness. Checks on location change and about every minute, with more frequent chart redraws. The dashboard also provides Moon-relative directions and next moonrise. |
| 3D Solar System | Approximate JPL positions at the current time by default, with animated time controls. Sizes, orbit spacing, decorative stars, and asteroid belt are illustrative. The JPL element table is valid for 1800–2050. |
| Dashboard and Aurora weather | [NOAA SWPC](https://services.swpc.noaa.gov/) observation feeds for Kp, solar wind, sunspots, F10.7 and flares. Aurora checks every five minutes, uses measured magnetic Bz separately from plasma, rejects wind and Kp older than 15 minutes as current, and uses NOAA’s actual three-day Kp forecast. The polar maps are NOAA forecast images. The city latitude guide remains a simplified estimate. |
| Sky, Dashboard and Satellites ISS | Existing N2YO pass/telemetry integrations. The new geometric satellite predictions are independent and keyless. |
| News and Dashboard headlines | Spaceflight News API every five minutes. News retains the last successful list in the current tab when it fails. NASA Picture of the Day uses the existing NASA route. |
| Mars Rovers and Dashboard highlights | NASA Science and Photojournal RSS and NASA Curiosity/Perseverance image feeds checked every 15 minutes while visible, cached at the Function for 30 minutes. Historical stories and selected images remain curated. |
| Planets, eclipse viewing guides, Agencies, Astronauts, Rockets, Starship, Artemis, Missions, History, Timeline | Physical descriptions, biographies, specifications, historical narratives, budgets, and selected mission records remain editorial reference content. Where a new feed exists it updates a distinct live panel. |
| 404 and site assets | No changing observational data. The navigation is shared. |

## Explorer pages

| Page | Source and refresh |
| --- | --- |
| Observing Calendar | N2YO ISS passes on load and location change, reused for 30 minutes in the same tab. Local planet pairings are calculated for seven days. NASA eclipse catalogs and published IMO tables are checked daily. Local meteor windows recalculate on location change and every ten minutes. |
| Space Stations | Launch Library 2 crew, station details, active docking records and published events. The browser checks every 30 minutes against the hourly snapshot. A station's published count can exceed the named docking list. |
| Launch Replay | Launch Library 2 recent launch snapshots checked every three hours. Detailed records contribute video links when available. |
| Near-Earth Objects | JPL close-approach snapshot checked every 30 minutes. Lists nominal miss distance, timing uncertainty where provided, and TDB catalog times. |
| Moon Planner | Local geometric Moon calculations on location change and once a minute while visible. The seven-day table uses UTC dates and approximate phases. |

The existing hourly Launch Library job publishes the added station fields and detailed launch-history links. Run it once after the release to populate the new data promptly. No additional credentials are required.

## Coverage and verification limits

- Crew flags and station assignments can lag a landing or transfer. Unannounced station activities and entries outside the event window cannot be inferred.
- Public reentry listings cover announced events. A complete uncontrolled-decay forecast and impact corridor were not verified. Space-Track access and redistribution terms would require separate review.
- The newest verified Curiosity observation was dated August 2026. A comparable current keyless Jezero surface-weather stream was not established. Mars images and mission updates remain independent of weather.
- The comet catalog is a selection, not an all-sky discovery census. Approximate observing times do not account for refraction, terrain, cloud, satellite illumination, comet brightness or all perturbations. Near-parabolic and incomplete comet solutions are excluded. One comet calculation was checked against JPL Horizons.
- IMO ingestion covers nine showers with dated maxima. The annual PDF links provide the full list and additional outburst predictions. Eclipse contact times for a specific observer require another model. The tested USNO endpoint returned 503.
- Machine-readable sources for exhaustive historical data, program narratives, budgets and technical specs were not established. Additional agency/configuration catalog probes returned 429. Some catalog and crew queries can remain stale if the publisher does not update them.
- The local Cloudflare worker returned 502 for a live external probe. The adapters were exercised against real responses using the shell network path, and Chromium replayed real-source data. Deploying and checking production egress, cache performance, and all Cloudflare bindings remain separate verification steps.

## Configuration checklist

- No new API keys, registrations, paid plans, or payment details.
- Retain the existing Cloudflare NASA_API_KEY binding for APOD and N2YO_API_KEY for the existing N2YO routes. Their values stay on the server.
- Restricted development egress may need access to the source hosts above, including ll.thespacedevs.com, mars.nasa.gov, ssd-api.jpl.nasa.gov, celestrak.org, exoplanetarchive.ipac.caltech.edu, eclipse.gsfc.nasa.gov, services.swpc.noaa.gov, images-api.nasa.gov, www.imo.net, www.nasa.gov, science.nasa.gov and www.esa.int. The scheduled snapshot job uses standard GitHub-hosted runners in this public repository. The first release needs GitHub Actions enabled and repository policy must allow the built-in workflow token to write the dedicated data branch. The workflow never modifies main. No external service needs provisioning.

## Operations request budget

The dashboard and Artemis launch room opt into groups. Other pages can continue requesting individual sources. The browser shares each in-flight read and retains it for 30 seconds to cover late-loading panels. Browser HTTP caching also applies. Upstream caching inside a Function saves calls to providers but still counts as a Function invocation.

- `/space-data?feed=flightDesk` reads the public Launch Library snapshot once for events, upcoming launches, previous launches, Artemis and crew. Missing members can use the original source route. The room schedules one refresh for all four mission panels. It polls every five minutes when a precise launch or webcast is within a day, during holds, immediately after an event or with missing or stale data. Otherwise it polls every 15 minutes. This checks for changes to the published snapshot and does not increase the upstream publication frequency.
- `/space-data?feed=almanac` reuses the original daily eclipse, meteor and exoplanet caches. Each value retains its own measurement date. Partial data uses local backups where available and has no browser cache lifetime.
- `/exploration-feed` pairs the NASA Artemis and lunar feeds as `dispatches`, NASA Science and ESA as `headlines`, and Curiosity and Perseverance as `roverPhotos`. A failed member is null. The room normally checks dispatches every 15 minutes and retries missing reports after three minutes.
- Fresh CelesTrak station elements can be reused by the browser for up to 15 minutes across pages, bounded by the remaining three-hour source lifetime. Stale responses are never retained by the browser HTTP cache.
- The dashboard DSN overview checks every 90 seconds. Its wallboard uses 45 seconds and the network page uses 30 seconds. Hidden tabs suppress polling. Signal estimates retain their hourly validity limits.

To measure a cold visit, open a new browser profile with normal caching enabled and no saved location. Count first-party responses matching the paths in `_routes.json` for the first 17 seconds after DOMContentLoaded, excluding cache hits. Count failures too. A visitor’s enabled monitors, external ISS availability and the selected DSN contact affect the result. This measures requests per visit, not concurrency or a guaranteed traffic limit.
