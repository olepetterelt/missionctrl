// N2YO visual pass times are Unix seconds. Some reports specify a separate
// start of visibility. Preserve that time only when it falls inside the pass.
export function visualPasses(rows,now=Date.now()){
  if(!Array.isArray(rows))throw Error('Invalid pass data');
  const valid=rows.filter(p=>p&&[p.startUTC,p.endUTC,p.maxEl].every(Number.isFinite)&&
    p.startUTC>0&&p.endUTC>p.startUTC&&p.endUTC<8640000000000&&p.maxEl>=0&&p.maxEl<=90);
  if(rows.length&&!valid.length)throw Error('Invalid pass data');
  return valid.filter(p=>p.endUTC*1000>now).map(p=>{
    const start=Number.isFinite(p.startVisibility)&&p.startVisibility>=p.startUTC&&p.startVisibility<p.endUTC
      ?p.startVisibility:p.startUTC;
    const seconds=Math.ceil(p.endUTC-start);
    return {...p,startUTC:start,ongoing:start*1000<=now,
      length:seconds<60?seconds+' s':Math.round(seconds/60)+' min'};
  }).sort((a,b)=>a.startUTC-b.startUTC);
}
