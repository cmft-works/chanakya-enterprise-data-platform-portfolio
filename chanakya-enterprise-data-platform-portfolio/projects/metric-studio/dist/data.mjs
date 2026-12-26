// Reproducible fixtures. No customer or employer data.
export function sample(kind='sales'){
 let seed=730
 function rand(){ seed=seed*16807%2147483647; return seed/2147483647 }
 let rows=[]
 for(let y of [2025,2026]) for(let m=1;m<=12;m++){
  let n=(y===2026?[64,76,68,83,78,99,92,110,102,115,130,127]:[54,63,62,69,66,76,84,77,92,87,96,104])[m-1]
  for(let i=0;i<n;i++){
   const Date=y+'-'+String(m).padStart(2,'0')+'-'+String(1+i%28).padStart(2,'0')
   const Region=['West','East','South','North'][i%10<4?0:i%10<7?1:i%10<9?2:3]
   if(kind==='rescue'){
    let offered=Math.round(120+rand()*370),rescued=Math.round(offered*(.6+.39*rand()))
    rows.push({PickupID:'F'+(rows.length+1),Date,Region,Source:['Markets','Restaurants','Farms'][i%3],Offered:offered,Rescued:rescued,Uncollected:offered-rescued})
   }else{
    let Revenue=Math.round((420+rand()*1450)*(y===2026?1.06:1)),Profit=Math.round(Revenue*(.13+rand()*.32))
    rows.push({OrderID:'SO-'+(10001+rows.length),Date,Region,Segment:['Enterprise','Small business','Mid-market'][i%3],Channel:['Direct','Partner','Online'][Math.floor(rand()*3)],Revenue,Profit,Discount:Math.round(rand()*25)/100})
   }
  }
 }
 return rows
}
export function corrupt(rows){
 let r=structuredClone(rows)
 r[2].Region=null;r[3].Date='2026-02-31';r[5]={...r[4]};r[7].Discount=1.5;r[8].Revenue=90000
 return r
}

export function parseCSV(source){
 let text=source.replace(/^\uFEFF/,'').trimEnd()
 if(text.length>5000000)throw Error('Use a CSV under 5 MB.')
 let records=[],row=[],v='',quoted=false,closed=false
 for(let i=0;i<=text.length;i++){
  let c=text[i]??'\n'
  if(quoted){
   if(c!=='"') v+=c
   else if(text[i+1]==='"'){v+='"';i++}
   else {quoted=false;closed=true}
  }else if(c===','||c==='\r'||c==='\n'){
   row.push(v.trim());v='';closed=false
   if(row.length>60)throw Error('Maximum 60 columns.')
   if(c!==','){
    if(row.length>1||row[0])records.push(row)
    if(records.length>20001)throw Error('Maximum 20,000 rows.')
    row=[]
    if(c==='\r'&&text[i+1]==='\n')i++
   }
  }else if(closed)throw Error('Unexpected text after closing quote.')
  else if(c==='"'){if(v)throw Error('Unexpected quote in CSV.');quoted=true}
  else v+=c
 }
 if(quoted||records.length<2)throw Error('Check quotes and include a header and data.')
 let head=records.shift()
 if(head.some(k=>!k||k.length>80||/[\x00-\x1f]/.test(k))||new Set(head.map(k=>k.toLowerCase())).size!==head.length)throw Error('Use unique, nonblank headers under 81 characters.')
 records.forEach((r,i)=>{if(r.length!==head.length)throw Error('Wrong column count in record '+(i+1))})
 const numeric=head.map((k,j)=>!isKey(k)&&!/(^|[ _])date$/i.test(k)&&!/Date$/.test(k)&&records.every(r=>!r[j]||(/^[+-]?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(r[j])&&Math.abs(Number(r[j]))<=Number.MAX_SAFE_INTEGER)))
 return records.map(r=>Object.fromEntries(head.map((k,j)=>[k,r[j]===''?null:numeric[j]?Number(r[j]):r[j]])))
}
export const isKey=k=>/(^id$|ID$|Id$|[ _-]id$|zip.?code$|postal.?code$)/.test(k)||/(^id$|[ _-]id$|zip.?code$|postal.?code$)/i.test(k)
export function validDate(s){return /^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s}
export function model(rows,kind='custom'){
 let keys=Object.keys(rows[0]),key=keys.find(k=>isKey(k)&&!/code$/i.test(k)),date=keys.find(k=>/(^|[ _])date$/i.test(k)||/Date$/.test(k))||keys.find(k=>rows.some(r=>validDate(r[k]))&&rows.filter(r=>r[k]!==null).every(r=>/^\d{4}-\d\d-\d\d$/.test(r[k])))
 let numbers=keys.filter(k=>k!==date&&rows.some(r=>typeof r[k]==='number'))
 let dimensions=keys.filter(k=>!numbers.includes(k)&&k!==key&&k!==date)
 if(date)dimensions.push(date)
 if(key)dimensions.push(key)
 if(!dimensions.length)dimensions.push(keys[0])
 let aliases={Revenue:['sales','income','turnover','money earned'],Profit:['earnings','profitability'],Discount:['discounts','markdown'],Rescued:['food saved','recovered','meals saved'],Uncollected:['waste','missed pickups','lost food'],Offered:['available food']}
 let metrics=numbers.map((column,i)=>{
  let pct=kind==='sales'&&column==='Discount',avg=pct||/^(temperature|rating|score|rate)$/i.test(column)
  return {id:'m'+i,column,label:(avg?'Average ':'')+column.replace(/_/g,' '),op:avg?'avg':'sum',format:pct?'percent':/^(revenue|profit|sales|amount|cost)$/i.test(column)?'currency':'number',aliases:Object.hasOwn(aliases,column)?aliases[column]:[]}
 })
 const count={id:'count',column:null,op:'count',label:kind==='sales'?'Orders':kind==='rescue'?'Pickups':'Records',format:'number',aliases:['records','rows','count']}
 const reserved=new Set(keys.map(k=>k.replaceAll('_',' ').toLowerCase()))
 if(reserved.has(count.label.toLowerCase()))count.label='Row count'
 for(let m of [...metrics,count])m.aliases=m.aliases.filter(a=>!reserved.has(a.toLowerCase()))
 metrics.splice(2,0,count)
 return {key,date,numbers,dimensions,metrics,kind,columns:keys}
}

