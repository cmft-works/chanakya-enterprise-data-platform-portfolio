// Maximum delivered kilograms first. Minimize per-kg transport cost second.
// Negative-cost reverse residual edges can undo an earlier assignment.
export function allocate({donors,pantries,routes}){
 if(![donors,pantries,routes].every(Array.isArray)||donors.length+pantries.length>200||routes.length>3000)throw Error('Use arrays with at most 200 sites and 3,000 routes.')
 const graph=Array.from({length:donors.length+pantries.length+2},()=>[])
 const start=0,end=graph.length-1
 function integer(x){
  if(!Number.isSafeInteger(x)||x<0||x>100000)throw Error('Expected whole quantities and costs from 0 to 100,000.')
  return x
 }
 function edge(a,b,capacity,cost){
  let f={to:b,remaining:capacity,cost},back={to:a,remaining:0,cost:-cost}
  f.reverse=back;back.reverse=f
  graph[a].push(f);graph[b].push(back)
  return f
 }
 const supply=new Map(),demand=new Map()
 function add(map,id,node,line){
  if(typeof id!=='string'||!id.trim()||map.has(id))throw Error('Use unique nonempty site names.')
  map.set(id,{node,line})
 }
 donors.forEach(({id,kg},i)=>add(supply,id,i+1,edge(start,i+1,integer(kg),0)))
 pantries.forEach(({id,capacity},i)=>add(demand,id,end-i-1,edge(end-i-1,end,integer(capacity),0)))
 const lines=routes.map(({from,to,cost,limit=100000})=>{
  if(!supply.has(from)||!demand.has(to))throw Error('Unknown route endpoint.')
  return {from,to,cost,line:edge(supply.get(from).node,demand.get(to).node,integer(limit),integer(cost))}
 })
 let deliveredKg=0,totalCost=0
 for(;;){
  const dist=graph.map(()=>Infinity),path=[]
  dist[start]=0
  for(let pass=1;pass<graph.length;pass++){
   let changed=false
   for(let u=0;u<graph.length;u++)for(let arc of graph[u]){
    let v=arc.to
    if(arc.remaining>0&&dist[u]+arc.cost<dist[v]){
     dist[v]=dist[u]+arc.cost;path[v]={u,arc};changed=true
    }
   }
   if(!changed)break
  }
  if(!path[end])break
  let flow=Infinity
  for(let v=end;v!==start;v=path[v].u)flow=Math.min(flow,path[v].arc.remaining)
  for(let v=end;v!==start;v=path[v].u){
   const {arc}=path[v]
   arc.remaining-=flow;arc.reverse.remaining+=flow
  }
  deliveredKg+=flow;totalCost+=flow*dist[end]
 }
 const remaining=map=>Object.fromEntries([...map].map(([id,{line}])=>[id,line.remaining]))
 return {deliveredKg,totalCost,deliveries:lines.map(({from,to,cost,line})=>({from,to,kg:line.reverse.remaining,cost:cost*line.reverse.remaining})).filter(r=>r.kg),unallocatedKg:remaining(supply),unusedCapacityKg:remaining(demand)}
}
