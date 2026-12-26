import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {sample,corrupt,model,inspect,reconcile,parseCSV} from '../dist/data.mjs'
import {plan,report,skill,readSkill,aggregate} from '../dist/engine.mjs'
import {isolationForest} from '../dist/anomaly.mjs'
import {rephrase} from '../local-ai.mjs'
import {allocate} from '../dist/allocate.mjs'
const sales=sample(),base=model(sales,'sales')
function run(data,q){
 const rows=parseCSV(data),s=model(rows)
 readSkill(skill(s),s)
 return report(rows,s,plan(q,s,rows)).cards[0].value
}
test('interprets business aliases, combinations, filters and prior period',()=>{
 const p=plan('Create a dashboard showing sales and profit by segment for West in 2026',base,sales)
 const r=report(sales,base,p)
 assert.equal(r.current.length,471)
 assert.equal(r.cards[0].value,580642)
 assert.equal(r.cards[1].value,171573)
 assert.equal(r.groups.length,3)
 assert.equal(r.previousTrend.length,12)
 assert.equal(r.groups.reduce((s,g)=>s+g.values[0],0),580642)
})
test('a real column outranks generated aliases and prefixes',()=>{
 assert.equal(run('Region,Revenue,Sales\nEast,24,450\nWest,100,109','show sales by region'),559)
 assert.equal(run('Region,Revenue,Revenue_USD\nWest,4,60','Show Revenue_USD by region'),60)
 assert.equal(run('Region,Count,Margin\nWest,4,60','Show Margin by region'),60)
})
test('category codes are not confused with prepositions',()=>{
 const csv='Date,Region,Revenue\n2026-01-01,IN,4\n2026-02-01,US,44'
 assert.equal(run(csv,'revenue by region in 2026'),48)
 assert.equal(run(csv,'revenue by region in IN'),4)
 assert.equal(run(csv,'revenue by region in IN in 2026'),4)
 assert.equal(run(csv.replace('IN','A'),'revenue by region in A in 2026'),4)
 assert.throws(()=>run(csv,'revenue by region in A in 2026'))
 assert.equal(run('Region,Revenue\nA,50\nB,40','Revenue by Region in A'),50)
})
test('unsupported filters and calculations fail closed',()=>{
 for(let q of ['Revenue by day','Average revenue and discount by channel','profit / revenue by region','profit-revenue by segment','sales by planet','sales by region in Jupiter','forecast revenue by month','sales by region in 1999','sales last quarter','sales in 2025 and 2026','top 5 orders','churn by region']){
  assert.throws(()=>plan(q,base,sales),Error,q)
 }
})
test('all demo prompts have known metrics and groups',()=>{
 for(let [kind,examples] of [['sales',['Profit by segment in 2026','Orders by channel in 2025','Discount by region in 2026']],['rescue',['Waste by source in 2026','Food saved by region in 2026','Pickups by month in 2025']]]){
  let rows=sample(kind),s=model(rows,kind)
  for(let q of examples)assert.ok(report(rows,s,plan(q,s,rows)).groups.length>=3)
 }
})
test('quoted CSV, multiline, BOM, missing and unsafe headers',()=>{
 let rows=parseCSV('\ufeffCode,Value,Note,__proto__\r\n"001",23,"a,b\n""x""",hello\n002,,text,other')
 assert.deepEqual(Object.values(rows[0]),['001',23,'a,b\n"x"','hello'])
 assert.equal(rows[1].Value,null)
 for(let csv of ['a,A\n1,2','a,b\n1','a,b\n1,"broken','a,b\n1,"a"x'])assert.throws(()=>parseCSV(csv))
})
test('candidate key, malformed dates and mixed types',()=>{
 const r=parseCSV('ZipCode,OrderID,Date,Candidate,Revenue\n10011,A,2026-02-01,J,90\n10011,B,TBD,M,unknown'),s=model(r)
 assert.equal(s.key,'OrderID')
 assert.equal(s.date,'Date')
 assert.equal(model([{Candidate:'Joe'}]).date,undefined)
 assert.deepEqual(inspect(r,s).map(x=>x.rule),['Invalid date','Mixed types'])
})
test('dirty fixture has 5 flagged records, forest ranks both numeric anomalies first',()=>{
 const rows=corrupt(sales)
 assert.deepEqual([...new Set(inspect(rows,base).map(x=>x.record))],[3,4,6,8,9])
 assert.deepEqual(isolationForest(rows,base.numbers).slice(0,2).map(x=>x.record),[9,8])
 assert.equal(inspect(sales,base).length,0)
})
test('edits survive skill round trip and ambiguous aliases are blocked',()=>{
 let custom=structuredClone(base)
 custom.metrics[0].aliases=['billings']
 let mapped=readSkill(skill(custom),base)
 assert.equal(plan('Billings by region',mapped,sales).primary,'m0')
 custom.metrics[0].aliases=['profit']
 assert.throws(()=>readSkill(skill(custom),base))
 assert.throws(()=>readSkill(skill(base),model(sample('rescue'),'rescue')))
})
test('aggregates ignore nulls and recompute averages from observations',()=>{
 let rows=[{a:null},{a:2},{a:4},{a:4}]
 assert.equal(aggregate(rows,{column:'a',op:'avg'}),10/3)
 assert.equal(aggregate(rows,{column:'a',op:'distinct'}),2)
 assert.equal(aggregate([{a:null}],{column:'a',op:'sum'}),null)
})
test('reconciliation distinguishes added, missing, and mismatched values',()=>{
 let [a,b]=['orders','target'].map(k=>parseCSV(readFileSync(new URL('../examples/'+k+'.csv',import.meta.url),'utf8')))
 assert.deepEqual(reconcile(a,b,'OrderID').map(x=>x.status),['Changed','Missing','Added'])
 assert.throws(()=>reconcile([...a,a[0]],b,'OrderID'))
})
test('local model adapter receives schema without rows, verifies year and output shape',async()=>{
 const mock=q=>async(url,params)=>{
  assert.equal(url,'http://127.0.0.1:11434/api/generate')
  assert.ok(!params.body.includes('SO-10001'))
  return {ok:true,json:async()=>({response:JSON.stringify({question:q})})}
 }
 const q='Sales by Region in 2026'
 assert.equal(await rephrase('test',q,base,mock(q)),q)
 for(let x of [null,'Sales in 2025'])await assert.rejects(rephrase('test',q,base,mock(x)))
})
test('strict CLI check blocks defective sources',()=>{
 const run=spawnSync(process.execPath,['cli.mjs','check','dirty','--strict'],{cwd:new URL('..',import.meta.url),encoding:'utf8'})
 assert.equal(run.status,2)
 assert.equal(JSON.parse(run.stdout).issues.length,6)
})
test('dispatch solver can undo a cheap route to deliver more stock',()=>{
 const x={donors:[{id:'A',kg:4},{id:'B',kg:4}],pantries:[{id:'X',capacity:4},{id:'Y',capacity:4}],routes:[{from:'A',to:'X',cost:1},{from:'B',to:'X',cost:2},{from:'A',to:'Y',cost:3}]}
 assert.equal(allocate(x).deliveredKg,8)
 assert.equal(allocate(x).totalCost,20)
 x.routes[0].limit=-1
 assert.throws(()=>allocate(x))
})
test('dispatch sample respects capacities, route limits, and unit costs',()=>{
 let x=allocate(JSON.parse(readFileSync(new URL('../rescue-planner/example.json',import.meta.url))))
 assert.equal(x.deliveredKg,170)
 assert.equal(x.totalCost,495)
 assert.equal(x.unallocatedKg.Market,10)
})
