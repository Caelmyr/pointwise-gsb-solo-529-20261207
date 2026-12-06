import {test} from 'node:test';import assert from 'node:assert/strict';
import {names,sites,rates,samples,available,weight,stations} from '../src/stock.mjs';
import {frac,add,sub,cut,rectangle,area,areas,cells,fmt,difference,weightHistogram,cmp} from '../src/geometry.mjs';
import {orders,costOf,limits} from '../src/orders.mjs';
import {blank,lock,replay,seal} from '../src/journal.mjs';
import {begin,readNext,receipt} from '../src/receiver.mjs';
import {save,restore,weightCSV,cellCSV,receiptCSV} from '../src/archive.mjs';
const L={cost:7,loss:7};const make=(mode,values,lot='CL-TEST123')=>values.reduce((s,w)=>lock(s,w,{cost:40,loss:128}),blank(mode,lot));const prefix=()=>make('work',[4]);const source=()=>make('work',[4,4,4,4,0]);const fmtList=a=>a.map(fmt);const run=(s,name)=>readNext(s,readNext(s,begin(s,name)));
// Stock and physical input
 test('stock: five named fixed points are distinct',()=>assert.equal(new Set(sites.map(String)).size,names.length));
 test('stock: physical origin input accepts 30 but work rack does not',()=>{assert.equal(weight('corner',30),30);assert.throws(()=>weight('work',30));});
 test('stock: TRAP-01 same unlabelled histogram despite different true source',()=>assert.deepEqual(weightHistogram(samples.corner),weightHistogram(samples.core)));
 test('stock: exact working set and per point rates',()=>assert.deepEqual([available,rates],[[0,4,8,12,16],[1,3,1,2,1]]));
 test('stock: two independent local patch shapes both same area',()=>assert.deepEqual(['Center','Corner'].map(n=>stations[n].parts.map(([x,y,u,v])=>(u-x)*(v-y))),[[8,8],[8,8]]));
// Geometry
 test('geometry: exact normalized rational operations',()=>assert.deepEqual([add(frac(1,6),frac(1,3)),sub(frac(2,3),frac(5,6))],[[1,2],[-1,6]]));
 test('geometry: TRAP-02 squared-weight bisector exact area on sample',()=>assert.deepEqual(fmtList(areas(samples.corner)),['151/4','47/8','23/2','47/8','3']));
 test('geometry: TRAP-03 swallowed cells really have zero measure',()=>assert.deepEqual(fmtList(areas(samples.core)),['0','0','0','0','64']));
 test('geometry: exact edge clipping preserves partial polygon zero area',()=>assert.equal(fmt(area(cut(rectangle(),1,0,0))),'0'));
 test('geometry: all 625 complete partitions conserve 64 exactly',()=>{for(const b of available)for(const c of available)for(const d of available)for(const e of available){assert.equal(fmt(areas([4,b,c,d,e]).reduce(add,frac(0))),'64');}});
// Planning over actual prefix
 test('orders: TRAP-04 actual spent included and true prefix preserved',()=>assert.ok(orders(prefix(),L).eligible.every(x=>x.weights[0]===4&&x.cost===costOf(x.weights))));
 test('orders: TRAP-05 exact 6 eligible and 3 nondominated',()=>{let o=orders(prefix(),L);assert.equal(o.eligible.length,6);assert.deepEqual(o.front.map(x=>[x.cost,fmt(x.loss)]),[[3,'304/45'],[4,'73/15'],[7,'172/45']]);});
 test('orders: tightened feasible one at four fee five loss',()=>assert.deepEqual(orders(prefix(),{cost:4,loss:5}).front.map(x=>x.weights),[[4,0,4,4,0]]));
 test('orders: six fee four loss genuinely impossible',()=>assert.equal(orders(prefix(),{cost:6,loss:4}).eligible.length,0));
 test('orders: continuation after later real B cannot replace A or B',()=>{let s=make('work',[4,4]);assert.deepEqual(orders(s,L).front.map(x=>x.weights),[[4,4,0,0,0],[4,4,4,0,0],[4,4,4,4,0]]);assert.ok(orders(s,L).eligible.every(x=>x.weights[0]===4&&x.weights[1]===4));});
// Independent density
 test('receiver: TRAP-06 same old total but true local mass pass and fail',()=>{let s=source(),a=receipt(s,run(s,'Center')),b=receipt(s,run(s,'Corner'));assert.deepEqual([a.legacy,a.status,b.legacy,b.status],['accept','accept','accept','reject']);assert.deepEqual(fmtList(a.mass),['44/3','44/3','44/3','44/3','64/3']);assert.deepEqual(fmtList(b.mass),['239/9','239/18','239/18','239/18','245/18']);});
 test('receiver: actual local patch contributions sum to actual eight',()=>{let s=source(),r=run(s,'Center');for(const e of r.rows)assert.equal(fmt(e.contribution.reduce(add,frac(0))),'8');});
 test('receiver: TRAP-07 covered true second patch remains unknown',()=>{let s=source(),r=run(s,'Covered');assert.equal(r.rows[1].rect,null);assert.equal(receipt(s,r).status,'pending');});
 test('receiver: actual first patch alone keeps receipt pending',()=>{let s=source();assert.equal(receipt(s,readNext(s,begin(s,'Center'))).status,'pending');});
 test('receiver: cannot continue receipt for another actual lot',()=>{let s=source();let t=make('work',[4,4,4,4,0],'CL-OTHER');assert.throws(()=>readNext(t,begin(s,'Center')));});
// Journal actual operations
 test('journal: zero still represents a real locked point',()=>{let s=make('work',[4,0]);assert.deepEqual(s.entries[1],{site:'B',weight:0,fee:0,total:1});});
 test('journal: higher charge cannot go beyond actual fee cap',()=>assert.throws(()=>lock(prefix(),16,L)));
 test('journal: true prefix cannot be sealed incomplete',()=>assert.throws(()=>seal(prefix())));
 test('journal: same weights different lot different real seal',()=>assert.notEqual(seal(source()),seal(make('work',[4,4,4,4,0],'CL-ABC123'))));
 test('journal: modified fee or actual sequence rejected',()=>{let s=prefix();let t=structuredClone(s);t.spent=0;assert.throws(()=>replay(t));assert.deepEqual(replay(s),s);});
// Archive and raw evidence
 test('archive: same physical prefix and adopted continuation reopen',()=>{let s=prefix();assert.deepEqual(restore(save(s,L,[],null,[4,0,0,4,0],[])).session,s);});
 test('archive: one real density part resumes the same receipt',()=>{let s=source(),r=readNext(s,begin(s,'Center'));let q=restore(save(s,L,[r],'Center',null,[]));assert.equal(readNext(q.session,q.runs[0]).rows.length,2);});
 test('archive: TRAP-08 changed genuine local rectangle and area reject',()=>{let s=source(),r=run(s,'Center');r.rows[1].rect=[0,0,2,4];assert.throws(()=>restore(save(s,L,[r],'Center',null,[])));});
 test('archive: different true same weights lot cannot reuse gate receipt',()=>{let s=source(),r=run(s,'Corner');assert.throws(()=>restore(save(make('work',[4,4,4,4,0],'CL-OTHER'),L,[r],'Corner',null,[])));});
 test('archive: exact rational vertices, weights, and actual patch are exported',()=>{let s=source();assert.match(weightCSV(s),/B,4,3,4/);assert.match(cellCSV(s),/239\/18/);assert.match(receiptCSV(s,run(s,'Center')),/CL-CT-16,2,4:2:6:6,1,8/);});
