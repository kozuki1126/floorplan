/** Source-only proposal, matching V2 scope/lease interface without altering V1/V2.
 * Only these two exact committed transports; no generic transform admission. */
import JSZip from 'jszip';
import pins from './pins.json' with {type:'json'};
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x};
freeze(pins);
export const ids=Object.freeze(Object.keys(pins));
const pFor=id=>typeof id==='string'&&Object.hasOwn(pins,id)?pins[id]:null;
export const metadata=id=>pFor(id);
const assert=(v,msg)=>{if(!v)throw Error(msg)};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const copy=b=>Uint8Array.from(b);
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
const exact=async(b,p)=>b instanceof Uint8Array&&b.length===p.bytes&&await sha(b)===p.sha256;
const noExternal=x=>x===null||typeof x!=='object'||Object.entries(x).every(([k,v])=>!['uri','images','textures','extensions','extensionsUsed','extensionsRequired','sparse','animations','skins','cameras'].includes(k)&&noExternal(v));
const int=n=>Number.isSafeInteger(n)&&n>=0;
const names=['raw.json','near.glb','mid.glb','far.glb'],lods=['near','mid','far'];
const scopeValid=s=>s&&!!s.owner&&!!s.present&&typeof s.levelId==='string'&&s.levelId.length>0&&s.enabled===true&&['editing','viewing'].includes(s.mode)&&['replacementEpoch','levelGeneration','modeGeneration','selectionGeneration'].every(k=>int(s[k]));
const sameScope=(a,b)=>scopeValid(a)&&scopeValid(b)&&['owner','present','levelId','enabled','mode','replacementEpoch','levelGeneration','modeGeneration','selectionGeneration'].every(k=>a[k]===b[k]);
const current=(s,read,request)=>{try{return !!request()&&sameScope(s,read())}catch{return false}};
const guardAuthority=a=>a.nativeAssetPresetId===null&&a.actualPlacement===null&&a.actualInstalledEnvelope===null&&a.visual==='HOLD'&&['registration','nativeAdmission','placement','requirementFulfillment','pricing','budgetContribution','installation','physicalSupport','operation','modelDownloadEnabled','renderAdmission'].every(k=>a[k]===false);
function rawReceipt(profile,raw,p){
 const q=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
 assert(Array.isArray(q.rows)&&q.rows.length===3,'raw receipt rows');
 if(profile==='hierarchical-exact-extras-v1'){
  assert(q.status==='PASS_ALL_3_LOD_RAW_NOMINAL_REFERENCE_ONLY'&&q.nativeAdmission===false&&q.physicalSupport===false&&q.priceAdmission===false&&q.actualFit===null,'M10 raw authority');
 }else if(profile==='flat-exact-translations-v1'){
  assert(q.terminal==='PASS_MBK4M_04184_RAW_REFERENCE_ONLY_NOT_ADOPTED','MBK raw authority');
 }else throw Error('profile');
 for(const [i,lod]of lods.entries()){
  const r=q.rows[i],spec=p.lods[lod];assert(r.lod===lod&&r.bytes===spec.bytes&&r.sha256===spec.sha256&&r.draws===spec.draws,'raw pin');
  if(profile==='hierarchical-exact-extras-v1'){
   assert(r.status==='PASS_ACTUAL_RAW_NOMINAL_REFERENCE_ONLY'&&r.nativeAdmission===false&&r.visualAdmission===false&&r.actualFit===null&&r.sourceTriangleWindingExactAt0p001Mm&&r.noExternalResources&&r.rays.length===18&&Object.values(r.triangles).reduce((a,b)=>a+b,0)===spec.triangles,'M10 raw proof');
  }else assert(r.triangles===spec.triangles&&Object.keys(r.checks).length===13&&Object.values(r.checks).every(v=>v===true),'MBK raw proof');
 }
}
/** Same restricted V2 BIN gates, distinct original scene topology, exact per-node
 * translations only for MBK legacy. No rebase, coordinate normalization or generic
 * transform acceptance. Input is copied before all awaits. */
