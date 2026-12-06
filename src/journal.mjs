import {names,rates,weight,samples} from './stock.mjs';
import {limits} from './orders.mjs';
export function blank(mode,lot){if(!Object.hasOwn(samples,mode)||typeof lot!=='string'||!/^CL-[A-Z0-9]{5,22}$/.test(lot))throw Error('不明原板或原号');return {mode,lot,weights:[],entries:[],spent:0};}
export function lock(s,value,raw,dualRaw=null){
    if(s.weights.length>=5)throw Error('五个实权都已锁');weight(s.mode,value);
    const index=s.weights.length,charge=s.mode==='work'?value/4*rates[index]:0;const spent=s.spent+charge;
    if(s.mode==='work'){
      // 已采用双工单时实锁费按双工单总费约束；否则按原均分工单总费
      const cap=dualRaw?Math.max(limits(raw).cost,limits(dualRaw).cost):limits(raw).cost;
      if(spent>cap)throw Error('本次实锁会超总费');
    }
    return {...s,weights:[...s.weights,value],entries:[...s.entries,{site:names[index],weight:value,fee:charge,total:spent}],spent};
}
export function replay(raw){let s=blank(raw.mode,raw.lot);for(const w of raw.weights)s=lock(s,w,{cost:40,loss:128});if(JSON.stringify(s)!==JSON.stringify(raw))throw Error('实锁权或币价已改');return s;}
export function seal(s){if(s.weights.length!==5)throw Error('实权没有锁满');let h=2166136261;for(const c of JSON.stringify([s.lot,s.mode,s.entries])){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return 'CL-'+(h>>>0).toString(16).padStart(8,'0').toUpperCase();}
