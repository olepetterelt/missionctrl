// Coordinates are planetocentric degrees, east positive.
export const sites = {
  moon:[
    ['apollo11','Apollo 11','Sea of Tranquility',.67416,23.47314,'20 Jul 1969','Neil Armstrong and Buzz Aldrin collected lunar material and left a laser reflector that allows scientists to measure the Moon’s distance.'],
    ['apollo12','Apollo 12','Ocean of Storms',-3.0128,-23.4219,'19 Nov 1969','The crew landed within walking distance of Surveyor 3. They brought parts of the robotic lander back to Earth to study how they weathered on the Moon.'],
    ['apollo14','Apollo 14','Fra Mauro',-3.64589,-17.47194,'5 Feb 1971','The astronauts explored material thrown out by the ancient impact that formed the Imbrium basin. Apollo 13 had been bound for this region.'],
    ['apollo15','Apollo 15','Hadley–Apennine',26.13239,3.6333,'30 Jul 1971','The first crew to use a lunar rover explored a winding channel called Hadley Rille and collected the Genesis Rock.'],
    ['apollo16','Apollo 16','Descartes highlands',-8.9734,15.5011,'21 Apr 1972','Samples from this highland site helped scientists distinguish impact debris from volcanic deposits.'],
    ['apollo17','Apollo 17','Taurus–Littrow',20.1911,30.7723,'11 Dec 1972','Geologist Harrison Schmitt and commander Gene Cernan discovered orange soil containing tiny glass beads from volcanic eruptions.'],
    ['south','South pole','Artemis IV context',-90,0,'Reference point','The south polar region includes permanently shadowed terrain where water ice can persist. This marker is the geographic pole. NASA has yet to announce a final landing point for Artemis IV.']
  ],
  mars:[
    ['perseverance','Perseverance','Jezero Crater',18.444627,77.450886,'18 Feb 2021','An ancient river built a delta inside Jezero. The rover is investigating the rocks for signs of past microbial life and sealing samples in tubes.'],
    ['curiosity','Curiosity','Gale Crater',-4.589467,137.441633,'6 Aug 2012','Curiosity is reading layers of sediment on Mount Sharp to reconstruct how the environment changed as ancient lakes disappeared.'],
    ['insight','InSight','Elysium Planitia',4.502384,135.623447,'26 Nov 2018','InSight listened for marsquakes. Seismic waves helped scientists estimate the thickness of the crust and the size of the core.'],
    ['spirit','Spirit','Gusev Crater',-14.571892,175.47848,'4 Jan 2004','Spirit reached the Columbia Hills and uncovered silica-rich soil, evidence that hot water or steam altered rocks here.'],
    ['opportunity','Opportunity','Meridiani Planum',-1.948282,-5.52583,'25 Jan 2004','Opportunity landed inside Eagle Crater. Layered rocks and small hematite spheres helped reveal a history of acidic water.']
  ]
};
export const radii={moon:1737.4,mars:3389.5};
const rad=Math.PI/180;
export function distance(body,lat1,lon1,lat2,lon2) {
  const a=Math.sin((lat2-lat1)*rad/2)**2+Math.cos(lat1*rad)*Math.cos(lat2*rad)*Math.sin((lon2-lon1)*rad/2)**2;
  return 2*radii[body]*Math.asin(Math.min(1,Math.sqrt(a)));
}
export function unproject(x,y,camera){
  if(x*x+y*y>1)return null;
  const d=Math.sqrt(1-x*x-y*y), t=camera.lat*rad;
  const lat=Math.asin(Math.max(-1,Math.min(1,d*Math.sin(t)-y*Math.cos(t))))/rad;
  const lon=camera.lon+Math.atan2(x,d*Math.cos(t)+y*Math.sin(t))/rad;
  return {lat,lon:(lon+540)%360-180};
}
