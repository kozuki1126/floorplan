/** Dormant isolated reference source candidate. No application imports, asset URL or
 * standard registry API. Caller must explicitly provide private transport bytes. */
import JSZip from 'jszip';
import pins from './pins.json' with {type:'json'};
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x};
freeze(pins);
export const ids=Object.freeze(Object.keys(pins));
const pFor=id=>typeof id==='string'&&Object.hasOwn(pins,id)?pins[id]:null;
export const metadata=id=>pFor(id);
const assert=(v,msg)=>{if(!v)throw Error(msg)};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(b).buffer)),v=>v.toString(16).padStart(2,'0')).join('');
const exact=async(b,p)=>b instanceof Uint8Array&&b.byteLength===p.bytes&&await sha(b)===p.sha256;
const noExternal=x=>x===null||typeof x!=='object'||Object.entries(x).every(([k,v])=>!['uri','images','textures','extensions','extensionsUsed','extensionsRequired','sparse','animations','skins','cameras'].includes(k)&&noExternal(v));
const int=n=>Number.isSafeInteger(n)&&n>=0;
const names=['raw.json','near.glb','mid.glb','far.glb'];
const lods=['near','mid','far'];
const copy=b=>Uint8Array.from(b);
const scopeValid=s=>s&&!!s.owner&&!!s.present&&typeof s.levelId==='string'&&s.levelId.length>0&&s.enabled===true&&['editing','viewing'].includes(s.mode)&&['replacementEpoch','levelGeneration','modeGeneration','selectionGeneration'].every(k=>int(s[k]));
const sameScope=(a,b)=>scopeValid(a)&&scopeValid(b)&&['owner','present','levelId','enabled','mode','replacementEpoch','levelGeneration','modeGeneration','selectionGeneration'].every(k=>a[k]===b[k]);
const current=(s,read,request)=>{try{return !!request()&&sameScope(s,read())}catch{return false}};
/** Exact bytes BEFORE any JSON parse. Independent BIN-decoded extrema and index
 * range, role hierarchy, primitive identity and no external resources. */
export async function verifyRoleGlb(id,lod,bytes){
 try{
  const p=pFor(id),g=p?.lods[lod];if(!g||!lods.includes(lod)||!await exact(bytes,g))return null;
  const b=copy(bytes),v=new DataView(b.buffer);
  assert(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===b.length,'header');
  const n=v.getUint32(12,true),at=20+n;
  assert(n%4===0&&v.getUint32(16,true)===0x4e4f534a&&at+8<b.length&&v.getUint32(at+4,true)===0x004e4942,'chunk');
  const len=v.getUint32(at,true),bin=at+8;assert(len===g.embeddedBINBytes&&bin+len===b.length,'bin');
  const j=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b.subarray(20,at)));
  assert(j.asset.version==='2.0'&&noExternal(j)&&same(j.buffers,[{byteLength:len}]),'resource closure');
  assert(j.scene===0&&j.scenes.length===1&&same(j.scenes[0].nodes,[g.roles.length]),'root scene');
  const root=j.nodes.at(-1);
  assert(j.nodes.length===g.roles.length+1&&j.meshes.length===g.roles.length&&root.name===p.assetRootId&&same(root.children,g.roles.map((_,i)=>i))&&root.extras.assetId===p.assetRootId&&root.extras.model===p.sku&&root.extras.lod===lod&&!Object.hasOwn(root,'mesh'),'root identity');
  assert(j.nodes.every(x=>!['matrix','translation','rotation','scale'].some(k=>Object.hasOwn(x,k))),'transforms');
  assert(j.bufferViews.every(q=>q.buffer===0&&int(q.byteOffset??0)&&int(q.byteLength)&&q.byteLength>0&&(q.byteOffset??0)+q.byteLength<=len&&!Object.hasOwn(q,'byteStride')),'buffer ranges');
  function accessor(index,type,comp,arity){
   const a=j.accessors[index],q=j.bufferViews[a?.bufferView];assert(a&&q&&a.type===type&&a.componentType===comp&&int(a.count)&&a.count>0&&!Object.hasOwn(a,'normalized'),'accessor');
   const size=comp===5126?4:comp===5123?2:comp===5125?4:0,off=a.byteOffset??0;
   assert(size&&int(off)&&off+a.count*arity*size<=q.byteLength&&(off+(q.byteOffset??0))%size===0,'accessor range');
   const pos=bin+(q.byteOffset??0)+off;
   return {a,read:i=>comp===5126?v.getFloat32(pos+i*size,true):comp===5123?v.getUint16(pos+i*size,true):v.getUint32(pos+i*size,true)};
  }
  let tri=0,draw=0,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const [i,role] of g.roles.entries()){
   const node=j.nodes[i],mesh=j.meshes[i];
   assert(node.mesh===i&&node.name===role.node&&node.extras.referenceRole===role.node&&!Object.hasOwn(node,'children')&&mesh.name===role.node&&mesh.primitives.length===role.primitives.length,'role hierarchy');
   for(const [k,r] of role.primitives.entries()){
    const q=mesh.primitives[k];assert((q.mode??4)===4&&same(Object.keys(q.attributes).sort(),['NORMAL','POSITION'])&&j.materials[q.material].name===r.material,'primitive role');
    const pos=accessor(q.attributes.POSITION,'VEC3',5126,3),norm=accessor(q.attributes.NORMAL,'VEC3',5126,3),ix=accessor(q.indices,'SCALAR',j.accessors[q.indices].componentType,1);
    assert([5123,5125].includes(ix.a.componentType)&&ix.a.count===r.triangles*3&&norm.a.count===pos.a.count,'primitive counts');
    for(let i=0;i<ix.a.count;i++)assert(ix.read(i)<pos.a.count,'index range');
    const l=[Infinity,Infinity,Infinity],h=[-Infinity,-Infinity,-Infinity];
    for(let i=0;i<pos.a.count*3;i++){const f=pos.read(i);assert(Number.isFinite(f)&&Number.isFinite(norm.read(i)),'finite vertex');l[i%3]=Math.min(l[i%3],f);h[i%3]=Math.max(h[i%3],f)}
    assert(same(l,pos.a.min)&&same(h,pos.a.max),'actual BIN extrema vs metadata');
    for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],l[i]);hi[i]=Math.max(hi[i],h[i])}
    tri+=r.triangles;draw++;
   }
  }
  assert(tri===g.triangles&&draw===g.draws&&same([lo,hi],g.glbWorldBoundsM),'exact bounds/count');
  const whd=[0,2,1].map(i=>(hi[i]-lo[i])*1000);assert(whd.every((n,i)=>Math.abs(n-p.sourceWDH[i])<.001)&&lo[1]===0,'source mm envelope');
  return freeze({id,lod,triangles:tri,draws:draw,bounds:[lo,hi],roles:g.roles,resourceClosure:true,actualBINVerified:true});
 }catch{return null}
}
/** Metadata lease, only live same-scope viewer receives a copied Near buffer.
 * No descriptor, byte payload, fixture or purchase data exposed in metadata. */
