import {names,sites,stations} from './stock.mjs';
import {cells,weightHistogram,fmt,num,rectangle} from './geometry.mjs';
import {replay,seal} from './journal.mjs';
import {begin,readNext,receipt} from './receiver.mjs';
import {limits} from './orders.mjs';
export function save(s,raw,runs,selected,adopted,samples){return {format:'cell-loom-v1',session:s,limits:limits(raw),runs,selected,adopted,samples};}
export function restore(raw){
    if(raw?.format!=='cell-loom-v1'||!Array.isArray(raw.runs)||!Array.isArray(raw.samples))throw Error('不明原班档');
    const session=replay(raw.session),lim=limits(raw.limits);if(raw.runs.length>3||new Set(raw.runs.map(r=>r.station)).size!==raw.runs.length)throw Error('重复本地台证');
    const runs=raw.runs.map(r=>{let v=begin(session,r.station);for(const _ of r.rows)v=readNext(session,v);if(JSON.stringify(v)!==JSON.stringify(r))throw Error('实密度片或原封不符');return v;});
    if(raw.selected!==null&&!runs.some(r=>r.station===raw.selected))throw Error('接台号不符');
    const samples=raw.samples.map(x=>{let s=replay(x);seal(s);return s;});
    if(raw.adopted!==null){const a=raw.adopted;if(!Array.isArray(a)||a.length!==5||session.weights.some((w,i)=>a[i]!==w))throw Error('工单与真实已锁权不符');}
    return {session,limits:lim,runs,selected:raw.selected,adopted:raw.adopted,samples};
}
const csv=(h,rs)=>[h,...rs].map(r=>r.map(v=>v===null?'':String(v)).join(',')).join('\n')+'\n';
export function weightCSV(s){return csv(['lot','seal','site','weight','fee','total'],s.entries.map(r=>[s.lot,s.weights.length===5?seal(s):'',r.site,r.weight,r.fee,r.total]));}
export function cellCSV(s){return csv(['lot','source','site','area','vertices'],cells(s.weights).map(c=>[s.lot,seal(s),names[c.site],fmt(c.area),c.poly.map(p=>p.map(fmt).join(':')).join('|')]));}
export function receiptCSV(s,run){const r=receipt(s,run);return csv(['source','station','row','bounds','extra_density','area','A','B','C','D','E','result'],run.rows.map(v=>[run.source,stations[run.station].serial,v.ordinal,v.rect?.join(':')??null,v.delta,v.area,...(v.contribution?.map(fmt)??Array(5).fill(null)),r.status]));}
export function oldPlot(canvas,w){const ctx=canvas.getContext('2d');ctx.fillStyle='#26274d';ctx.fillRect(0,0,320,200);for(const [v,count] of weightHistogram(w)){ctx.fillStyle='#ccd07e';ctx.fillRect(12+Number(v)*9,178-count*28,7,count*28);}ctx.fillStyle='#e5e3ce';ctx.fillRect(9,181,300,2);}
const colors=['#f4ba97','#e5d184','#9ed0ab','#9abcdd','#ccadde'];
export function drawCells(canvas,w){const ctx=canvas.getContext('2d');const scale=canvas.width/8;ctx.fillStyle='#f2f0df';ctx.fillRect(0,0,canvas.width,canvas.height);if(w.length===5)for(const c of cells(w)){if(c.area[0]===0)continue;ctx.fillStyle=colors[c.site];ctx.strokeStyle='#514b60';ctx.lineWidth=2;ctx.beginPath();c.poly.forEach(([x,y],i)=>i?ctx.lineTo(num(x)*scale,num(y)*scale):ctx.moveTo(num(x)*scale,num(y)*scale));ctx.closePath();ctx.fill();ctx.stroke();}for(const [i,[x,y]] of sites.entries()){ctx.fillStyle='#303654';ctx.beginPath();ctx.arc(x*scale,y*scale,6,0,Math.PI*2);ctx.fill();ctx.font='bold 18px system-ui';ctx.fillText(names[i],x*scale+9,y*scale+4);}}
