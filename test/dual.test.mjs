import {test} from 'node:test';import assert from 'node:assert/strict';
import {names,l1Stations,scenarios} from '../src/stock.mjs';
import {fmt,add,frac,cmp} from '../src/geometry.mjs';
import {blank,lock,seal} from '../src/journal.mjs';
import {dualOrders,dualCost,evaluate,defaultDualLimits} from '../src/dual.mjs';
import {beginL1,readNextL1,l1Receipt} from '../src/l1receiver.mjs';
import {save,restore,dualOrderCSV,l1ReceiptCSV} from '../src/archive.mjs';
const make=(values,lot='CL-DUAL1')=>values.reduce((s,w)=>lock(s,w,{cost:40,loss:128},{cost:40,loss:128}),blank('work',lot));
const prefix=()=>make([4]);
const fullBoth=()=>make([4,4,8,8,0]);
const fullLow=()=>make([4,0,8,8,0]);
const runL1=(s,name)=>readNextL1(s,readNextL1(s,beginL1(s,name)));

test('dual: each scenario conserves total mass 80 exactly',()=>{
  for(const w of [[4,0,8,8,0],[4,4,8,8,0],[4,8,8,0,0]]){const r=evaluate(w);for(const k of Object.keys(scenarios)){assert.equal(fmt(r.scenarios[k].mass.reduce(add,frac(0))),'80');}}
});
test('dual: default limits give exactly 3 feasible and 2 nondominated',()=>{
  const o=dualOrders(prefix(),defaultDualLimits());
  assert.equal(o.eligible.length,3);
  assert.deepEqual(o.front.map(x=>[x.cost,fmt(x.risk),x.weights]),[
    [7,'178/9',[4,0,8,8,0]],[10,'169/9',[4,4,8,8,0]]]);
});
test('dual: nine-coin same-risk option is dominated by seven-coin',()=>{
  const o=dualOrders(prefix(),defaultDualLimits());
  const nine=o.eligible.find(x=>x.cost===9);
  assert.deepEqual(nine.weights,[4,8,8,0,0]);assert.equal(fmt(nine.risk),'178/9');
  assert.ok(!o.front.includes(nine));
});
test('dual: exact per-scenario masses and L1 evidence for both front cases',()=>{
  const r7=evaluate([4,0,8,8,0]);
  assert.deepEqual(r7.scenarios.Center.mass.map(fmt),['131/9','193/18','335/18','18','163/9']);
  assert.equal(fmt(r7.scenarios.Center.loss),'121/9');
  assert.deepEqual(r7.scenarios.Corner.mass.map(fmt),['155/6','92/9','287/18','289/18','215/18']);
  assert.equal(fmt(r7.scenarios.Corner.loss),'178/9');assert.equal(r7.worst,'Corner');assert.equal(fmt(r7.risk),'178/9');assert.equal(dualCost([4,0,8,8,0]),7);
  const r10=evaluate([4,4,8,8,0]);
  assert.deepEqual(r10.scenarios.Center.mass.map(fmt),['253/18','253/18','18','18','143/9']);
  assert.equal(fmt(r10.scenarios.Center.loss),'8');
  assert.deepEqual(r10.scenarios.Corner.mass.map(fmt),['76/3','38/3','46/3','289/18','191/18']);
  assert.equal(fmt(r10.scenarios.Corner.loss),'169/9');assert.equal(r10.worst,'Corner');assert.equal(dualCost([4,4,8,8,0]),10);
});
test('dual: fee 9 risk 19 no solution; fee 10 risk 19 exactly one',()=>{
  assert.equal(dualOrders(prefix(),{cost:9,loss:19}).eligible.length,0);
  const o=dualOrders(prefix(),{cost:10,loss:19});
  assert.equal(o.eligible.length,1);assert.deepEqual(o.eligible[0].weights,[4,4,8,8,0]);
});
test('dual: area under one for any cell rejects the order',()=>{
  // [16,...] 可令某域坍缩；这里直接断言枚举结果里所有可行案五原面积都>=1
  const o=dualOrders(prefix(),{cost:40,loss:128});
  for(const e of o.eligible)for(const a of e.scenarios.Center.base)assert.ok(cmp(a,frac(1))>=0);
});
test('dual: zero weights are real continuations and prefix cannot be replaced',()=>{
  const o=dualOrders(prefix(),defaultDualLimits());
  assert.ok(o.eligible.every(x=>x.weights[0]===4));
  const after=make([4,0]);const o2=dualOrders(after,defaultDualLimits());
  assert.ok(o2.eligible.every(x=>x.weights[0]===4&&x.weights[1]===0));
});
test('l1: independent Center accepts at L1 8 and Corner rejects at 169/9, totals 80',()=>{
  const s=fullBoth();
  const c=l1Receipt(s,runL1(s,'CenterL1')),g=l1Receipt(s,runL1(s,'CornerL1'));
  assert.equal(c.status,'accept');assert.equal(fmt(c.loss),'8');assert.equal(fmt(c.total),'80');
  assert.equal(g.status,'reject');assert.equal(fmt(g.loss),'169/9');assert.equal(fmt(g.total),'80');
});
test('l1: per-part polygon vertices are stored and part intersection sums to 8 per station',()=>{
  const s=fullBoth();
  for(const name of ['CenterL1','CornerL1']){
    const r=runL1(s,name);
    for(const row of r.rows){
      assert.equal(row.parts.length,5);
      assert.equal(fmt(row.parts.reduce((t,p)=>add(t,p.area),frac(0))),'8');
      for(const p of row.parts){assert.ok(Array.isArray(p.poly));if(p.poly.length)assert.ok(cmp(p.area,frac(0))>=0);}
    }
  }
});
test('l1: Covered second patch masked stays pending without substituting totals',()=>{
  const s=fullBoth();const r=runL1(s,'CoveredL1');
  assert.equal(r.rows[1].rect,null);assert.equal(r.rows[1].parts,null);
  assert.equal(l1Receipt(s,r).status,'pending');
});
test('l1: first patch alone is pending and survives save then second read on fresh page',()=>{
  const s=fullBoth();const one=readNextL1(s,beginL1(s,'CenterL1'));
  assert.equal(l1Receipt(s,one).status,'pending');
  const t=restore(save(s,{cost:40,loss:128},[],null,null,[],{cost:10,loss:20},[one],'CenterL1',null));
  const two=readNextL1(t.session,t.l1Runs[0]);
  assert.equal(two.rows.length,2);assert.equal(l1Receipt(t.session,two).status,'accept');
});
test('l1: changed local rectangle or another same-weights lot cannot reuse signature',()=>{
  const s=fullBoth();let r=runL1(s,'CenterL1');r.rows[1].rect=[0,0,2,4];
  assert.throws(()=>restore(save(s,{cost:40,loss:128},[],null,null,[],{cost:10,loss:20},[r],'CenterL1',null)));
  const other=make([4,4,8,8,0],'CL-OTHER');
  assert.throws(()=>readNextL1(other,beginL1(s,'CenterL1')));
});
test('l1: station families are independent and receipts cannot be cross-used',()=>{
  const s=fullBoth();
  const a=beginL1(s,'CenterL1'),b=beginL1(s,'CornerL1');
  assert.equal(a.source,b.source); // 同源封
  assert.notEqual(l1Stations.CenterL1.serial,l1Stations.CornerL1.serial);
  // 同几何片在两台各自独立实读，不共享行
  const ra=readNextL1(s,a),rb=readNextL1(s,b);
  assert.notEqual(ra,rb);assert.deepEqual(ra.rows[0].rect,l1Stations.CenterL1.parts[0]);assert.deepEqual(rb.rows[0].rect,l1Stations.CornerL1.parts[0]);
});
test('archive: dual adoption and full L1 receipts reopen independently',()=>{
  const s=prefix();
  const t=restore(save(s,{cost:40,loss:128},[],null,null,[],{cost:10,loss:20},[],null,[4,4,8,8,0]));
  assert.deepEqual(t.dualAdopted,[4,4,8,8,0]);assert.deepEqual(t.dLim,{cost:10,loss:20});
  const f=fullBoth();const r=runL1(f,'CornerL1');
  const t2=restore(save(f,{cost:40,loss:128},[],null,null,[],{cost:10,loss:20},[r],'CornerL1',null));
  assert.equal(t2.l1Runs[0].rows.length,2);assert.equal(l1Receipt(t2.session,t2.l1Runs[0]).status,'reject');
});
test('archive: dual CSV contains both scenarios with masses and worst marker; L1 CSV lists vertices',()=>{
  const f=fullBoth();
  const d=dualOrderCSV(f,[4,4,8,8,0]);
  assert.match(d,/Center,.*,8,Corner/);assert.match(d,/Corner,.*,169\/9,Corner/);
  const r=l1ReceiptCSV(f,runL1(f,'CenterL1'));
  assert.match(r,/CL2-CT-L1/);assert.match(r,/intersection_vertices/);assert.match(r,/SUMMARY/);
});
test('journal: actual fee accumulates and dual cap blocks overspend including paid A',()=>{
  let s=blank('work','CL-FEE001');s=lock(s,4,{cost:10,loss:128},{cost:10,loss:128});
  assert.equal(s.spent,1);
  assert.throws(()=>lock(s,16,{cost:10,loss:128},{cost:10,loss:128})); // B 16=12币 超双上限
});