const median=a=>a.length%2?a[(a.length-1)/2]:(a[a.length/2]+a[a.length/2-1])/2
export function inspect(rows,schema){
 let issues=[],seen=new Map(),{key,date,columns,numbers,kind}=schema
 const add=(i,column,rule,detail,severity='Error')=>issues.push({record:i+1,column,rule,detail,severity})
 rows.forEach((r,i)=>{
  for(let k of columns)if(r[k]==null)add(i,k,'Missing value','Supply a value or confirm it is optional.')
  if(key&&r[key]!=null){
   if(seen.has(r[key]))add(i,key,'Duplicate key','First seen in record '+seen.get(r[key]))
   else seen.set(r[key],i+1)
  }
  if(date&&r[date]!=null&&!validDate(r[date]))add(i,date,'Invalid date','Use a valid YYYY-MM-DD date.')
  if(kind==='sales'&&(r.Discount<0||r.Discount>1))add(i,'Discount','Outside range','Expected a fraction from 0 to 1.')
  if(kind==='rescue'&&r.Offered!==r.Rescued+r.Uncollected)add(i,'Offered','Imbalance','Check collected and uncollected quantities.')
 })
 for(let k of columns.filter(c=>!numbers.includes(c)&&c!==date&&!isKey(c))){
  let values=rows.filter(r=>r[k]!=null)
  const numeric=v=>/^[+-]?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(v)
  if(values.length&&values.filter(r=>numeric(r[k])).length>=values.length/2){
   rows.forEach((r,i)=>{if(r[k]!=null&&!numeric(r[k]))add(i,k,'Mixed types','Check non-numeric entry. Column was retained as text.','Review')})
  }
 }
 for(let k of numbers){
  let xs=rows.map(r=>r[k]).filter(x=>x!=null).sort((a,b)=>a-b)
  if(xs.length<6)continue
  let center=median(xs),mad=median(xs.map(x=>Math.abs(x-center)).sort((a,b)=>a-b))
  rows.forEach((r,i)=>{if(r[k]!=null&&.67449*Math.abs(r[k]-center)>3.5*mad)add(i,k,'Outlier','Verify against median '+center,'Review')})
 }
 return issues
}
export function reconcile(a,b,key){
 if(!key||!Object.hasOwn(b[0],key)||!Object.hasOwn(a[0],key))throw Error('Choose a common key.')
 function index(rows){
  const map=new Map()
  for(let r of rows){
   if(r[key]==null||map.has(String(r[key])))throw Error('Both files need unique, complete keys.')
   map.set(String(r[key]),r)
  }
  return map
 }
 let l=index(a),r=index(b),result=[]
 for(let k of new Set([...l.keys(),...r.keys()])){
  let before=l.get(k),after=r.get(k)
  if(!before||!after)result.push({key:k,status:before?'Missing':'Added',columns:[]})
  else{
   let columns=[...new Set([...Object.keys(before),...Object.keys(after)])].filter(c=>before[c]!==after[c])
   if(columns.length)result.push({key:k,status:'Changed',columns})
  }
 }
 return result
}
