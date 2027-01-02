import {day,step,fleet} from '../radar/math.js';
export function readVectors(text,id,start,count){
  if(!text.match(/Target body name: (.+)/)?.[1].includes('('+id+')')||
    !text.includes('Center body name: Sun (10)')||
    !/Output units\s+: KM-S/.test(text)||!text.includes('GEOMETRIC cartesian states')||
    !text.includes('Ecliptic of J2000.0')||!text.includes('JDTDB'))throw Error('Unexpected frame');
  const rows=text.split('$$SOE')[1]?.split('$$EOE')[0].trim().split('\n');
  if(rows?.length!==count||!text.includes('$$EOE'))throw Error('Missing vectors');
  const xyz=rows.map((line,i)=>{
    const columns=line.split(',').map(x=>x.trim());
    const t=(Number(columns[0])-2440587.5)*day;
    const values=columns.slice(2,5);
    if(!Number.isFinite(t)||Math.abs(t-start-i*step)>100||values.length!==3||
       values.some(v=>!v||!Number.isFinite(Number(v))))throw Error('Invalid sample');
    return values.map(v=>Math.round(Number(v)));
  });
  // TDB minus UTC is about 69.184 s for these dates (TT−UTC plus periodic terms).
  return {id,start:start-69184,xyz};
}
export async function onRequestGet({request}){
  const id=Number(new URL(request.url).searchParams.get('id'));
  if(id!==399&&!fleet.some(([target])=>id===target))return new Response(null,{status:400});
  const start=(Math.floor(Date.now()/day/7)*7-7)*day;
  const stamp=t=>"'"+new Date(t).toISOString().slice(0,16).replace('T',' ')+"'";
  const query=new URLSearchParams({
    format:'text',COMMAND:"'"+id+"'",OBJ_DATA:'NO',MAKE_EPHEM:'YES',EPHEM_TYPE:'VECTORS',CENTER:"'500@10'",
    START_TIME:stamp(start),STOP_TIME:stamp(start+35*day),STEP_SIZE:"'3h'",VEC_TABLE:"'1'",REF_PLANE:'ECLIPTIC',
    OUT_UNITS:'KM-S',CSV_FORMAT:'YES'
  });
  try{
    const response=await fetch('https://ssd.jpl.nasa.gov/api/horizons.api?'+query.toString().replaceAll('+','%20'),
      {signal:AbortSignal.timeout(12000),cf:{cacheEverything:true,cacheTtlByStatus:{200:86400,'201-599':-1}}});
    if(!response.ok)throw Error();
    return Response.json(readVectors(await response.text(),id,start,281),{headers:{'Cache-Control':'public, max-age=21600'}});
  }catch{return Response.json({error:'No data for this interval'},{status:502,headers:{'Cache-Control':'no-store'}});}
}
