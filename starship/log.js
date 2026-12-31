// The Space Devs, Launch Library 2, snapshot 30 Dec 2026.
// /2.3.0/launches/previous/?search=starship&limit=20&mode=detailed
// Use the landing descriptions for diverted and hard splashdowns.
export const records = [
  {"id":1,"start":"2023-04-20T13:33:09Z","pad":1,"booster":"B7","ship":"S24","lower":"loss","upper":"loss","catalog":"https://ll.thespacedevs.com/2.3.0/launches/e32d375f-0d6e-4e54-b4f2-2b49db657fca/","orbit":null},
  {"id":2,"start":"2023-11-18T13:02:50Z","pad":1,"booster":"B9","ship":"S25","lower":"loss","upper":"loss","catalog":"https://ll.thespacedevs.com/2.3.0/launches/04b91bb8-38a7-4868-b025-4bbe05d1fbfe/","orbit":null},
  {"id":3,"start":"2024-03-14T13:25:00Z","pad":1,"booster":"B10","ship":"S28","lower":"loss","upper":"loss","catalog":"https://ll.thespacedevs.com/2.3.0/launches/c0d90c60-4961-470a-a6d7-804b3bf4b012/","orbit":null},
  {"id":4,"start":"2024-06-06T12:50:00Z","pad":1,"booster":"B11","ship":"S29","lower":"sea","upper":"sea","catalog":"https://ll.thespacedevs.com/2.3.0/launches/2b1b756f-7207-4781-a874-aed61b38463d/","orbit":null},
  {"id":5,"start":"2024-10-13T12:25:00Z","pad":1,"booster":"B12","ship":"S30","lower":"return","upper":"sea","catalog":"https://ll.thespacedevs.com/2.3.0/launches/83ba001e-9bca-48ac-84cb-ccea96bfe9c1/","orbit":null},
  {"id":6,"start":"2024-11-19T22:00:00Z","pad":1,"booster":"B13","ship":"S31","lower":"divert","upper":"sea","catalog":"https://ll.thespacedevs.com/2.3.0/launches/da9a0172-062c-4b29-81d8-acf777d3777f/","orbit":null},
  {"id":7,"start":"2025-01-16T22:37:00Z","pad":1,"booster":"B14","ship":"S33","lower":"return","upper":"loss","catalog":"https://ll.thespacedevs.com/2.3.0/launches/c5566f6e-606e-4250-b8f4-477c5d82c798/","orbit":null},
  {"id":8,"start":"2025-03-06T23:30:00Z","pad":1,"booster":"B15","ship":"S34","lower":"return","upper":"loss","catalog":"https://ll.thespacedevs.com/2.3.0/launches/a2b94add-d1e8-4b1d-9f25-afe7904580d3/","orbit":null},
  {"id":9,"start":"2025-05-27T23:36:00Z","pad":1,"booster":"B14","ship":"S35","lower":"loss","upper":"loss","catalog":"https://ll.thespacedevs.com/2.3.0/launches/ef9b458b-bebf-4eb6-b970-8d77998616f3/","orbit":null},
  {"id":10,"start":"2025-08-26T23:30:00Z","pad":1,"booster":"B16","ship":"S37","lower":"sea","upper":"sea","catalog":"https://ll.thespacedevs.com/2.3.0/launches/fc1dafd8-bcb0-4e77-8ba9-2d03134f04e4/","orbit":null},
  {"id":11,"start":"2025-10-13T23:23:41Z","pad":1,"booster":"B15","ship":"S38","lower":"sea","upper":"sea","catalog":"https://ll.thespacedevs.com/2.3.0/launches/41068e09-4097-448f-ac7c-421c19b6aab9/","orbit":null},
  {"id":12,"start":"2026-05-22T22:30:24Z","pad":2,"booster":"B19","ship":"S39","lower":"loss","upper":"sea","catalog":"https://ll.thespacedevs.com/2.3.0/launches/ed83366c-872c-4484-97c1-bc74832304fc/","orbit":null},
  {"id":13,"start":"2026-07-24T22:51:00Z","pad":2,"booster":"B20","ship":"S40","lower":"hard","upper":"sea","catalog":"https://ll.thespacedevs.com/2.3.0/launches/ac897b9f-44d2-4ff4-8416-1a0a076e98a2/","orbit":null},
  {"id":14,"start":"2026-09-28T12:48:59Z","pad":2,"booster":"B21","ship":"S41","lower":"sea","upper":"sea","catalog":"https://ll.thespacedevs.com/2.3.0/launches/7d1afb26-6f9c-429b-9ccf-29012fd1e519/","orbit":"2026-225"},
  {"id":15,"start":"2026-11-13T22:47:36Z","pad":2,"booster":"B22","ship":"S42","lower":"divert","upper":"return","catalog":"https://ll.thespacedevs.com/2.3.0/launches/0f867f0c-5422-4d44-93b8-d7faaae7019b/","orbit":"2026-256"},
  {"id":16,"start":"2026-12-21T21:13:57Z","pad":2,"booster":"B23","ship":"S43","lower":"return","upper":"return","catalog":"https://ll.thespacedevs.com/2.3.0/launches/82873f6f-dc68-46bd-a3cb-456a3871ed27/","orbit":"2026-292"},
];

