#!/usr/bin/env node
import {readFile,writeFile} from 'node:fs/promises'
import {sample,corrupt,parseCSV,model,inspect,reconcile} from './dist/data.mjs'
import {skill,readSkill,plan,report} from './dist/engine.mjs'
import {powerBI} from './dist/powerbi.mjs'
import {isolationForest} from './dist/anomaly.mjs'
import {zip} from './dist/zip.mjs'
import {parseArgs} from 'node:util'

async function main(){
 const {positionals:[cmd,input,arg,key],values:flags}=parseArgs({allowPositionals:true,options:{skill:{type:'string'},out:{type:'string'},strict:{type:'boolean'},ai:{type:'string'}}})
 if(!input||!['skill','ask','check','reconcile'].includes(cmd))throw Error('Use skill|ask|check|reconcile <sales|rescue|dirty|file.csv> [question or target.csv] [key] [--skill SKILL.md] [--strict] [--out output.zip] [--ai local-model]')
 const src=['sales','rescue','dirty'].includes(input)?input:'custom'
 const csv=async f=>parseCSV(await readFile(f,'utf8'))
 const rows=src==='custom'?await csv(input):src==='dirty'?corrupt(sample()):sample(src)
 let schema=model(rows,src==='dirty'?'sales':src)
 if(flags.skill)schema=readSkill(await readFile(flags.skill,'utf8'),schema)
 const print=o=>console.log(JSON.stringify(o,null,2))
 if(cmd==='skill')return process.stdout.write(skill(schema))
 if(cmd==='reconcile'){
  const diff=reconcile(rows,await csv(arg),key||schema.key)
  print(diff)
  if(flags.strict&&diff.length)process.exitCode=2
  return
 }
 const issues=inspect(rows,schema)
 const failed=issues.some(x=>x.severity==='Error')
 if(cmd==='check'){
  print({rows:rows.length,issues,rankedForReview:isolationForest(rows,schema.numbers)})
  if(failed&&flags.strict)process.exitCode=2
  return
 }
 if(failed&&flags.strict){print({blocked:true,issues});process.exitCode=2;return}
 if(!arg)throw Error('Supply a quoted dashboard question.')
 let question=arg
 if(flags.ai){
  // Only a suggested rephrasing crosses this boundary. Never run generated code.
  const {rephrase}=await import('./local-ai.mjs')
  question=await rephrase(flags.ai,arg,schema)
  console.error('Local model interpretation: '+JSON.stringify(question))
 }
 const p=plan(question,schema,rows),result=report(rows,schema,p)
 if(flags.out){
  if(!flags.out.endsWith('.zip'))throw Error('Choose a new .zip output path.')
  const files=powerBI({rows:result.current,metrics:result.metrics,dimensions:schema.dimensions,date:schema.date,primary:p.primary,group:p.group,title:question})
  await writeFile(flags.out,new Uint8Array(await zip(files).arrayBuffer()),{flag:'wx'})
 }
 print({question,plan:p,rows:result.current.length,sourceFlags:issues.length,cards:result.cards.map(c=>({label:c.m.label,value:c.value,prior:c.previous})),groups:result.groups})
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
