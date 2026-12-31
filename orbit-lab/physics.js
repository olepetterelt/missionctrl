// JPL mean radii (km) and individual gravitational parameters (km³/s²).
// ssd.jpl.nasa.gov/planets/phys_par.html, /sats/phys_par/ and /astro_par.html
export const worlds={
  Earth:[6371.0084,398600.435507,'#396da0'],
  Moon:[1737.4,4902.800118,'#a3a6ad'],
  Mercury:[2439.4,22031.868551,'#978c80'],
  Venus:[6051.8,324858.592,'#d4ab68'],
  Mars:[3389.5,42828.37362,'#c26f50'],
  Jupiter:[69911,126686531.9,'#cfaa98'],
  Saturn:[58232,37931206.23,'#d2bf95'],
  Uranus:[25362,5793951.3,'#8ac5ce'],
  Neptune:[24622,6835099.97,'#477ee6']
};
export const presets=[
  ['Earth','High ellipse',300,35793],
  ['Earth','Low Earth orbit',420,420],
  ['Earth','Artemis III · Blue Moon parking',440,440],
  ['Earth','Artemis III · Orion staging',555,555],
  ['Earth','Geosynchronous',35793,35793],
  ['Moon','Low lunar orbit',100,100],
  ['Mars','Mars survey',250,450],
  ['Jupiter','Jupiter flyover',5000,95000]
];
const turn=2*Math.PI;

export function orbit(name,low,high){
  if(!Object.hasOwn(worlds,name)||![low,high].every(Number.isInteger)||low<1||high<low||high>100000)throw RangeError('Invalid orbit');
  const [radius,mu,color]=worlds[name];
  const near=low+radius,far=high+radius;
  const a=(near+far)/2,e=(far-near)/(far+near),b=Math.sqrt(near*far);
  return {name,radius,mu,color,a,b,e,low,high,...kepler(a,b,e,mu,radius)};
}

// Distances in km, gravitational parameter in km³/s² and period in seconds.
export function kepler(a,b,e,mu,radius){
  const period=turn*Math.sqrt(a**3/mu);
  function state(fraction){
    const mean=turn*(fraction-Math.floor(fraction));
    let min=0,max=turn;
    // E - e sin E increases monotonically for bound orbits, even at high eccentricity.
    for(let i=0;i<46;i++){
      const mid=(min+max)/2;
      if(mid-e*Math.sin(mid)<mean)min=mid;else max=mid;
    }
    const E=(min+max)/2,cos=Math.cos(E),sin=Math.sin(E);
    const r=a*(1-e*cos);
    const rate=turn/period*a/r;
    const vx=-a*sin*rate,vy=b*cos*rate;
    return {x:a*(cos-e),y:b*sin,vx,vy,speed:Math.hypot(vx,vy),altitude:r-radius,gravity:mu*1000/r**2};
  }
  return {period,state};
}

export function fromQuery(params){
  const name=params.get('body');
  const body=Object.hasOwn(worlds,name)?name:'Earth';
  const low=params.has('low')?Number(params.get('low')):body==='Moon'?100:300;
  const high=params.has('high')?Number(params.get('high')):body==='Earth'?35793:low;
  try{return orbit(body,low,high);}catch{return orbit(body,400,400);}
}
