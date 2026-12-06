import {available,rates,scenarios,dualDefaultLimits} from './stock.mjs';
import {areas,add,sub,abs as rAbs,frac,cmp,num,zero} from './geometry.mjs';

export const TARGET=frac(16);
export const MIN_AREA=frac(1);

export function dualLimits(raw){
    if(!raw||!Number.isInteger(raw.cost)||raw.cost<0||raw.cost>40||!Number.isFinite(raw.loss)||raw.loss<0||raw.loss>128)throw Error('双工单班限数值错误');
    return {cost:raw.cost,loss:raw.loss};
}
export const defaultDualLimits=()=>({...dualDefaultLimits});
export const dualCost=weights=>weights.reduce((c,w,i)=>c+w/4*rates[i],0);
const l1Of=m=>m.reduce((s,x)=>add(s,rAbs(sub(x,TARGET))),zero);

// 一个情景：底密度1全域质量（实域原面积）+ 两片密度+1矩形与五实域相交面积
export function scenarioResult(weights,parts){
    const base=areas(weights);
    const mass=[...base];
    const partsCalc=parts.map(r=>{
        const intersect=areas(weights,r);
        intersect.forEach((x,i)=>{mass[i]=add(mass[i],x);});
        return {rect:r,delta:1,intersect};
    });
    return {base,mass:mass.map(m=>({value:m})),parts:partsCalc,loss:l1Of(mass)};
}

// 同一件共同工单：同一份实际权贯穿两个情景，不能按情景分别选权
export function evaluate(weights){
    const out={};
    for(const key of Object.keys(scenarios)){
        const r=scenarioResult(weights,scenarios[key].parts);
        out[key]={base:r.base,mass:r.mass.map(x=>x.value),parts:r.parts,loss:r.loss};
    }
    const keys=Object.keys(out);
    let worst=keys[0];
    for(const k of keys.slice(1))if(cmp(out[k].loss,out[worst].loss)>0)worst=k;
    return {weights,cost:dualCost(weights),scenarios:out,worst,risk:out[worst].loss};
}

function* openChoices(prefix){if(prefix.length===5){yield prefix;return;}for(const w of available)yield*openChoices([...prefix,w]);}

// 工单从当前已真锁权与实际已付费用继续算；预演不改任何实锁
export function dualOrders(s,raw){
    const lim=dualLimits(raw);
    if(s.mode!=='work'||s.weights.length===5)return {eligible:[],front:[]};
    const eligible=[];
    for(const w of openChoices(s.weights)){
        const cost=dualCost(w);
        if(cost>lim.cost)continue;
        const base=areas(w);
        if(base.some(x=>cmp(x,MIN_AREA)<0))continue; // 任一几何域原面积<1 不能领
        const r=evaluate(w);
        if(num(r.risk)>lim.loss+1e-10)continue;
        eligible.push(r);
    }
    eligible.sort((a,b)=>a.cost-b.cost||cmp(a.risk,b.risk));
    const front=eligible.filter(a=>!eligible.some(b=>b!==a&&b.cost<=a.cost&&cmp(b.risk,a.risk)<=0&&(b.cost<a.cost||cmp(b.risk,a.risk)<0)));
    return {eligible,front};
}
