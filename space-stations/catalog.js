// A simplified connectivity diagram. Columns and rows are for layout, not direction or scale.
// [name, connected module, column, row, first launch year, function]
export const stations={
  iss:{
    name:'International Space Station',matches:/international space station|\biss\b/i,
    source:'https://www.nasa.gov/international-space-station/international-space-station-assembly-elements/',
    credit:'NASA assembly guide',initial:'Harmony',
    modules:[
      ['Zvezda',null,0,2,2000,'The service module provides living quarters, life support and engines that help maintain the station’s orbit.'],
      ['Zarya','Zvezda',1,2,1998,'The first ISS element supplied power, propulsion and guidance during early assembly. It now provides storage.'],
      ['Unity','Zarya',2,2,1998,'The first US node linked the two segments of the station. Cargo vehicles can berth on its Earth-facing side.'],
      ['Destiny','Unity',3,2,2001,'The US laboratory holds racks for experiments in fluid physics, materials and human health.'],
      ['Harmony','Destiny',4,2,2007,'This connecting node links the US, European and Japanese laboratories and provides visiting spacecraft access through docking adapters.'],
      ['Poisk','Zvezda',0,1,2009,'A Russian research module that also serves as a docking port and an airlock for spacewalks.'],
      ['Nauka','Zvezda',0,3,2021,'The multipurpose lab supports experiments and hosts the European Robotic Arm on its exterior.'],
      ['Prichal','Nauka',0,4,2021,'This spherical node connects to Nauka. Its ports support visiting spacecraft and fuel transfer.'],
      ['Rassvet','Zarya',1,3,2010,'A compact cargo and research module that also provides a docking point.'],
      ['Tranquility','Unity',2,1,2010,'Life support, exercise equipment and the entrance to the Cupola are housed here.'],
      ['Cupola','Tranquility',2,0,2010,'Seven windows give crews a view of Earth and a vantage point for controlling robotic operations.'],
      ['Quest','Unity',2,3,2001,'Spacewalkers prepare equipment and depressurize the crew lock before going outside.'],
      ['Kibo','Harmony',4,1,2008,'Japan’s experiment module includes a laboratory, an external platform and a small airlock for moving payloads outside.'],
      ['Columbus','Harmony',4,3,2008,'ESA’s laboratory hosts experiments ranging from plant growth to the effects of microgravity on the human body.']
    ]
  },
  tiangong:{
    name:'Tiangong',matches:/tiangong/i,initial:'Tianhe',credit:'China Manned Space missions',
    source:'https://en.cmse.gov.cn/missions/',
    modules:[
      ['Tianhe',null,1,1,2021,'The central module provides living quarters, station control and ports for crew and cargo spacecraft.'],
      ['Wentian','Tianhe',0,1,2022,'This laboratory supports life science, provides backup control systems and has an airlock used by spacewalkers.','https://en.cmse.gov.cn/missions/wentian/'],
      ['Mengtian','Tianhe',2,1,2022,'This laboratory supports physics and materials research. Its cargo airlock transfers experiments between the cabin and space.','https://en.cmse.gov.cn/missions/mengtian/']
    ]
  }
};
export function identify(name){
  return Object.keys(stations).find(key=>stations[key].matches.test(name||''));
}
export function assigned(id,vehicles=[]){
  const groups=new Map(stations[id].modules.map(([name])=>[name,[]]));
  const other=[];
  for(const v of vehicles){
    const port=String(v.port||'').trim().toLowerCase();
    const module=stations[id].modules.find(([name])=>port.split(/[^a-z]+/).includes(name.toLowerCase()));
    (module?groups.get(module[0]):other).push(v);
  }
  return {groups,other};
}
// NASA Expedition 75 page, checked 31 Dec 2026. Durations are minutes outside.
export const walks=[
  ['2026-12-29',387,'Anil Menon','Joshua Kutryk'],
  ['2026-12-27',369,'Anil Menon','Joshua Kutryk'],
  ['2026-12-24',380,'Anil Menon','Joshua Kutryk'],
  ['2026-11-05',419,'Joshua Kutryk','Anil Menon'],
  ['2026-10-29',431,'Anil Menon','Joshua Kutryk'],
  ['2026-09-01',409,'Jessica Meir','Sophie Adenot'],
  ['2026-08-25',390,'Anil Menon','Sophie Adenot'],
  ['2026-08-18',383,'Anil Menon','Sophie Adenot'],
  ['2026-08-06',387,'Jessica Meir','Anil Menon']
];
export function logFor(name){
  const events=walks.filter(([, ,a,b])=>!name||a===name||b===name);
  return {events,minutes:events.reduce((sum,e)=>sum+e[1],0)};
}
