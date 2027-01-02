import {$,button,el} from '../labs/common.js';
import {partList} from './operations.js';

const svg=$('vehicle'),ns='http://www.w3.org/2000/svg';
const parts=[];
function group(part,shape){
  const g=document.createElementNS(ns,'g');
  g.innerHTML=shape;
  g.setAttribute('role','button');
  g.setAttribute('aria-label',partList[part][0]);
  g.setAttribute('tabindex','0');
  g.addEventListener('click',()=>inspect(part));
  g.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();inspect(part);}
  });
  svg.append(g);
  parts[part]=g;
}
// Fixed engineering illustration. Only the upper assembly changes between configurations.
group(0,'<path fill="url(#steel)" d="M148 100V81l16-24 3-40 3 40 16 24v19Z"/><path fill="#263c53" d="M161 58h12v5h-12zM148 89h38v7h-38z"/>');
group(1,'<path fill="url(#steel)" d="M148 100h38v17l10 19v46h-58v-46l10-19Z"/><path fill="#1d2e44" d="M138 138h58v8h-58zM138 171h58v8h-58z"/>');
group(2,'<rect x="138" y="182" width="58" height="82" fill="url(#foam)"/><rect x="138" y="244" width="58" height="20" fill="url(#rib)"/><path d="M139 192h56m-56 43h56" stroke="#ffcfa9" opacity=".65"/>');
group(3,'<rect x="138" y="264" width="58" height="200" fill="url(#foam)"/><path d="M145 265v180l6 8m-4-188v178" fill="none" stroke="#ffca86"/><path stroke="#924224" d="M138 275h58m-58 38h58m-58 38h58m-58 38h58m-58 38h58"/>');
group(4,[109,200].map(x=>'<g transform="translate('+x+' 0)"><path fill="url(#steel)" d="M0 252l12-45 12 45v201l5 20H-5l5-20Z"/><path fill="#29384a" d="M0 253h24v9H0zM0 438h24v8H0zM-4 468h32v7H-4z"/><path stroke="#596572" d="M0 285h24M0 324h24M0 363h24M0 402h24"/></g>').join(''));
group(5,'<path fill="url(#steel)" d="M138 453h58v18h-58z"/>'+[140,154,168,182].map(x=>'<path fill="url(#nozzle)" d="M'+x+' 490l3-19h7l3 19Z"/>').join(''));
const buttons=partList.map(([name],i)=>{
  const b=button(name,()=>inspect(i));
  b.prepend(el('span','0'+(i+1)));
  $('parts').append(b);
  return b;
});
let current=3;
export function inspect(i){
  const test=$('configuration').value==='test';
  current=test&&i<2?3:i;
  parts.forEach((g,j)=>{
    const hidden=test&&j<2;
    g.style.display=hidden?'none':'';
    buttons[j].disabled=hidden;
    for(const node of [g,buttons[j]])node.setAttribute('aria-pressed',String(j===current));
  });
  svg.setAttribute('viewBox',test?'55 160 225 355':'42 0 250 515');
  $('part-title').textContent=partList[current][1];
  $('part-note').textContent=partList[current][2];
}
$('configuration').onchange=()=>inspect(current);
inspect(current);
