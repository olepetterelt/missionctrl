# Surface data

The Apollo coordinates are the lunar module positions from [NASA’s NSSDCA](https://nssdc.gsfc.nasa.gov/planetary/lunar/lunar_sites.html). The south pole is a geographic reference only. Apollo dates and landing details are from the [Apollo history collection](https://www.nasa.gov/history/alsj-and-afj/).

Mars coordinates are planetocentric, relative to IAU_MARS. The first and last positions of the two rovers use the actual start and end of the published SPK coverage. Intermediate positions use geometric samples near 18:00 local mean solar time at the landing site. Paths show the line between samples, with no attempt to reconstruct travel between them. The local map uses equirectangular projection around the landing point. Surface distance uses the central angle and mean radius.

Files from [NASA NAIF](https://naif.jpl.nasa.gov/pub/naif/) retrieved 30 December 2026 include

- MARS2020/kernels/spk/m2020_surf_rover_loc.bsp
- MSL/kernels/spk/msl_surf_rover_loc.bsp
- INSIGHT/kernels/spk/insight_ls_ops181206_iau2000_v1.bsp
- MER/kernels/spk/mer2_ls_040108_iau2000_v1.bsp
- MER/kernels/spk/mer1_ls_040128_iau2000_v1.bsp

The last three site coordinates use the mission landing kernels and may differ from later localizations. The two rover JSON files store latitude and longitude pairs indexed by approximate sol. Refresh them with scripts/rover-tracks.py from the project root in a Python environment with SpiceyPy. The site needs no Python installation. Until refreshed, the plots remain dated archives. Texture attribution is in assets/textures/README.md.
