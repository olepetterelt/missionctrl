// JPL satellite physical parameters and mean elements, accessed Dec 31, 2026.
// https://ssd.jpl.nasa.gov/sats/phys_par/ and https://ssd.jpl.nasa.gov/sats/elem/
// Parent, name, mean radius (km), GM (km³/s²), semimajor axis (km), eccentricity,
// argument of periapsis, mean anomaly, inclination, node (degrees), display color.
// The simulation starts from the listed mean anomalies for illustration.
export const catalog=[
  ['Earth', 'Moon', 1737.4, 4902.8, 384400, 0.0554, 318.15, 135.27, 5.16, 125.08, '#a6b0bd'],
  ['Mars', 'Phobos', 11.08, 0.0007087, 9375, 0.015, 216.3, 189.7, 1.1, 169.2, '#cf9576'],
  ['Mars', 'Deimos', 6.2, 9.62e-05, 23457, 0.0, 0.0, 205.0, 1.8, 54.3, '#c3ac99'],
  ['Jupiter', 'Io', 1821.49, 5959.91547, 421800, 0.004, 49.1, 330.9, 0.0, 0.0, '#f6c967'],
  ['Jupiter', 'Europa', 1560.8, 3202.7121, 671100, 0.009, 45.0, 345.4, 0.5, 184.0, '#e2be96'],
  ['Jupiter', 'Ganymede', 2631.2, 9887.83275, 1070400, 0.001, 198.3, 324.8, 0.2, 58.5, '#b4a08b'],
  ['Jupiter', 'Callisto', 2410.3, 7179.2834, 1882700, 0.007, 43.8, 87.4, 0.3, 309.1, '#98928e'],
  ['Saturn', 'Mimas', 198.2, 2.50349, 186000, 0.02, 160.4, 275.3, 1.6, 66.2, '#bbc5ca'],
  ['Saturn', 'Enceladus', 252.1, 7.21037, 238400, 0.005, 119.5, 57.0, 0.0, 0.0, '#d6f2ff'],
  ['Saturn', 'Tethys', 531.1, 41.21353, 295000, 0.001, 335.3, 0.0, 1.1, 273.0, '#adc3d4'],
  ['Saturn', 'Dione', 561.4, 73.11607, 377700, 0.002, 116.0, 212.0, 0.0, 0.0, '#cccdd1'],
  ['Saturn', 'Rhea', 763.5, 153.94175, 527200, 0.001, 44.3, 31.5, 0.3, 133.7, '#adbbc3'],
  ['Saturn', 'Titan', 2574.76, 8978.1371, 1221900, 0.029, 78.3, 11.7, 0.3, 78.6, '#f7ae57'],
  ['Saturn', 'Iapetus', 734.3, 120.51511, 3561700, 0.028, 254.5, 74.8, 7.6, 86.5, '#a39b8f'],
  ['Uranus', 'Miranda', 235.8, 4.3, 129846, 0.001, 154.8, 73.0, 4.4, 100.9, '#c4cfdf'],
  ['Uranus', 'Ariel', 578.9, 83.5, 190929, 0.001, 9.6, 193.5, 0.0, 0.0, '#c4dfeb'],
  ['Uranus', 'Umbriel', 584.7, 85.1, 265986, 0.004, 183.4, 253.0, 0.1, 174.8, '#8e929e'],
  ['Uranus', 'Titania', 788.9, 226.9, 436298, 0.002, 184.0, 68.1, 0.1, 29.5, '#b0b3bb'],
  ['Uranus', 'Oberon', 761.4, 205.3, 583511, 0.002, 132.2, 143.6, 0.1, 76.8, '#b5abb0'],
  ['Neptune', 'Proteus', 208.0, 2.58342, 117700, 0.001, 357.2, 297.4, 0.6, 355.5, '#959ca7'],
  ['Neptune', 'Triton', 1352.6, 1428.49546, 354800, 0.0, 0.0, 63.0, 157.3, 177.7, '#ccc7c1'],
].map(([parent,name,radius,gm,a,e,argument,anomaly,inclination,node,color])=>
  ({parent,name,radius,gm,a,e,argument,anomaly,inclination,node,color}));
