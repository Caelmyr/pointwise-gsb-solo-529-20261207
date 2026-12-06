import {stations} from './stock.mjs';
import {areas,add,frac,cmp,zero} from './geometry.mjs';
import {seal} from './journal.mjs';
export function begin(s,station){if(!Object.hasOwn(stations,station))throw Error('不明本地密度台');return {source:seal(s),station,rows:[]};}
export function readNext(s,run){
    if(run.source!==seal(s)||run.rows.length>=2)throw Error('原封不符或密度片已读尽');
    const rect=stations[run.station].parts[run.rows.length],row={ordinal:run.rows.length+1,rect,delta:rect?1:null,area:rect?(rect[2]-rect[0])*(rect[3]-rect[1]):null,contribution:rect?areas(s.weights,rect):null};
    return {...run,rows:[...run.rows,row]};
}
export function receipt(s,run){
    const base=areas(s.weights),mass=[...base];
    for(const r of run.rows)if(r.contribution)r.contribution.forEach((x,i)=>{mass[i]=add(mass[i],x);});
    if(run.rows.length!==2||run.rows.some(r=>r.rect===null))return {status:'pending',base,mass,known:false,legacy:'pending'};
    return {status:mass.every(m=>cmp(m,frac(14))>=0)?'accept':'reject',base,mass,known:true,legacy:'accept'};
}
