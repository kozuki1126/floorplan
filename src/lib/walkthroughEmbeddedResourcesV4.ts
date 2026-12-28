/** Strict input resource closure for bounded live-passive producer profile.
 * No renderer, physical material or complete geometry certification. */
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const arr=(j:Record<string,unknown>,k:string):unknown[]|null=>j[k]===undefined?[]:Array.isArray(j[k])?j[k]:null;
const index=(v:unknown,n:number):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<n;
const nonneg=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;
export function verifyWalkthroughEmbeddedResourcesV4(json:Record<string,unknown>,bin:ArrayBuffer){
 const fail=()=>null;
 // Bound recursion and visited nodes, reject any URI (including data URI).
 let visits=0;
 const closed=(v:unknown,depth=0):boolean=>{
  if(++visits>2_000_000||depth>64)return false;
  if(Array.isArray(v))return v.every(x=>closed(x,depth+1));
  return !obj(v)||Object.keys(v).every(k=>k!=='uri'&&closed(v[k],depth+1));
 };
 if(!closed(json))return fail();
 const buffers=arr(json,'buffers'),views=arr(json,'bufferViews'),images=arr(json,'images'),textures=arr(json,'textures'),samplers=arr(json,'samplers'),materials=arr(json,'materials');
 if(!buffers||buffers.length!==1||!obj(buffers[0])||!nonneg(buffers[0].byteLength)||buffers[0].byteLength<=0||bin.byteLength-buffers[0].byteLength<0||bin.byteLength-buffers[0].byteLength>3||!views||!images||!textures||!samplers||!materials)return fail();
 const ranges:{offset:number;size:number}[]=[];
 for(const x of views){
  if(!obj(x)||x.buffer!==0)return fail();
  const offset=x.byteOffset??0,size=x.byteLength;
  if(!nonneg(offset)||!nonneg(size)||size<=0||offset+size>buffers[0].byteLength)return fail();
  ranges.push({offset,size});
 }
 const bytes=new Uint8Array(bin),seen=new Set<number>();
 for(const x of images){
  if(!obj(x)||!index(x.bufferView,ranges.length)||x.mimeType!=='image/png'&&x.mimeType!=='image/jpeg')return fail();
  const r=ranges[x.bufferView],sig=x.mimeType==='image/png'?[137,80,78,71,13,10,26,10]:[255,216,255];
  if(r.size<sig.length||!sig.every((n,i)=>bytes[r.offset+i]===n))return fail();seen.add(x.bufferView);
 }
 for(const x of textures)if(!obj(x)||!index(x.source,images.length)||x.sampler!==undefined&&!index(x.sampler,samplers.length)||x.extensions!==undefined)return fail();
 let roles=0;
 const role=(v:unknown,depth=0):boolean=>{
  if(depth>64)return false;if(Array.isArray(v))return v.every(x=>role(x,depth+1));if(!obj(v))return true;
  for(const k of Object.keys(v)){const x=v[k];if(k.toLowerCase().endsWith('texture')&&obj(x)&&Object.hasOwn(x,'index')){if(!index(x.index,textures.length))return false;roles++}if(!role(x,depth+1))return false}
  return true;
 };
 if(!materials.every(x=>role(x)))return fail();
 return {logicalImages:images.length,logicalTextures:textures.length,uniqueEmbeddedImageViews:seen.size,materialTextureRoleRows:roles,bufferViews:views.length,externalUris:0 as const};
}
