import {l1Stations,l1AcceptLoss} from './stock.mjs';
import {cells,area as polyArea,add,sub,abs as rAbs,frac,cmp,zero} from './geometry.mjs';
import {seal} from './journal.mjs';

const TARGET=frac(16);
const l1Of=m=>m.reduce((s,x)=>add(s,rAbs(sub(x,TARGET))),zero);

// 每台独立开台：只记同源封，不沿用工单预演或旧签
export function beginL1(s,station){
    if(!Object.hasOwn(l1Stations,station))throw Error('不明 L1 复验台');
    return {kind:'l1',source:seal(s),station,rows:[]};
}

// 实读下一密度片：用当前原封的真实幂域与当地实读矩形现场裁切，产出逐域顶点/面积
export function readNextL1(s,run){
    if(run.kind!=='l1'||run.source!==seal(s)||run.rows.length>=2)throw Error('原封不符或密度片已读尽');
    const rect=l1Stations[run.station].parts[run.rows.length];
    const row={ordinal:run.rows.length+1,rect,delta:rect?1:null,area:rect?(rect[2]-rect[0])*(rect[3]-rect[1]):null,parts:null};
    if(rect){
        row.parts=cells(s.weights,rect).map(c=>({site:c.site,poly:c.poly,area:polyArea(c.poly)}));
    }
    return {...run,rows:[...run.rows,row]};
}

// 底密度1全域真实域 + 每片实读相交面积；两片未读尽或被遮读则待补
export function l1Receipt(s,run){
    const baseCells=cells(s.weights);
    const base=baseCells.map(c=>c.area);
    const mass=[...base];
    for(const r of run.rows)if(r.parts)for(const p of r.parts)mass[p.site]=add(mass[p.site],p.area);
    const complete=run.rows.length===2&&run.rows.every(r=>r.rect!==null);
    const loss=l1Of(mass);
    let status='pending';
    if(complete)status=cmp(loss,frac(l1AcceptLoss))<=0?'accept':'reject';
    return {status,base,mass,loss,known:complete,total:mass.reduce((x,y)=>add(x,y),zero)};
}
