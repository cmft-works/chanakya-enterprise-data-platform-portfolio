// Isolation Forest. Shallow paths under random splits indicate unusual records.
// Fit and score in memory. Scores are relative signals, not error probabilities.
const expected=n=>n<2?0:n===2?1:2*(Math.log(n-1)+.5772156649)-2*(n-1)/n
export function isolationForest(rows,columns,{trees=64,seed=314159,subsample=2048,limit=10}={}){
 const usable=rows.map((r,i)=>i).filter(i=>columns.every(k=>Number.isFinite(rows[i][k])))
 if(!columns.length||usable.length<8)return []
 const n=Math.min(usable.length,subsample),maxDepth=Math.ceil(Math.log2(n))
 const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 const totals=new Float64Array(rows.length)
 function grow(ids,depth){
  if(depth>=maxDepth||ids.length<2)return {path:depth+expected(ids.length)}
  const remaining=columns.slice()
  while(remaining.length){
   let k=remaining.splice(Math.floor(random()*remaining.length),1)[0]
   let lo=Infinity,hi=-Infinity
   for(let i of ids){lo=Math.min(lo,rows[i][k]);hi=Math.max(hi,rows[i][k])}
   if(lo===hi)continue
   let cut=lo+(hi-lo)*random()
   if(cut>=hi)cut=lo
   const left=[],right=[]
   for(let i of ids)(rows[i][k]<=cut?left:right).push(i)
   return {k,cut,left:grow(left,depth+1),right:grow(right,depth+1)}
  }
  return {path:depth+expected(ids.length)}
 }
 for(let t=0;t<trees;t++){
  for(let i=0;i<n;i++){
   let j=i+Math.floor(random()*(usable.length-i))
   ;[usable[i],usable[j]]=[usable[j],usable[i]]
  }
  const root=grow(usable.slice(0,n),0)
  for(let i of usable){
   let node=root
   while(node.k!==undefined)node=rows[i][node.k]<=node.cut?node.left:node.right
   totals[i]+=node.path
  }
 }
 return usable.map(i=>({record:i+1,score:2**(-totals[i]/trees/expected(n))}))
  .sort((a,b)=>b.score-a.score||a.record-b.record).slice(0,limit)
}
