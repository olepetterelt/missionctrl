"""Refresh the two Mars tracks from public NAIF kernels with SpiceyPy.
Run from the checkout root. This optional offline utility is independent of the site build.
"""
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
from math import degrees
from tempfile import TemporaryDirectory
from urllib.request import urlretrieve

import spiceypy as spice

ROOT = 'https://naif.jpl.nasa.gov/pub/naif/'
# Approximate sol-zero midnight UTC from NASA image time tags and mission LMST.
MISSIONS = [
    ('perseverance', -168, '2021-02-18T04:24:18', 'MARS2020/kernels/spk/m2020_surf_rover_loc.bsp'),
    ('curiosity', -76, '2012-08-05T13:50:00', 'MSL/kernels/spk/msl_surf_rover_loc.bsp'),
]


def build(name, target, epoch, path, folder):
    kernel = str(folder / (name + '.bsp'))
    urlretrieve(ROOT + path, kernel)
    spice.furnsh(kernel)
    start, end = spice.spkcov(kernel, target)
    origin = datetime.fromisoformat(epoch).replace(tzinfo=timezone.utc)

    def point(t):
        position = spice.spkgeo(target, t, 'IAU_MARS', 499)[0][:3]
        _, lon, lat = spice.reclat(position)
        return [round(degrees(lat), 6), round(degrees(lon), 6)]

    rows = [point(start)]
    # One evening sample per sol. Include the last published fix for partial sols.
    while True:
        moment = origin + timedelta(seconds=(len(rows) + .75) * 88775.244)
        et = spice.str2et(moment.strftime('%Y-%m-%dT%H:%M:%S'))
        if et > end:
            if et - end < .75 * 88775.244:
                rows.append(point(end))
            break
        rows.append(point(et))
    coverage = spice.et2utc(end, 'ISOC', 0) + 'Z'
    result = {'through': coverage, 'source': ROOT + path, 'rows': rows}
    print(name, coverage, len(rows), rows[0], rows[-1])
    Path('atlas', name + '.json').write_text(json.dumps(result, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    with TemporaryDirectory() as temp:
        root = Path(temp)
        leap = root / 'leapseconds.tls'
        urlretrieve(ROOT + 'generic_kernels/lsk/naif0012.tls', leap)
        spice.furnsh(str(leap))
        for mission in MISSIONS:
            build(*mission, root)
        spice.kclear()
