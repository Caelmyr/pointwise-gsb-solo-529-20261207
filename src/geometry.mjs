import {sites} from './stock.mjs';
function gcd(a,b){a=Math.abs(a);b=Math.abs(b);while(b){[a,b]=[b,a%b];}return a||1;}
export function frac(n,d=1){if(!Number.isSafeInteger(n)||!Number.isSafeInteger(d)||d===0)throw Error('有理裁切数值超界');let k=gcd(n,d)*(d<0?-1:1);return [n/k,d/k];}
export const add=(a,b)=>frac(a[0]*b[1]+b[0]*a[1],a[1]*b[1]);
export const sub=(a,b)=>frac(a[0]*b[1]-b[0]*a[1],a[1]*b[1]);
export const mul=(a,b)=>frac(a[0]*b[0],a[1]*b[1]);
export const div=(a,b)=>frac(a[0]*b[1],a[1]*b[0]);
export const scale=(a,k)=>frac(a[0]*k,a[1]);
export const abs=a=>frac(Math.abs(a[0]),a[1]);
export const num=a=>a[0]/a[1];
export const fmt=a=>a[1]===1?String(a[0]):`${a[0]}/${a[1]}`;
export const cmp=(a,b)=>a[0]*b[1]-b[0]*a[1];
export const zero=frac(0);
export const rectangle=([x0,y0,x1,y1]=[0,0,8,8])=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(p=>p.map(v=>frac(v)));
export function cut(poly,a,b,c){
    if(poly.length===0)return [];
    const dist=p=>sub(add(scale(p[0],a),scale(p[1],b)),frac(c));const out=[];
    for(let i=0;i<poly.length;i++){
        const p=poly[i],q=poly[(i+1)%poly.length],pd=dist(p),qd=dist(q);
        if(pd[0]<=0)out.push(p);
        if((pd[0]<0&&qd[0]>0)||(pd[0]>0&&qd[0]<0)){
            const t=div(pd,sub(pd,qd));out.push(p.map((v,j)=>add(v,mul(t,sub(q[j],v)))));
        }
    }
    return out;
}
export function area(poly){
    let sum=zero;for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length];sum=add(sum,sub(mul(a[0],b[1]),mul(a[1],b[0])));}return sum[0]===0?zero:div(abs(sum),frac(2));
}
export function cells(weights,bounds=[0,0,8,8]){
    if(!Array.isArray(weights)||weights.length!==sites.length||weights.some(w=>!Number.isInteger(w)))throw Error('需五个完整实权');
    return sites.map(([x,y],i)=>{
       let poly=rectangle(bounds);
       for(let j=0;j<sites.length;j++)if(j!==i){const [u,v]=sites[j];poly=cut(poly,2*(u-x),2*(v-y),u*u+v*v-x*x-y*y+weights[i]-weights[j]);}
       return {site:i,poly,area:area(poly)};
    });
}
export const areas=(w,bounds)=>cells(w,bounds).map(c=>c.area);
export function difference(values,target=frac(64,5)){return values.reduce((s,v)=>add(s,abs(sub(v,target))),zero);}
export function weightHistogram(weights){const counts={};for(const w of weights)counts[w]=(counts[w]||0)+1;return Object.entries(counts).sort((a,b)=>+a[0]-+b[0]);}