export async function verifyRoleGlb(id,lod,bytes){
 try{
  const p=pFor(id),g=p?.lods[lod];if(!g||!lods.includes(lod)||!(bytes instanceof Uint8Array)||bytes.length!==g.bytes)return null;
  const b=copy(bytes);if(!await exact(b,g))return null;const v=new DataView(b.buffer);
  assert(guardAuthority(p.authority),'authority');
  assert(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===b.length,'header');
  const n=v.getUint32(12,true),at=20+n;
  assert(n%4===0&&v.getUint32(16,true)===0x4e4f534a&&at+8<b.length&&v.getUint32(at+4,true)===0x004e4942,'chunk');
  const len=v.getUint32(at,true),bin=at+8;assert(len===g.embeddedBINBytes&&bin+len===b.length,'bin');
  const j=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b.subarray(20,at)));
  assert(j.asset.version==='2.0'&&noExternal(j)&&same(j.buffers,[{byteLength:len}]),'resource closure');
  assert(j.scene===0&&j.scenes.length===1&&same(j.scenes[0].nodes,g.sceneNodes)&&j.meshes.length===5&&j.materials.length===5,'scene');
  const hierarchical=p.profile==='hierarchical-exact-extras-v1',flat=p.profile==='flat-exact-translations-v1';assert(hierarchical||flat,'profile');
  assert(j.nodes.length===(hierarchical?6:5),'node count');
  if(hierarchical){
   assert(same(j.nodes[5],g.root)&&same(g.root.children,[0,1,2,3,4])&&g.root.name===p.assetRootId&&g.root.extras.assetId===p.assetRootId&&g.root.extras.model===p.sku&&g.root.extras.lod===lod&&g.root.extras.nativeAdmission===false&&g.root.extras.physicalSupport===false&&g.root.extras.functionalOptics===false,'root exact');
   assert(j.nodes.every(x=>!['matrix','translation','rotation','scale'].some(k=>Object.hasOwn(x,k))),'root/child transforms');
  }else{
   assert(g.root===null&&p.assetRootId===null&&same(g.sceneNodes,[0,1,2,3,4]),'legacy root exact');
   assert(j.nodes.every(x=>!['matrix','rotation','scale','children','extras'].some(k=>Object.hasOwn(x,k))),'legacy no other transform');
  }
  assert(j.bufferViews.every(q=>q.buffer===0&&int(q.byteOffset??0)&&int(q.byteLength)&&q.byteLength>0&&(q.byteOffset??0)+q.byteLength<=len&&!Object.hasOwn(q,'byteStride')),'buffers');
  function accessor(index,type,comp,arity){
   const a=j.accessors[index],q=j.bufferViews[a?.bufferView];assert(a&&q&&a.type===type&&a.componentType===comp&&int(a.count)&&a.count>0&&!Object.hasOwn(a,'normalized'),'accessor');
   const size=comp===5126?4:comp===5123?2:comp===5125?4:0,off=a.byteOffset??0;
   assert(size&&int(off)&&off+a.count*arity*size<=q.byteLength&&(off+(q.byteOffset??0))%size===0,'accessor range');
   const pos=bin+(q.byteOffset??0)+off;
   return {a,read:i=>comp===5126?v.getFloat32(pos+i*size,true):comp===5123?v.getUint16(pos+i*size,true):v.getUint32(pos+i*size,true)};
  }
  let tri=0,draw=0,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const [i,role]of g.roles.entries()){
   const node=j.nodes[i],mesh=j.meshes[i];
   assert(node.mesh===i&&same(node,role.node)&&mesh.name===role.meshName&&mesh.primitives.length===1,'node exact');
   if(hierarchical)assert(node.extras.referenceRole===node.name&&!Object.hasOwn(node,'translation'),'M10 role');
   else assert(!Object.hasOwn(node,'extras')&&(!Object.hasOwn(node,'translation')||node.translation.length===3&&node.translation.every(Number.isFinite)),'MBK exact translation only');
   const q=mesh.primitives[0];assert((q.mode??4)===4&&same(Object.keys(q.attributes).sort(),role.attributes)&&j.materials[q.material].name===role.material&&same(j.materials[q.material],role.materialObject),'primitive material');
   const pos=accessor(q.attributes.POSITION,'VEC3',5126,3),norm=accessor(q.attributes.NORMAL,'VEC3',5126,3),ix=accessor(q.indices,'SCALAR',j.accessors[q.indices].componentType,1);
   assert([5123,5125].includes(ix.a.componentType)&&ix.a.count===role.triangles*3&&norm.a.count===pos.a.count,'counts');
   // Original MBK legacy export has finite UV coordinates on exact three roles,
   // but no texture/material resource. Keep this separate from M10 no-UV profile.
   if(role.uvCount){assert(flat&&role.attributes.includes('TEXCOORD_0')&&role.uvCount===pos.a.count,'legacy UV pin');const uv=accessor(q.attributes.TEXCOORD_0,'VEC2',5126,2);assert(uv.a.count===role.uvCount,'UV count');for(let k=0;k<uv.a.count*2;k++)assert(Number.isFinite(uv.read(k)),'finite UV')}
   else assert(!Object.hasOwn(q.attributes,'TEXCOORD_0'),'unexpected UV');

   for(let k=0;k<ix.a.count;k++)assert(ix.read(k)<pos.a.count,'index range');
   const l=[Infinity,Infinity,Infinity],h=[-Infinity,-Infinity,-Infinity];
   for(let k=0;k<pos.a.count*3;k++){const f=pos.read(k);assert(Number.isFinite(f)&&Number.isFinite(norm.read(k)),'finite');l[k%3]=Math.min(l[k%3],f);h[k%3]=Math.max(h[k%3],f)}
   assert(same(l,pos.a.min)&&same(h,pos.a.max)&&same([l,h],role.localBoundsM),'local BIN bounds');
   for(let k=0;k<3;k++){const t=node.translation?.[k]??0;lo[k]=Math.min(lo[k],l[k]+t);hi[k]=Math.max(hi[k],h[k]+t)}
   tri+=role.triangles;draw++;
  }
  assert(tri===g.triangles&&draw===g.draws&&same([lo,hi],g.glbWorldBoundsM),'world BIN bounds/count');
  const whd=[0,2,1].map(i=>(hi[i]-lo[i])*1000);assert(whd.every((n,i)=>Math.abs(n-p.sourceWDH[i])<.001)&&lo[1]===0,'nominal mm');
  return freeze({id,lod,profile:p.profile,triangles:tri,draws:draw,bounds:[lo,hi],resourceClosure:true,actualBINVerified:true,visual:'HOLD'});
 }catch{return null}
}
/** Private same-scope viewer-only bytes. One mounted controller can keep at most
 * one lease; stale/unmounted/selection changed means no access. */
