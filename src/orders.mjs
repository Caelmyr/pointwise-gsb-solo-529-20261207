import {available,rates} from './stock.mjs';
import {areas,difference,cmp,frac,num} from './geometry.mjs';
const memo=new Map();
function assess(weights){const key=weights.join(',');if(!memo.has(key)){const a=areas(weights);memo.set(key,{areas:a,loss:difference(a)});}return memo.get(key);}
export function limits(raw){if(!raw||!Number.isInteger(raw.cost)||raw.cost<0||raw.cost>40||!Number.isFinite(raw.loss)||raw.loss<0||raw.loss>128)throw Error('班限数值错误');return {cost:raw.cost,loss:raw.loss};}
export const costOf=weights=>weights.reduce((c,w,i)=>c+w/4*rates[i],0);
function* openChoices(prefix){if(prefix.length===5){yield prefix;return;}for(const w of available)yield*openChoices([...prefix,w]);}
export function orders(s,raw){
    const lim=limits(raw);if(s.mode!=='work'||s.weights.length===5)return {eligible:[],front:[]};
    const eligible=[];
    for(const w of openChoices(s.weights)){
        const cost=costOf(w);if(cost>lim.cost)continue;
        const {areas:a,loss}=assess(w);if(a.some(x=>cmp(x,frac(1))<0)||num(loss)>lim.loss+1e-10)continue;
        eligible.push({weights:w,cost,loss,areas:a});
    }
    eligible.sort((a,b)=>a.cost-b.cost||cmp(a.loss,b.loss));
    const front=eligible.filter(a=>!eligible.some(b=>b.cost<=a.cost&&cmp(b.loss,a.loss)<=0&&(b.cost<a.cost||cmp(b.loss,a.loss)<0)));return {eligible,front};
}