const highlights = [
  ['First integrated ascent','Several engines shut down during the climb. The stack lost control before the two stages could separate, and the flight termination system ended the test.'],
  ['Hot staging in flight','The ship lit its engines while still attached to Super Heavy. The stages separated, but the booster broke up during boostback and the ship was lost late in ascent.'],
  ['First coast in space','The upper stage reached its planned suborbital trajectory. The booster’s landing burn failed and contact with the ship ended during reentry over the Indian Ocean.'],
  ['Both stages reach the water','Super Heavy made a soft splashdown in the Gulf of Mexico. The ship survived reentry despite flap damage and completed a landing burn over the Indian Ocean.'],
  ['First tower catch','The launch tower caught Booster 12 on its return to Starbase. Ship 30 crossed the Indian Ocean and splashed down after reentry.'],
  ['An engine restarts in space','The ship relit a Raptor engine during its coast and later splashed down in the Indian Ocean. The booster diverted to the Gulf instead of attempting a tower catch.'],
  ['First flight of the upgraded ship','The tower caught Booster 14, but the ship lost its engines late in the climb. The stages had very different outcomes on the same flight.'],
  ['Second consecutive ship loss','The booster returned to the tower. About eight minutes into the flight, four of the ship’s six engines shut down and the vehicle began an uncontrolled roll.'],
  ['First Super Heavy reflight','Booster 14 flew again after its Flight 7 catch. The booster broke up during its return. A leak left Ship 35 unable to control its orientation for reentry.'],
  ['Payload door opens in space','Ship 37 released eight Starlink simulators, restarted a Raptor and returned to the Indian Ocean. Super Heavy made a planned water landing.'],
  ['A second booster flies again','Booster 15 returned to flight after its Flight 8 catch. Both stages completed their planned splashdowns, closing the second generation of ship tests.'],
  ['V3 and the second launch pad','The first V3 stack left Starbase’s second orbital pad. Super Heavy was lost after an abnormal boostback. The ship completed a soft splashdown and exploded afterward.'],
  ['Testing heat shield inspection','The payload experiment used camera-equipped satellites to inspect the thermal protection tiles. The ship made a soft splashdown. The booster hit the water at higher speed than planned.'],
  ['First Starlink delivery to orbit','Ship 41 deployed Starlink Group 31-1 into low Earth orbit and returned to the Pacific Ocean. Its booster completed a soft splashdown in the Gulf.'],
  ['The ship returns to Starbase','After deploying Starlink Group 31-2, Ship 42 returned to the launch site. The booster diverted to the Gulf after its return attempt was called off.'],
  ['Both stages return to Starbase','Booster 23 returned to the launch site after separation. Ship 43 deployed Starlink Group 31-3, then came back to Starbase the following day.']
];

export const outcomes = {
  return:['Starbase return','◆'], sea:['Soft splashdown','≈'], divert:['Diverted to sea','↘'],
  hard:['Hard splashdown','!'], loss:['Vehicle lost','×']
};
export const flights=records.map((r,i)=>{
  const prior=records.slice(0,i).find(f=>f.booster===r.booster);
  const gap=i?(Date.parse(r.start)-Date.parse(records[i-1].start))/86400000:null;
  const [title,summary]=highlights[i];
  return {...r,title,summary,prior:prior?.id,gap};
});

export function subset(key) {
  return flights.filter(f=>{
    switch(key){
      case 'reuse': return !!f.prior;
      case 'return': return f.lower==='return'||f.upper==='return';
      case 'orbit': return !!f.orbit;
      case 'loss': return f.lower==='loss'||f.upper==='loss';
      default: return !key||f.start.startsWith(key);
    }
  });
}
