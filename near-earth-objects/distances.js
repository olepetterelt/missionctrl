export const day=86400000,au=149597870.7,ld=au/384400;
// Current TDB - UTC is about 69.184 s. TDB - TT is below 2 ms.
export function upcoming(rows,now) {
  return rows.map(r=>({...r,when:(r.julianDate-2440587.5)*day-69184})).filter(r=>
    r.when>now&&r.when<=now+7*day&&Number.isFinite(r.distance)&&r.distance>0);
}
export function extent(rows) {
  const far=Math.max(1,...rows.map(r=>Math.max(r.distance,r.maximumDistance||0)*ld));
  const unit=far<=2?.5:far<=10?1:5;
  return Math.ceil(far/unit)*unit;
}
