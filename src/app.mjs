import {names,sites,rates,available,samples as stock,stations} from './stock.mjs';
import {cells,difference,fmt,num,frac,cmp} from './geometry.mjs';
import {orders,limits} from './orders.mjs';
import {blank,lock,seal} from './journal.mjs';
import {begin,readNext,receipt} from './receiver.mjs';
import {save,restore,drawCells,oldPlot,weightCSV,cellCSV,receiptCSV} from './archive.mjs';
const $=id=>document.getElementById(id);const fresh=()=>`CL-${Array.from(crypto.getRandomValues(new Uint32Array(2)),n=>n.toString(36)).join('').toUpperCase()}`;
let s=blank('corner',fresh()),lim={cost:7,loss:7},runs=[],selected=null,adopted=null,samples=[],offers=[];
const full=()=>s.weights.length===5;const current=()=>runs.find(x=>x.station===selected);
function act(fn){try{fn();$('message').textContent='';render();}catch(e){$('message').textContent=e.message;}}
function download(name,content,type='text/csv'){const u=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
function doLock(v){const i=s.weights.length;s=lock(s,v,lim);if(adopted&&adopted[i]!==v)adopted=null;}
function renderPhysical(){
    $('mode').value=s.mode;$('stock-guide').textContent=`原板 ${s.mode} · 原图例 ${stock[s.mode].join(' / ')} · 本班 ${s.lot}`;
    $('named').innerHTML=names.map((n,i)=>`<div class="tile ${i<s.weights.length?'locked':i===s.weights.length?'next':''}"><strong>${n}</strong><small>(${sites[i]})</small><div>${s.weights[i]??'未锁'}</div><small>${s.mode==='work'?rates[i]+'币/4':'原样'}</small></div>`).join('');
    const v=s.mode==='work'?available:Array.from({length:31},(_,i)=>i);$('value').innerHTML=v.map(x=>`<option value="${x}">${x}</option>`).join('');if(!full())$('value').value=String(stock[s.mode][s.weights.length]);
    $('value').disabled=full();$('lock').disabled=full();$('keep').disabled=!full();$('cellcsv').disabled=!full();$('truepng').disabled=!full();
    $('physical').textContent=`已实际锁 ${s.weights.length}/5 · 已花 ${s.spent} 币${full()?' · 实封 '+seal(s):''}`;
    drawCells($('cells'),s.weights);oldPlot($('old'),s.weights);
    if(full()){
      const a=cells(s.weights);$('areas').innerHTML=a.map(c=>`<tr><td>${names[c.site]}</td><td>${fmt(c.area)} (${num(c.area).toFixed(4)})</td><td>${c.poly.map(p=>p.map(fmt).join(',')).join(' | ')||'空域'}</td></tr>`).join('');$('area-result').textContent=`非零实际域 ${a.filter(c=>c.area[0]>0).length}/5 · 合计64 · L1 ${fmt(difference(a.map(c=>c.area)))}`;
    }else{$('areas').innerHTML='';$('area-result').textContent='待五个实权全锁，未锁不算正式分区。';}
    $('samples').innerHTML=samples.map(t=>{const a=cells(t.weights);return `<p>${t.mode} · ${seal(t)} · ${a.map(c=>fmt(c.area)).join(' / ')} · 非零${a.filter(c=>c.area[0]>0).length}</p>`;}).join('');
}
function renderOrders(){
    $('cost-limit').value=lim.cost;$('loss-limit').value=lim.loss;
    const data=orders(s,lim);offers=data.front;$('plan-read').textContent=s.mode!=='work'?'班用空盘才开始工单':full()?'五权已实锁完成':`${data.eligible.length} 可行 · ${offers.length} 非劣${offers.length?'':' · 硬线无可续，原权保留'}`;
    $('orders').innerHTML=offers.map((o,i)=>`<div class="order"><strong>${o.cost} 币 · L1 ${fmt(o.loss)}</strong><p>${o.weights.join(' / ')}</p><p>实域 ${o.areas.map(fmt).join(' / ')}</p><button data-adopt="${i}">采用</button></div>`).join('');
    $('adopted').textContent=adopted?`已采用 ${adopted.join(' / ')} · 真实待锁 ${adopted.slice(s.weights.length).join(' / ')||'已全锁'}`:'尚未采用';$('next').disabled=!adopted||full();$('drop').disabled=!adopted;
}
function renderGate(){const r=current();$('begin').disabled=!full();$('readnext').disabled=!r||r.rows.length===2;$('gatecsv').disabled=!r;
    if(r){const t=receipt(s,r);$('receiver-status').textContent=`原封 ${r.source} · ${stations[r.station].serial} · 旧总量 ${t.known?'80 / 收':'待补'} · 实 ${({accept:'收',reject:'退',pending:'待补'})[t.status]}`;$('mass').textContent=`${t.known?'实际':'当前已证'}质量 ${t.mass.map((m,i)=>`${names[i]} ${fmt(m)}`).join(' · ')}`;$('readings').innerHTML=r.rows.map(row=>`<tr><td>${row.ordinal}</td><td>${row.rect?row.rect.join(':')+' / +1':'实片遮读'}</td>${(row.contribution||Array(5).fill(null)).map(a=>`<td>${a?fmt(a):'缺'}</td>`).join('')}</tr>`).join('');}else{$('receiver-status').textContent='实权全锁后可独立接台';$('mass').textContent='';$('readings').innerHTML='';}
    $('receipts').innerHTML=runs.map(x=>`<button data-receipt="${x.station}">${stations[x.station].serial} · ${x.rows.length}/2</button>`).join('');}
function render(){renderPhysical();renderOrders();renderGate();}
$('new').onclick=()=>act(()=>{s=blank($('mode').value,fresh());runs=[];selected=null;adopted=null;});$('lock').onclick=()=>act(()=>doLock(Number($('value').value)));$('keep').onclick=()=>act(()=>{if(!samples.some(x=>seal(x)===seal(s)))samples.push(s);});
$('limits').onsubmit=e=>{e.preventDefault();act(()=>{lim=limits({cost:$('cost-limit').valueAsNumber,loss:$('loss-limit').valueAsNumber});});};$('orders').onclick=e=>{if(e.target.dataset.adopt!==undefined)act(()=>{adopted=offers[Number(e.target.dataset.adopt)].weights;});};$('next').onclick=()=>act(()=>doLock(adopted[s.weights.length]));$('drop').onclick=()=>act(()=>{adopted=null;});
$('begin').onclick=()=>act(()=>{selected=$('station').value;if(!current())runs.push(begin(s,selected));});$('readnext').onclick=()=>act(()=>{const r=current();runs=runs.map(x=>x===r?readNext(s,r):x);});$('receipts').onclick=e=>{if(e.target.dataset.receipt)act(()=>{selected=e.target.dataset.receipt;});};
$('oldpng').onclick=()=>$('old').toBlob(b=>download('old-weights.png',b,'image/png'));$('truepng').onclick=()=>$('cells').toBlob(b=>download('true-cells.png',b,'image/png'));$('weightcsv').onclick=()=>download('weights.csv',weightCSV(s));$('cellcsv').onclick=()=>download('cells.csv',cellCSV(s));$('gatecsv').onclick=()=>download('density.csv',receiptCSV(s,current()));
$('save').onclick=()=>download('cell-shift.json',JSON.stringify(save(s,lim,runs,selected,adopted,samples),null,2),'application/json');$('open').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const raw=JSON.parse(await file.text());act(()=>{const t=restore(raw);s=t.session;lim=t.limits;runs=t.runs;selected=t.selected;adopted=t.adopted;samples=t.samples;});}catch(err){$('message').textContent=err.message;}finally{e.target.value='';}};
render();
