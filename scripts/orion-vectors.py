"""Refresh the two archived Orion tracks from JPL Horizons (run at repo root)."""
from datetime import datetime, timedelta
import json
from math import dist, hypot
from pathlib import Path
import subprocess

FLIGHTS = [
    ('ii', -1024, '2026-04-02 01:59', '2026-04-10 23:49'),
    ('i', -1023, '2022-11-16 08:46', '2022-12-11 17:16'),
]

def vectors(body, start, end):
    params = dict(COMMAND=body, EPHEM_TYPE='VECTORS', CENTER='500@399',
                  REF_PLANE='ECLIPTIC', TIME_TYPE='UT', START_TIME=start, STOP_TIME=end,
                  STEP_SIZE='1m', VEC_TABLE='1', CSV_FORMAT='YES', OBJ_DATA='NO',
                  OUT_UNITS='KM-S', VEC_CORR='NONE')
    args = ['curl','-fsSG','--max-time','120','--retry','2',
            'https://ssd.jpl.nasa.gov/api/horizons.api','--data-urlencode','format=text']
    for k, v in params.items():
        args.extend(['--data-urlencode', f"{k}='{v}'"])
    response = subprocess.check_output(args, text=True)
    if '$$SOE' not in response or 'Ecliptic of J2000.0' not in response or 'JDUT' not in response:
        raise ValueError(response[-500:])
    rows = response.split('$$SOE')[1].split('$$EOE')[0].strip().splitlines()
    origin = datetime.fromisoformat(start)
    if origin + timedelta(minutes=len(rows)-1) != datetime.fromisoformat(end):
        raise ValueError('Missing vectors')
    for i,row in enumerate(rows):
        _,stamp,x,y,z,_ = row.split(',')
        if datetime.strptime(stamp.strip(),'A.D. %Y-%b-%d %H:%M:%S.%f') != origin + timedelta(minutes=i):
            raise ValueError('Unexpected time scale or cadence')
        yield tuple(map(float,(x,y,z)))

for name,body,start,end in FLIGHTS:
    ship = list(vectors(body,start,end))
    moon = list(vectors(301,start,end))
    records = []
    near = {i for i,(s,m) in enumerate(zip(ship,moon,strict=True))
            if hypot(*s)<=35000 or dist(s,m)<=20000}
    for minute,(s,m) in enumerate(zip(ship,moon,strict=True)):
        # Preserve every minute near either body and every tenth minute in cruise.
        if minute%10 and minute<len(ship)-1 and near.isdisjoint((minute-1,minute,minute+1)):
            continue
        records.append([minute,*map(round,s),*map(round,m)])
    print(name,len(records),flush=True)
    path = Path('artemis-replay', name+'.json')
    path.write_text(json.dumps(dict(start=start.replace(' ','T')+':00Z',rows=records),
                               separators=(',',':'))+'\n')
