// STORE method. Write UTF-8 ZIP entries, local headers and central directory.
export function zip(files){
 const encoder=new TextEncoder(),local=[],central=[]
 const u16=n=>[n&255,n>>>8&255],u32=n=>[...u16(n),...u16(n>>>16)]
 let offset=0,size=0
 for(let [path,text] of Object.entries(files)){
  const name=encoder.encode(path),data=encoder.encode(text)
  let crc=-1
  for(let byte of data){crc^=byte;for(let i=0;i<8;i++)crc=crc>>>1^(crc&1?0xedb88320:0)}
  const meta=[...u16(20),...u16(2048),0,0,0,0,33,0,...u32(~crc),...u32(data.length),...u32(data.length),...u16(name.length),0,0]
  const h=new Uint8Array([80,75,3,4,...meta,...name])
  const c=new Uint8Array([80,75,1,2,20,0,...meta,...Array(10).fill(0),...u32(offset),...name])
  local.push(h,data);central.push(c);offset+=h.length+data.length;size+=c.length
 }
 return new Blob([...local,...central,new Uint8Array([80,75,5,6,0,0,0,0,...u16(central.length),...u16(central.length),...u32(size),...u32(offset),0,0])],{type:'application/zip'})
}
