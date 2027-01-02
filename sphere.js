// Orthographic camera, with distances expressed in Earth radii.
const rad = Math.PI/180;
export function project(point, camera) {
  const lat=point.lat*rad, lon=(point.lon-camera.lon)*rad, tilt=camera.lat*rad;
  const radius=1+(point.altitude || 0)/6371;
  const n=Math.sin(lat), z=Math.cos(lat)*Math.cos(lon);
  const x=radius*Math.cos(lat)*Math.sin(lon);
  const y=radius*(z*Math.sin(tilt)-n*Math.cos(tilt));
  const depth=z*Math.cos(tilt)+n*Math.sin(tilt);
  return {x,y,visible:depth>=0 || x*x+y*y>1};
}

export function sample(points,time) {
  if (!points || time<points[0].time || time>points.at(-1).time) return null;
  const m=(time-points[0].time)/60000;
  const i=Math.floor(m), a=points[i], b=points[i+1] || a;
  const mix=key=>a[key]+(m-i)*(b[key]-a[key]);
  return {lat:mix('lat'),lon:(a.lon+(m-i)*((b.lon-a.lon+540)%360-180)+540)%360-180,
    speed:mix('speed'),altitude:mix('altitude'),time};
}

// Inverse projection into the day and night equirectangular textures.
// Limit the raster while dragging. The orbit overlay stays at screen resolution.
export function surface(size,camera,sun,day,night,layers) {
  const frame=new ImageData(size,size), pixels=frame.data;
  const tilt=camera.lat*rad, st=Math.sin(tilt), ct=Math.cos(tilt);
  const delta=(sun.lon-camera.lon)*rad, dec=sun.lat*rad;
  const sx=Math.cos(dec)*Math.sin(delta), sy=Math.sin(dec), sz=Math.cos(dec)*Math.cos(delta);
  const origin=0.5+camera.lon/360;
  for (let j=0;j<size;j++) {
    const v=1-(2*j+1)/size;
    for (let i=0;i<size;i++) {
      const u=(2*i+1)/size-1, r=1-u*u-v*v;
      if (r<0) continue;
      const z=Math.sqrt(r), north=v*ct+z*st, front=z*ct-v*st;
      const lon=origin+Math.atan2(u,front)/(2*Math.PI);
      const col=Math.floor((lon-Math.floor(lon))*day.width);
      const row=Math.floor((0.5-Math.asin(Math.min(1,Math.max(-1,north)))/Math.PI)*day.height);
      const p=4*(Math.min(day.height-1,row)*day.width+col);
      const dot=sx*u+sy*north+sz*front;
      const lit=layers.night?Math.max(0,Math.min(1,0.55+dot*5)):1;
      const brightness=layers.night?lit*(0.63+0.57*Math.max(dot,0)):0.95;
      const dark=(1-lit)*1.1;
      const rim=(1-z)**3*(0.62+0.38*lit);
      const k=4*(j*size+i);
      pixels[k]=day.data[p]*brightness+night.data[p]*dark+rim*72+3;
      pixels[k+1]=day.data[p+1]*brightness+night.data[p+1]*dark+rim*166+11;
      pixels[k+2]=day.data[p+2]*brightness+night.data[p+2]*dark+rim*255+24;
      const uLon=lon-Math.floor(lon);
      const vLat=row/day.height;
      if(layers.cloud && layers.cloudPixels) {
        const idx=4*(Math.min(319,Math.floor(vLat*320))*640+Math.floor(uLon*640));
        const opacity=layers.cloudPixels[idx+3]/255;
        for(let c=0;c<3;c++)pixels[k+c]+=opacity*(layers.cloudPixels[idx+c]-pixels[k+c]);
      }
      if(layers.grid && (Math.abs(uLon*12-Math.round(uLon*12))<2/size ||
          Math.abs(vLat*6-Math.round(vLat*6))<2/size)){
        pixels[k]+=38;pixels[k+1]+=50;pixels[k+2]+=60;
      }
      if(layers.aurora && layers.overlay) {
        // Same longitude origin as the flat map, on NOAA's one-degree grid.
        const idx=4*(Math.round(vLat*180)*360+Math.round(uLon*360)%360);
        const opacity=layers.overlay[idx+3]/255;
        if (opacity) for(let c=0;c<3;c++)pixels[k+c]+=opacity*(layers.overlay[idx+c]-pixels[k+c]);
      }
      pixels[k+3]=255;
    }
  }
  return frame;
}
