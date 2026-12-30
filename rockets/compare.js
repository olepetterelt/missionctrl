import { $, el, setQuery } from '../labs/common.js';

export function compare(rockets,open) {
  const left=$('vehicle-a'),right=$('vehicle-b');
  const params=new URLSearchParams(location.search);
  const find=name=>rockets.find(r=>r.name===name);
  for(const r of rockets) {
    left.append(new Option(r.name,r.name));
    right.append(new Option(r.name,r.name));
  }
  left.value=find(params.get('a'))?.name||'SLS Block 1';
  right.value=find(params.get('b'))?.name||'Falcon Heavy';
  const number=s=>parseFloat(String(s).replaceAll(',',''));
  function render(save=true){
    const pair=[find(left.value),find(right.value)];
    if(save)setQuery({a:left.value,b:right.value});
    $('label-a').textContent=pair[0].name;
    $('label-b').textContent=pair[1].name;
    $('campaign').hidden=!pair.some(r=>r.name.startsWith('SLS')||r.name==='Starship');
    $('comparison').replaceChildren(...[
      ['Operator','operator'],['Status','status'],['Height','height',true],
      ['Liftoff thrust','thrust',true],['Low Earth orbit','leo',true],
      ['Transfer orbit (GTO)','gto',true],['Stages','stages'],['First flight','firstFlight']
    ].map(([label,key,bars])=>{
      const row=el('tr');row.append(el('td',label));
      const max=Math.max(...pair.map(r=>number(r[key])));
      for(const rocket of pair){
        const td=el('td',rocket[key]);
        if(bars&&max>0){
          const track=el('div',null,'value'),line=el('i');
          line.style.width=100*number(rocket[key])/max+'%';
          track.append(line);td.append(track);
        }
        row.append(td);
      }
      return row;
    }));
  }
  $('details-a').onclick=()=>open(find(left.value));
  $('details-b').onclick=()=>open(find(right.value));
  $('swap').onclick=()=>{[left.value,right.value]=[right.value,left.value];render();};
  left.onchange=right.onchange=()=>render();
  render(false);
}
