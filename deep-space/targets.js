// Only accept missions with a known JPL spacecraft ID. No caller-supplied URLs or dates.
const missions = new Set([499,-9,-21,-211,-231,-31,-32,-43,-49,-61,-62,-64,-74,-76,-79,-82,-85,-95,-98,-110,-111,-112,-113,
  -121,-143,-144,-146,-151,-155,-159,-168,-170,-189,-202,-203,-227,-234,-236,-253,-255]);

// A DSN contact ID is not always a Horizons target. In particular, CAPS -176
// would resolve to a GRAIL launch stage. Keep unsupported contacts visible.
export const hasEphemeris=id=>missions.has(id);
export const contactNames={LUCY:'Lucy',EMM:'Hope (EMM)',KPLO:'Danuri',CAPS:'CAPSTONE'};