const leases=new WeakMap();
export async function openLease(id,archive,scope,read,requested=()=>true){
 const s=scope&&Object.freeze({...scope}),live=()=>current(s,read,requested);
 if(!live())return{ok:false,reason:'stale'};
 try{
  const p=pFor(id);if(!p||!(archive instanceof Uint8Array)||archive.length!==p.transport.bytes)return{ok:false,reason:'source-hold'};
  const b=copy(archive);assert(await exact(b,p.transport),'transport pin');
  if(!live())return{ok:false,reason:'stale'};
  const zip=await JSZip.loadAsync(b,{checkCRC32:true});
  assert(same(Object.keys(zip.files),names)&&names.every(n=>!zip.files[n].dir&&zip.files[n].unsafeOriginalName===n),'exact members');
  const raw=await zip.file('raw.json').async('uint8array');assert(await exact(raw,p.raw),'raw pin');
  const receipts={};let near=null;
  for(const lod of lods){if(!live())return{ok:false,reason:'stale'};const x=await zip.file(lod+'.glb').async('uint8array');const r=await verifyRoleGlb(id,lod,x);assert(r,'role');receipts[lod]=r;if(lod==='near')near=copy(x)}
  if(!live())return{ok:false,reason:'stale'};
  const lease=freeze({scope:'private-bagging-reference-v2-only',metadata:p,receipts});
  leases.set(lease,{s,near,requested});
  return{ok:true,lease};
 }catch{return{ok:false,reason:live()?'source-hold':'stale'}}
}
export function closeLease(lease){const d=leases.get(lease);if(d)d.near.fill(0);leases.delete(lease)}
export function leaseCurrent(lease,read){const d=leases.get(lease);return !!d&&current(d.s,read,d.requested)}
export function copyNear(lease,read){const d=leases.get(lease);return d&&leaseCurrent(lease,read)?copy(d.near).buffer:null}
/** Explicit same-origin fetch only, exact pinned length and SHA are checked by
 * openLease. Caller supplies known private build asset mapping; never URL from user. */
export async function fetchPrivate(id,asset,locationHref,signal,fetcher=fetch){
 const p=pFor(id);assert(p&&typeof asset==='string'&&signal&&!signal.aborted,'source unavailable');
 const base=new URL(locationHref),url=new URL(asset,base);
 assert(['http:','https:'].includes(base.protocol)&&url.origin===base.origin&&url.protocol===base.protocol&&!url.username&&!url.password&&!url.hash&&!url.search&&url.pathname.endsWith('/'+id+'.zip'),'private url');
 const response=await fetcher(url.href,{method:'GET',mode:'same-origin',credentials:'same-origin',redirect:'error',cache:'no-store',signal});
 try{
  assert(response.ok&&!response.redirected&&response.url===url.href&&response.body&&!signal.aborted,'response');
  const header=response.headers.get('content-length');assert(header===null||(/^\d+$/.test(header)&&Number(header)===p.transport.bytes),'length');
  const b=new Uint8Array(p.transport.bytes);let off=0;const r=response.body.getReader();
  try{while(true){const q=await r.read();assert(!signal.aborted,'abort');if(q.done)break;assert(q.value instanceof Uint8Array&&off+q.value.length<=b.length,'overflow');b.set(q.value,off);off+=q.value.length}assert(off===b.length,'short');return b}
  catch(e){try{await r.cancel()}catch{}throw e}finally{r.releaseLock()}
 }catch(e){try{await response.body?.cancel()}catch{}throw e}
}
