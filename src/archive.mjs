import {names,sites,stations,l1Stations,scenarios} from './stock.mjs';
import {cells,weightHistogram,fmt,num,rectangle} from './geometry.mjs';
import {replay,seal} from './journal.mjs';
import {begin,readNext,receipt} from './receiver.mjs';
import {beginL1,readNextL1,l1Receipt} from './l1receiver.mjs';
import {evaluate,dualLimits} from './dual.mjs';
import {limits} from './orders.mjs';
export function save(s,raw,runs,selected,adopted,samples,dualRaw=null,l1Runs=[],selectedL1=null,dualAdopted=null){return {format:'cell-loom-v1',session:s,limits:limits(raw),runs,selected,adopted,samples,dualLimits:dualRaw?dualLimits(dualRaw):null,l1Runs,selectedL1,dualAdopted};}
export function restore(raw){
    if(raw?.format!=='cell-loom-v1'||!Array.isArray(raw.runs)||!Array.isArray(raw.samples))throw Error('不明原班档');
    const session=replay(raw.session),lim=limits(raw.limits);if(raw.runs.length>3||new Set(raw.runs.map(r=>r.station)).size!==raw.runs.length)throw Error('重复本地台证');
    const runs=raw.runs.map(r=>{let v=begin(session,r.station);for(const _ of r.rows)v=readNext(session,v);if(JSON.stringify(v)!==JSON.stringify(r))throw Error('实密度片或原封不符');return v;});
    if(raw.selected!==null&&!runs.some(r=>r.station===raw.selected))throw Error('接台号不符');
    const samples=raw.samples.map(x=>{let s=replay(x);seal(s);return s;});
    if(raw.adopted!==null){const a=raw.adopted;if(!Array.isArray(a)||a.length!==5||session.weights.some((w,i)=>a[i]!==w))throw Error('工单与真实已锁权不符');}
    // L1 复验台族：独立重放，换原件/改实片/串台均不得沿用旧签
    const l1Runs=Array.isArray(raw.l1Runs)?raw.l1Runs:[];
    if(l1Runs.length>3||new Set(l1Runs.map(r=>r.station)).size!==l1Runs.length)throw Error('重复 L1 台证');
    const l1Replay=l1Runs.map(r=>{let v=beginL1(session,r.station);for(const _ of r.rows)v=readNextL1(session,v);if(JSON.stringify(v)!==JSON.stringify(r))throw Error('L1 实片、逐域顶点或原封不符');return v;});
    if(raw.selectedL1!==null&&raw.selectedL1!==undefined&&!l1Replay.some(r=>r.station===raw.selectedL1))throw Error('L1 接台号不符');
    const dLim=raw.dualLimits?dualLimits(raw.dualLimits):null;
    let dualAdopted=null;
    if(raw.dualAdopted!==null&&raw.dualAdopted!==undefined){
        const a=raw.dualAdopted;
        if(!Array.isArray(a)||a.length!==5||session.weights.some((w,i)=>a[i]!==w))throw Error('双工单与真实已锁权不符');
        dualAdopted=a;
    }
    return {session,limits:lim,runs,selected:raw.selected,adopted:raw.adopted,samples,dLim,l1Runs:l1Replay,selectedL1:raw.selectedL1??null,dualAdopted};
}
const csv=(h,rs)=>[h,...rs].map(r=>r.map(v=>v===null?'':String(v)).join(',')).join('\n')+'\n';
export function weightCSV(s){return csv(['lot','seal','site','weight','fee','total'],s.entries.map(r=>[s.lot,s.weights.length===5?seal(s):'',r.site,r.weight,r.fee,r.total]));}
export function cellCSV(s){return csv(['lot','source','site','area','vertices'],cells(s.weights).map(c=>[s.lot,seal(s),names[c.site],fmt(c.area),c.poly.map(p=>p.map(fmt).join(':')).join('|')]));}
export function receiptCSV(s,run){const r=receipt(s,run);return csv(['source','station','row','bounds','extra_density','area','A','B','C','D','E','result'],run.rows.map(v=>[run.source,stations[run.station].serial,v.ordinal,v.rect?.join(':')??null,v.delta,v.area,...(v.contribution?.map(fmt)??Array(5).fill(null)),r.status]));}
// 双情景共同工单原票：同一份权、两情景逐域真实质量、各自 L1、实际费用与最坏情景
export function dualOrderCSV(s,weights){
    const r=evaluate(weights);
    const head=['lot','seal','weights','cost','scenario','base_A','base_B','base_C','base_D','base_E','mass_A','mass_B','mass_C','mass_D','mass_E','L1','worst'];
    const rows=Object.keys(scenarios).map(k=>[s.lot,seal(s),weights.join(';'),r.cost,k,...r.scenarios[k].base.map(fmt),...r.scenarios[k].mass.map(fmt),fmt(r.scenarios[k].loss),r.worst]);
    return csv(head,rows);
}
// L1 复验回执：每片真矩形、与每实域相交的真实顶点/面积、每域真实质量与当地 L1
export function l1ReceiptCSV(s,run){
    const t=l1Receipt(s,run);const serial=l1Stations[run.station].serial;
    const head=['source','station','row','bounds','extra_density','rect_area','site','intersection_area','intersection_vertices'];
    const rows=[];
    for(const r of run.rows){
        if(!r.parts){rows.push([run.source,serial,r.ordinal,null,null,null,'遮读',null,null]);continue;}
        for(const p of r.parts)rows.push([run.source,serial,r.ordinal,r.rect.join(':'),r.delta,r.area,names[p.site],fmt(p.area),p.poly.length?p.poly.map(q=>q.map(fmt).join(':')).join('|'):'空域']);
    }
    const sumRows=[['SUMMARY','station','status','total_mass','L1','mass_A','mass_B','mass_C','mass_D','mass_E'],[run.source,serial,t.status,fmt(t.total),fmt(t.loss),...t.mass.map(fmt)]];
    return csv(head,rows)+'\n'+csv(sumRows[0],sumRows.slice(1));
}
export function oldPlot(canvas,w){const ctx=canvas.getContext('2d');ctx.fillStyle='#26274d';ctx.fillRect(0,0,320,200);for(const [v,count] of weightHistogram(w)){ctx.fillStyle='#ccd07e';ctx.fillRect(12+Number(v)*9,178-count*28,7,count*28);}ctx.fillStyle='#e5e3ce';ctx.fillRect(9,181,300,2);}
const colors=['#f4ba97','#e5d184','#9ed0ab','#9abcdd','#ccadde'];
export function drawCells(canvas,w){const ctx=canvas.getContext('2d');const scale=canvas.width/8;ctx.fillStyle='#f2f0df';ctx.fillRect(0,0,canvas.width,canvas.height);if(w.length===5)for(const c of cells(w)){if(c.area[0]===0)continue;ctx.fillStyle=colors[c.site];ctx.strokeStyle='#514b60';ctx.lineWidth=2;ctx.beginPath();c.poly.forEach(([x,y],i)=>i?ctx.lineTo(num(x)*scale,num(y)*scale):ctx.moveTo(num(x)*scale,num(y)*scale));ctx.closePath();ctx.fill();ctx.stroke();}for(const [i,[x,y]] of sites.entries()){ctx.fillStyle='#303654';ctx.beginPath();ctx.arc(x*scale,y*scale,6,0,Math.PI*2);ctx.fill();ctx.font='bold 18px system-ui';ctx.fillText(names[i],x*scale+9,y*scale+4);}}
