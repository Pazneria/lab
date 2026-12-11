import * as T from './vendor/three.module.min.js';
export function decode(data){
  const len=new DataView(data).getUint32(0,true);
  const info=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,len)));
  const types={Float32Array,Uint32Array,Uint16Array,Int16Array,Uint8Array};
  const get=([type,start,length,ch,norm])=>new T.BufferAttribute(new types[type](data,4+Math.ceil(len/4)*4+start,length),ch,norm);
  return info.map(({key,type,tex,attrs,index})=>{
    const g=new T.BufferGeometry();
    for(const [name,a] of Object.entries(attrs))g.setAttribute(name,get(a));
    g.setIndex(get(index));g.computeBoundingSphere();
    return {g,tex,type,key};
  });
}
export async function loadGeometry(){
  if(typeof DecompressionStream!=='undefined'){
    try{
      const response=await fetch(new URL('./room.pack',import.meta.url));
      if(!response.ok)throw new Error('No precompiled pack');
      const stream=response.body.pipeThrough(new DecompressionStream('gzip'));
      return decode(await new Response(stream).arrayBuffer());
    }catch(e){console.warn('Using the source geometry instead of the pack.',e)}
  }
  const {assemble}=await import('./assemble.js');
  return assemble();
}