const leases=new WeakMap();
export async function openLease(id,archive,scope,read,requested=()=>true){
 const s=scope&&Object.freeze({...scope}),live=()=>current(s,read,requested);
 if(!live())return{ok:false,reason:'stale'};
 let retained={};
 try{
  const p=pFor(id);if(!p||!guardAuthority(p.authority)||!(archive instanceof Uint8Array)||archive.length!==p.transport.bytes)return{ok:false,reason:'source-hold'};
  const b=copy(archive);assert(await exact(b,p.transport),'transport pin');
  if(!live())return{ok:false,reason:'stale'};
  const zip=await JSZip.loadAsync(b,{checkCRC32:true});
  assert(same(Object.keys(zip.files),names)&&names.every(n=>!zip.files[n].dir&&zip.files[n].unsafeOriginalName===n),'exact members');
  const raw=await zip.file('raw.json').async('uint8array');assert(await exact(raw,p.raw),'raw pin');rawReceipt(p.profile,raw,p);
  const receipts={};
  for(const lod of lods){
   if(!live())return{ok:false,reason:'stale'};
   const x=await zip.file(lod+'.glb').async('uint8array'),r=await verifyRoleGlb(id,lod,x);assert(r,'role');
   receipts[lod]=r;retained[lod]=copy(x);
  }
  if(!live())return{ok:false,reason:'stale'};
  const lease=freeze({scope:'private-generated-equipment-reference-v3-only',metadata:p,receipts});leases.set(lease,{s,bytes:retained,requested});retained={};return{ok:true,lease};
 }catch{return{ok:false,reason:live()?'source-hold':'stale'}}
 finally{for(const b of Object.values(retained))b.fill(0);}
}
export function closeLease(lease){const d=leases.get(lease);if(d)for(const b of Object.values(d.bytes))b.fill(0);leases.delete(lease)}
export function leaseCurrent(lease,read){const d=leases.get(lease);return !!d&&current(d.s,read,d.requested)}
export function copyLod(lease,lod,read){const d=leases.get(lease);return d&&lods.includes(lod)&&leaseCurrent(lease,read)?copy(d.bytes[lod]).buffer:null}
export const copyNear=(lease,read)=>copyLod(lease,'near',read);
/** Future caller chooses exact same-origin private URI, no user URL or public path.
 * Modules unused by current build; no actual fetch in this source proof. */
export const privateTransportPath=id=>{assert(pFor(id),'source unavailable');return 'private-archive/'+id+'.zip'};
export async function fetchPrivate(id,asset,locationHref,signal,fetcher=fetch){
 const p=pFor(id);assert(p&&typeof asset==='string'&&signal&&!signal.aborted,'source unavailable');
 const base=new URL(locationHref),url=new URL(asset,base);
 assert(['http:','https:'].includes(base.protocol)&&url.origin===base.origin&&url.protocol===base.protocol&&!url.username&&!url.password&&!url.hash&&!url.search&&url.pathname.endsWith('/'+privateTransportPath(id)),'private URL');
 const response=await fetcher(url.href,{method:'GET',mode:'same-origin',credentials:'same-origin',redirect:'error',cache:'no-store',signal});
 try{
  assert(response.ok&&!response.redirected&&response.url===url.href&&response.body&&!signal.aborted,'response');
  const header=response.headers.get('content-length');assert(header===null||(/^\d+$/.test(header)&&Number(header)===p.transport.bytes),'length');
  const b=new Uint8Array(p.transport.bytes);let off=0;const r=response.body.getReader();
  try{while(true){const q=await r.read();assert(!signal.aborted,'abort');if(q.done)break;assert(q.value instanceof Uint8Array&&off+q.value.length<=b.length,'overflow');b.set(q.value,off);off+=q.value.length}assert(off===b.length,'short');return b}
  catch(e){try{await r.cancel()}catch{}throw e}finally{r.releaseLock()}
 }catch(e){try{await response.body?.cancel()}catch{}throw e}
}
