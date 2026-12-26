import {allocate} from './allocate.mjs'
import {isolationForest} from './anomaly.mjs'
let ranking
import {sample,corrupt,parseCSV,model,inspect,reconcile} from './data.mjs'
import {plan,report,readSkill,skill,metricName} from './engine.mjs'
import {powerBI} from './powerbi.mjs'
import {zip} from './zip.mjs'
const $=q=>document.querySelector(q)
const e=x=>String(x??'—').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]))
const paths={
 dash:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 check:'M12 2 3 6v6q0 6 9 10 9-4 9-10V6z M8 12l3 3 5-6',
 cube:'M12 2 2 7v10l10 5 10-5V7L12 2 M2 7l10 5 10-5 M12 12v10 M7 4.5l10 5',
 code:'M9 4H5v16h14V9l-5-5H9 M13 4v6h6 M9 14h6 M9 17h4',
 db:'M4 5a8 3 0 1 0 16 0 8 3 0 1 0-16 0v14a8 3 0 0 0 16 0V5 M4 12a8 3 0 0 0 16 0',
 down:'m6 9 6 6 6-6', save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',star:'M10 3q0 9 9 9-9 0-9 9 0-9-9-9 9 0 9-9 M19 1v6m-3-3h6 M19 17v4m-2-2h4',
 cal:'M3 5h18v16H3z M7 3v4m10-4v4M3 10h18',x:'M6 6l12 12M18 6 6 18', add:'M12 4v16M4 12h16',bi:'M3 13h4v8H3zM10 8h4v13h-4zM17 3h4v18h-4z',upload:'M12 16V3M7 8l5-5 5 5M3 15v6h18v-6'
}
const icon=(name,n=17)=>`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`
let rows,schema,p,question,name,issues,page=0,stats,comparison,timer,sourceKind
const tabs=['Dashboard','Data quality','Semantic model','Skills']
const actions={}
const on=(key,fn)=>{actions[key]=fn;return key}
const button=(label,key,cls='',i='')=>`<button type="button" class="${cls}" data-do="${key}">${i?icon(i):''}${e(label)}</button>`
const options=(values,v)=>values.map(([id,label])=>`<option value="${e(id)}" ${v===id?'selected':''}>${e(label)}</option>`).join('')
const table=(cols,data)=>`<div class="table"><table><thead><tr>${cols.map(c=>`<th>${e(c)}</th>`).join('')}</tr></thead><tbody>${data.map(r=>`<tr>${r.map(cell=>`<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
const download=(filename,body)=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(body instanceof Blob?body:new Blob([body],{type:'text/plain;charset=utf-8'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000)
}
function notice(msg){clearTimeout(timer);$('#notice').hidden=false;$('#notice').textContent=msg;timer=setTimeout(()=>$('#notice').hidden=true,5500)}
const modal=(title,html)=>{
 const dialog=$('dialog')
 dialog.innerHTML=`<div class="between"><h2>${e(title)}</h2><button data-do="close" class="slim" aria-label="Close">${icon('x')}</button></div>${html}`
 if(!dialog.open)dialog.showModal()
}
on('close',()=>$('dialog').close())
const choice=(i,title,desc,key)=>`<button class="choice" data-do="${key}">${icon(i,22)}<span>${e(title)}<span class="tiny">${e(desc)}</span></span></button>`
function file(accept,callback){
 let el=$('#file');el.value='';el.accept=accept
 el.onchange=async()=>{try{
  const f=el.files[0];if(!f)return
  if(f.size>5000000)throw Error('File limit is 5 MB.')
  callback(await f.text(),f.name)
 }catch(err){notice(err.message)}}
 el.click()
}
function init(kind,custom,fileName){
 const raw=custom??(kind==='bad'?corrupt(sample()):sample(kind)),s=model(raw,kind==='bad'?'sales':kind)
 const year=s.date&&kind!=='custom'?'2026':''
 const q=`Show ${s.metrics[0].label} by ${s.dimensions[0]}${year?' in '+year:''}`
 const newPlan={primary:s.metrics[0].id,group:s.dimensions[0],year,filters:[],requested:[s.metrics[0].id]}
 issues=inspect(raw,s);schema=s;rows=raw;question=q;p=newPlan;comparison=null;ranking=null;sourceKind=kind
 name=fileName??{sales:'Sales demo',bad:'Quality demo',rescue:'Food rescue'}[kind]
 page=kind==='bad'?1:0
 render()
}
$('#source').onclick=()=>modal('Data source',`<p>Switching sources resets this session’s model. Download edits in Skills first.</p>${choice('db','Sales demo','Orders, profit and discounts · 2025–26','sales')}${choice('check','Quality demo','Find duplicates, invalid values and an outlier','bad')}${choice('cube','Food rescue','Explore collected and wasted food in kg','rescue')}${choice('upload','Import CSV','Local processing · up to 5 MB · 20,000 rows','import')}`)
for(let k of ['sales','bad','rescue'])on(k,()=>init(k))
on('import',()=>file('.csv',(text,f)=>init('custom',parseCSV(text),f)))
function format(v,m,compact=false){
 if(v==null)return '—'
 const base=m.format==='currency'?{style:'currency',currency:'USD'}:m.format==='percent'?{style:'percent'}:{}
 return v.toLocaleString('en-US',{...base,notation:compact?'compact':'standard',minimumFractionDigits:0,maximumFractionDigits:compact?1:m.format==='percent'?1:2})
}
function spark(c,i){
 const values=c.trend.map(t=>t.value)
 if(values.length<2||values.includes(null)||values.length>150)return ''
 const hi=Math.max(...values),lo=Math.min(...values)
 const pts=values.map((v,j)=>[j*100/(values.length-1),31-(v-lo)/(hi-lo||1)*27])
 const stroke=['#f36540','#5577ec','#1ba580','#9961e6'][i]
 return `<svg class="spark" viewBox="0 0 102 40" aria-hidden="true"><defs><linearGradient id="g${i}" x2="0" y2="1"><stop stop-color="${stroke}" stop-opacity=".2"/><stop offset="1" stop-color="${stroke}" stop-opacity="0"/></linearGradient></defs><path d="M${pts.join(' L')}V40H0Z" fill="url(#g${i})"/><path d="M${pts.join(' L')}" fill="none" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/></svg>`
}
function card(c,i){
 const diff=c.previous&&c.value!=null?(c.value-c.previous)/Math.abs(c.previous)*100:null
 return `<button class="card" data-do="${on('m'+i,()=>{p.primary=c.m.id;question=describe();render()})}" title="Focus on ${e(c.m.label)}"><span class="label">${e(c.m.label)}</span><strong class="cut" title="${format(c.value,c.m)}">${format(c.value,c.m,Math.abs(c.value)>9999999)}</strong><span class="change">${diff==null?e(c.m.op.toUpperCase()+' · '+(c.m.column||'Rows')):`<span class="pill ${diff<0?'bad':''}">${diff<0?'↘':'↗'} ${Math.abs(diff).toFixed(1)}%</span> vs ${+p.year-1}`}</span>${spark(c,i)}</button>`
}
function graph(){
 let el=$('#graph')
 if(!el)return
 let w=el.clientWidth,h=el.clientHeight,c=stats.cards[0]
 const date=!!schema.date,trend=date?c.trend:stats.groups.slice(0,12).map(g=>({key:g.name,value:g.values[0]}))
 const prev=stats.prior.length?stats.previousTrend:[]
 let vals=[...trend,...prev].map(x=>x.value).filter(x=>x!=null)
 if(!vals.length||w<100){el.textContent='No dated observations.';return}
 let max=Math.max(...vals,0),min=Math.min(0,...vals)
 const rough=(max-min||1)/4,base=10**Math.floor(Math.log10(rough)),step=[1,1.5,2,2.5,3,4,5,6,8,10].map(x=>x*base).find(x=>x>=rough)||10*base
 max=Math.ceil(max/step)*step;min=Math.floor(min/step)*step
 if(max===min)max=min+step
 const left=56,right=20,bottom=h-30,x=i=>left+(w-left-right)*(trend.length>1?i/(trend.length-1):.5),y=v=>bottom-(bottom-10)*(v-min)/(max-min)
 const short=k=>date&&p.year?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+k.slice(5)-1]:String(k??'Blank').slice(0,9)
 let svg=`<defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#ff7049" stop-opacity=".22"/><stop offset="1" stop-color="#ff7049" stop-opacity=".01"/></linearGradient></defs>`
 for(let j=0;j<=Math.round((max-min)/step);j++){
  const v=min+j*step
  svg+=`<line x1="${left}" y1="${y(v)}" x2="${w-right}" y2="${y(v)}" stroke="#e3e6ec" stroke-dasharray="4 4"/><text x="${left-10}" y="${y(v)+4}" text-anchor="end">${format(v,c.m,true)}</text>`
 }
 trend.forEach((t,i)=>{if(i%Math.max(1,Math.ceil(trend.length*(date&&p.year?35:72)/(w-left-right)))===0)svg+=`<text x="${x(i)}" y="${h-4}" text-anchor="middle">${e(short(t.key))}</text>`})
 for(let series of [prev,trend]){
  let active=series===trend,run=[]
  function draw(){
   if(!run.length)return
   let d='M'+run[0]
   for(let j=1;j<run.length;j++){
    const [px,py]=run[j-1],[nx,ny]=run[j],dx=(nx-px)*.35
    d+=date?` C${px+dx} ${py} ${nx-dx} ${ny} ${nx} ${ny}`:` L${nx} ${ny}`
   }
   if(active)svg+=`<path d="${d}V${y(0)}H${run[0][0]}Z" fill="url(#shade)"/>`
   svg+=`<path d="${d}" fill="none" stroke="${active?'#f6643c':'#a5afc0'}" stroke-width="${active?3:2}" stroke-dasharray="${active?'none':'5 5'}" stroke-linecap="round"/>`
   if(active&&series.length<=24||run.length===1)for(let [a,b] of run)svg+=`<circle cx="${a}" cy="${b}" r="3.7" fill="white" stroke="${active?'#f6643c':'#a5afc0'}" stroke-width="2"/>`
   run=[]
  }
  series.forEach((t,i)=>{if(t.value==null)draw();else run.push([x(i),y(t.value)])});draw()
 }
 el.innerHTML=`<svg role="img" aria-label="${e(c.m.label)} by ${date?'month':e(p.group)}" viewBox="0 0 ${w} ${h}">${svg}</svg><div id="tip" hidden></div>`
 el.onpointermove=ev=>{
  let tip=$('#tip'),i=Math.min(trend.length-1,Math.max(0,Math.round((ev.clientX-el.getBoundingClientRect().left-left)/(w-left-right)*(trend.length-1))))
  tip.hidden=false;tip.innerHTML=[trend[i],prev[i]].filter(Boolean).map(t=>e(t.key)+'  ·  '+format(t.value,c.m)).join('<br>')
  tip.style.left=Math.max(0,Math.min(x(i)-50,w-tip.offsetWidth))+'px';tip.style.top='12px'
 }
 el.onpointerleave=()=>{if($('#tip'))$('#tip').hidden=true}
}
window.addEventListener('resize',graph)
function describe(){
 return `Show ${schema.metrics.find(m=>m.id===p.primary).label} by ${p.group===schema.date?'month':p.group}${p.filters.map(([,v])=>' in '+v).join('')}${p.year?' in '+p.year:''}`
}
function build(value){
 try{
  const parsed=plan(value,schema,rows)
  p=parsed;question=value;render();notice('Dashboard updated · '+stats.current.length.toLocaleString()+' rows')
 }catch(err){$('#error').textContent=err.message+' The last valid dashboard is still shown.'}
}
function render(){
 $('dialog').close()
 $('nav').innerHTML=tabs.map((t,i)=>button(t,on('tab'+i,()=>{page=i;render()}),page===i?'active':'',['dash','check','cube','code'][i])).join('')
 $('#source').innerHTML=icon('db')+'<span class="cut">'+e(name)+'</span>'+icon('down',14)
 const target=$('#main')
 target.innerHTML=[dashboard,quality,semantic,skills][page]()
 if(page===0){
  $('#ask').onsubmit=ev=>{ev.preventDefault();build($('#q').value)}
  $('#group').onchange=ev=>{p.group=ev.target.value;question=describe();render()}
  if($('#year'))$('#year').onchange=ev=>{
   let next={...p,year:ev.target.value}
   if(!report(rows,schema,next).current.length){notice('No matching records.');render();return}
   p=next;question=describe();render()
  }
  graph()
 }
}
const groupLabel=d=>d===schema.date?'Month':metricName(d)
function dashboard(){
 stats=report(rows,schema,p)
 const {metrics,cards,groups,current,prior}=stats,m=metrics[0],d=groupLabel(p.group)
 const years=[...new Set(rows.map(r=>r[schema.date]?.slice?.(0,4)).filter(v=>/^\d{4}$/.test(v)))].sort().reverse()
 const examples=schema.kind==='sales'?['Profit by segment in 2026','Orders by channel in 2025','Discount by region in 2026']:schema.kind==='rescue'?['Waste by source in 2026','Food saved by region in 2026','Pickups by month in 2025']:schema.metrics.slice(0,3).map(m=>m.label+' by '+schema.dimensions[0])
 const max=Math.max(...groups.map(g=>Math.abs(g.values[0])),1e-12)
 const title=schema.kind==='sales'?'Sales overview':schema.kind==='rescue'?'Food rescue overview':name.replace(/\.csv$/i,'')+' overview'
 return `<div class="between"><div><h1>${e(title)}</h1><div class="status">${schema.kind==='custom'?'Local CSV':schema.kind==='rescue'?'Sample data · kg':'Sample data'} · ${current.length.toLocaleString()} rows ${p.filters.map(([k,v])=>' · '+e(k)+' = '+e(v)).join('')} · ${button(issues.length?issues.length+' quality flags':'Quality checks passed','tab1','link '+(issues.length?'warn':''),'check')}</div></div>
 <div class="buttons">${years.length?`<select id="year" aria-label="Calendar year">${options([['','All years'],...years.map(y=>[y,'Jan – Dec '+y])],p.year)}</select>`:''}${(sourceKind==='rescue'?button('Plan deliveries','delivery','','cube'):'')+button('Export','export','dark','save')}</div></div>
 <form id="ask" class="prompt">${icon('star',24)}<input id="q" aria-label="Dashboard question" maxlength="350" value="${e(question)}" required><button type="submit" class="primary">Build dashboard</button></form>
 <div id="error" role="alert"></div><div class="examples"><span class="tiny">Try asking</span>${examples.map((s,i)=>button(s,on('ex'+i,()=>build(s)),'link')).join('')}</div>
 <div class="grid cards">${cards.slice(0,4).map(card).join('')}</div>
 <div class="grid charts"><section class="panel"><div class="between"><h2>${e(m.label)} ${schema.date?'trend':'by '+e(d)}</h2><div class="legend"><span class="key">${e(p.year||'All data')}</span>${prior.length?`<span class="key old">${+p.year-1}</span>`:''}</div></div><div class="chart" id="graph"></div></section>
 <section class="panel"><div class="between"><h2>${e(m.label)} by ${e(d)}</h2><select id="group" class="slim" aria-label="Group by">${options(schema.dimensions.map(k=>[k,groupLabel(k)]),p.group)}</select></div>
 <div class="bars">${groups.slice(0,5).map(g=>`<div><div class="between bar"><span class="cut">${e(g.name??'Blank')}</span><b>${format(g.values[0],m)}</b></div><div class="track"><div style="width:${Math.abs(g.values[0])/max*100}%;${g.values[0]<0?'background:#8e64d2':''}"></div></div></div>`).join('')}</div>${groups.length>5?'<p>First 5 of '+groups.length+' groups</p>':''}</section></div>
 <section class="panel"><div class="between"><h2>${e(d)} breakdown</h2>${button('View source rows','raw','link','db')}</div>
 ${table([d,...metrics.map(m=>m.label)],groups.slice(0,500).map(g=>[e(g.name??'Blank'),...g.values.map((v,i)=>format(v,metrics[i]))]))}</section>${groups.length>500?'<p>Showing 500 groups. Export JSON for all groups.</p>':''}`
}

on('raw',()=>modal('Source rows',`<p>First 100 matching records · ${stats.current.length} total</p>${table(schema.columns,stats.current.slice(0,100).map(r=>Object.values(r).map(e)))}`))
on('export',()=>modal('Export dashboard',`<p>Power BI includes the ${stats.current.length} matching rows and all columns. Review sensitive data before sharing. Extract the ZIP, open Dashboard.pbip in Power BI Desktop and select Refresh.</p>${issues.length?'<p class="bad">Source has quality flags. Rows are included as shown.</p>':''}${choice('bi','Power BI project','Report, DAX measures and snapshot model','pbip')}${choice('code','Dashboard JSON','Query, metric definitions and all grouped results','json')}${choice('save','SKILL.md','Reusable instructions and model definitions','downloadSkill')}`))
on('pbip',()=>{
 const files=powerBI({rows:stats.current,metrics:stats.metrics,dimensions:schema.dimensions,primary:p.primary,group:p.group,date:schema.date,title:describe()})
 download('MetricStudio-PowerBI.zip',zip(files))
})
on('json',()=>download('dashboard.json',JSON.stringify({question,plan:p,schema,groups:stats.groups,cards:stats.cards},null,2)))
on('downloadSkill',()=>download('SKILL.md',skill(schema)))
function quality(){
 const flagged=new Set(issues.map(x=>x.record)).size
 return `<div class="between"><div><h1>Data quality</h1><p>Checks cover all ${rows.length.toLocaleString()} source rows before dashboard filters.</p></div><div class="buttons">${button('Try quality demo','bad','','check')}${button('Export findings','checks','dark','save')}</div></div>
 <div class="grid cards space">${[['Rows without flags',((1-flagged/rows.length)*100).toFixed(2)+'%'],['Flagged records',flagged],['Errors',issues.filter(x=>x.severity==='Error').length],['For review',issues.filter(x=>x.severity==='Review').length]].map(([k,v])=>`<article><p>${k}</p><h1>${v}</h1></article>`).join('')}</div>
 <section class="panel"><h2>Record checks</h2><p>Missing values, mixed types and numeric outliers${schema.key?', candidate key '+e(schema.key):''}${schema.date?', calendar dates':''}${schema.kind==='sales'?', discount range':''}${schema.kind==='rescue'?', pickup balance':''}. Data is never removed automatically.</p>
 ${issues.length?`<p>Showing ${Math.min(200,issues.length)} of ${issues.length} findings</p>`+table(['Record','Severity','Column','Value','Check','Action'],issues.slice(0,200).map(x=>[x.record,e(x.severity),e(x.column),e(rows[x.record-1][x.column]),e(x.rule),e(x.detail)])):'<p class="space">No issues found by these checks.</p>'}</section>
 <section class="panel"><div class="between"><div><h2>Anomaly detection</h2><p>Train an Isolation Forest locally on complete numeric rows. Higher scores indicate unusual combinations, not confirmed errors.</p></div>
 ${button('Rank unusual rows','rank','','star')}</div>
 ${ranking?ranking.length?table(['Record','Score',...schema.numbers],ranking.map(x=>[x.record,x.score.toFixed(3),...schema.numbers.map(k=>e(rows[x.record-1][k]))])):'<p>At least eight complete numeric rows required.</p>':''}</section>
 <section class="panel"><div class="between"><div><h2>Reconcile two files</h2><p>Compare against a second CSV using a unique key. Values must match exactly.</p></div>
 <div class="buttons"><select id="reconkey" aria-label="Reconciliation key">${options(schema.columns.map(c=>[c,c]),schema.key)}</select>${button('Compare CSV','reconcile','','upload')}</div></div>
 ${comparison?`<p>${e(comparison.key)} · ${comparison.data.length} differences · showing first 200</p>${button('Export differences','diff','link','save')}${table(['Key','Status','Changed fields'],comparison.data.slice(0,200).map(r=>[e(r.key),e(r.status),e(r.columns.join(', '))]))}`:''}</section>`
}
on('rank',()=>{ranking=isolationForest(rows,schema.numbers);render()})
on('checks',()=>download('quality.json',JSON.stringify({rows:rows.length,issues,ranking},null,2)))
on('diff',()=>download('reconciliation.json',JSON.stringify(comparison,null,2)))
on('reconcile',()=>{const key=$('#reconkey').value;file('.csv',text=>{comparison={key,data:reconcile(rows,parseCSV(text),key)};render()})})
function semantic(){
 return `<div class="between"><div><h1>Semantic model</h1><p>Define what each question means. Changes apply to this session and to new exports.</p></div>${button('Save as skill','downloadSkill','dark','save')}</div>
 <section class="panel"><h2>Measures</h2>${table(['Business name','Source','Calculation','Format','Also known as',''],schema.metrics.map((m,i)=>[e(m.label),e(m.column??'All rows'),e(m.op.toUpperCase()),e(m.format),e(m.aliases.join(', ')),button('Edit',on('edit'+i,()=>edit(i)),'slim')]))}</section>
 <section class="panel"><h2>Groupings</h2>${table(['Field','Role','Distinct nonblank values'],schema.dimensions.map(k=>[e(k),k===schema.date?'Calendar month':k===schema.key?'Candidate key':'Category',new Set(rows.map(r=>r[k]).filter(v=>v!=null)).size]))}</section>`
}
function edit(i){
 const m=schema.metrics[i]
 modal('Edit measure',`<form id="edit" class="stack"><label>Business name<input required maxlength="80" id="label" value="${e(m.label)}"></label>
 <label>Calculation on ${e(m.column??'rows')}<select id="op">${options(m.column==null?[['count','Row count']]:[['sum','Sum'],['avg','Average'],['distinct','Distinct count']],m.op)}</select></label>
 <label>Display format<select id="format">${options([['number','Number'],['percent','Percentage (0.1 = 10%)'],['currency','Currency (USD)']],m.format)}</select></label>
 <label>Business aliases, separated by commas<textarea id="aliases">${e(m.aliases.join(', '))}</textarea></label><p id="editerror" role="alert"></p><button class="primary">Apply changes</button></form>`)
 $('#edit').onsubmit=ev=>{
  ev.preventDefault()
  let next=structuredClone(schema)
  Object.assign(next.metrics[i],{label:$('#label').value.trim(),op:$('#op').value,format:$('#format').value,aliases:$('#aliases').value.split(',').map(a=>a.trim()).filter(Boolean)})
  try{schema=readSkill(skill(next),schema);question=describe();render();notice('Model updated')}catch(err){$('#editerror').textContent=err.message}
 }
}
function skills(){
 return `<div class="between"><div><h1>Skills</h1><p>Package instructions, measures and aliases for another analyst or AI assistant.</p></div><div class="buttons">${button('Load skill','loadSkill','','upload')}${button('Download SKILL.md','downloadSkill','dark','save')}</div></div>
 <section class="panel"><h2>Dashboard analyst</h2><p>Generated from ${e(name)}. Loading a matching file restores its measure settings. Instructions stay as text and never execute.</p><pre>${e(skill(schema))}</pre></section>`
}
on('loadSkill',()=>file('.md',text=>{schema=readSkill(text,schema);question=describe();render();notice('Loaded measure definitions')}))
document.addEventListener('click',ev=>{
 const key=ev.target.closest('[data-do]')?.dataset.do
 if(!key)return
 if(key!=='solve')$('dialog').close()
 try{actions[key]()}catch(error){notice(error.message)}
})

let dispatchInput
on('delivery',async()=>{
 try{
  if(!dispatchInput)dispatchInput=JSON.stringify(await (await fetch('./dispatch.json')).json(),null,2)
  modal('Plan food deliveries','<p>Separate dispatch scenario. Only include cleared routes for compatible stock. Quantities in kg, costs per kg.</p><div class="stack"><label>Supply, capacity and available routes<textarea id="dispatch" rows="10">'+e(dispatchInput)+'</textarea></label>'+button('Calculate allocation','solve','primary')+'</div><div id="allocation" aria-live="polite"></div>')
 }catch{notice('Unable to open the local planning example.')}
})
on('solve',()=>{
 const input=$('#dispatch').value
 try{
  let result=allocate(JSON.parse(input))
  dispatchInput=input
  $('#allocation').innerHTML='<p>Deliver '+result.deliveredKg+' kg · Cost '+result.totalCost+' units</p>'+button('Save plan',on('savePlan',()=>download('deliveries.json',JSON.stringify(result,null,2))),'link','save')+table(['From','To','kg','Cost'],result.deliveries.map(r=>[e(r.from),e(r.to),r.kg,r.cost]))
 }catch(err){$('#allocation').textContent=err.message}
})
init('sales')
