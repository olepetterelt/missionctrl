## Orion navigation archive

Run `python3 scripts/orion-vectors.py` from the repository root to regenerate the two JSON files. The data come from [NASA/JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) targets [−1023](https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND=-1023&MAKE_EPHEM=NO), [−1024](https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND=-1024&MAKE_EPHEM=NO) and 301. See the Horizons target descriptions for the contributing NASA/JSC orbit solutions. The solutions include trajectory predictions and reconstructions.

Each row has a minute offset from the UTC start, then spacecraft XYZ and lunar XYZ in km rounded to the nearest km. Preserve one-minute sampling within 35,000 km of Earth’s center or 20,000 km of the Moon’s center. Elsewhere keep every tenth minute and the last sample. Compare any updated tracks against the milestones and tests before publishing.

The [Artemis I timeline](https://www.nasa.gov/reference/artemis-i-mission-timeline/) and [Artemis II results](https://www.nasa.gov/news-release/nasa-welcomes-record-setting-artemis-ii-moonfarers-back-to-earth/) supply context. Milestones are replay bookmarks. Flybys and maximum ranges use sample extrema. The distant retrograde orbit maneuvers use the nearest ten-minute change in the sampled velocity. Other maneuver bookmarks follow the JPL target notes to minute precision.
