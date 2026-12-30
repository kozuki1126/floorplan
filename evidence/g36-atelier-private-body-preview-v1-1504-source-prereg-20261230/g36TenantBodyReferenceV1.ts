import JSZip from 'jszip';
import type {FloorplanDocument} from '../types';
import {fixtureBounds} from './geometry';
import {walkthroughSourceCanonicalV1} from './walkthroughPlanV1';
import {archiveReferenceSameScope,type ArchiveReadScope} from './archiveGeneratedReferenceSourceV1';
/** Isolated read-only source preview; never a catalog or native placement ID. */
export const G36_PRIVATE_FLAG_V1='VITE_G36_TENANT_BODY_REFERENCE_V1_PRIVATE';
const lods=['near','mid','far'] as const;
export type G36Lod=typeof lods[number];
const native={bytes:36719,sha256:'e6ef6fea421e53931b98c337ebdab44b599c2ebeaacd1074ecf62f44a02e6bbc'};
const archive={bytes:29769,sha256:'7b0ab9392f4982d7be6f3687c8f76fe4c3bf5ffced919526b32162771f2230e6'};
const rawAudit={bytes:12763,sha256:'f0ba0b97e058a87293a6235c8a57a564f63d2548b8c80b4e316695c047c4310d'};
export const G36_DIMENSIONS_V1=Object.freeze({catalogMm:Object.freeze([270,173,1517] as const),rawMm:Object.freeze([270,173.17,1517] as const),depthDeltaMm:.17,priceYen:null});
const pins={
 near:{bytes:21968,sha256:'25e9ee4e3a516cced1f3c3e8380a86886e7cd0e12c0665e8878b51a970558b24',tri:[648,16,36,40],suffix:''},
 mid:{bytes:16172,sha256:'57b0f4e6f1fc27abcc9c756cded5e8463fe6cc865f52c7666629bd88d5e36d45',tri:[428,12,20,24],suffix:'.001'},
 far:{bytes:14340,sha256:'6a4578b98d64eb8cefaff7fa9ff39cb277c26b5566b89a3634d92b58322939bf',tri:[376,8,12,16],suffix:'.002'},
} as const;
const members=['README.md','baseline_generate.py','patch_alpha.py','audit_raw.py','compare_audit.py','baseline-raw-audit.json','raw-audit.json','alpha-diff.json','comparison.json','g36-near.glb','g36-mid.glb','g36-far.glb'];
const roles=['white satin cover approximate','gray recessed accent approximation','clear acrylic optical proxy','clear acrylic edge proxy'];
const alphas=[1,1,.035,.44];
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const check=(v:unknown)=>{if(!v)throw Error('G36 source HOLD');};
const uint=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
const noExternal=(v:unknown):boolean=>v===null||typeof v!=='object'||Object.entries(v).every(([k,x])=>!['uri','extensions','extensionsUsed','extensionsRequired','images','textures','sparse','skins','animations','cameras'].includes(k)&&noExternal(x));
const exact=async(b:Uint8Array,p:{bytes:number;sha256:string})=>b.length===p.bytes&&Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(b).buffer)),n=>n.toString(16).padStart(2,'0')).join('')===p.sha256;
type RawReceipt={lod:G36Lod;triangles:number;materials:number;boundsWDH:readonly number[];sha256:string;bytes:number};
/** Read authenticated binary position/index data as well as exact material/role/header. */
export async function verifyG36LodV1(lod:G36Lod,input:Uint8Array):Promise<RawReceipt|null>{
 try{
  if(!lods.includes(lod))return null;
  const b=Uint8Array.from(input),p=pins[lod];if(!await exact(b,p))return null;
  const d=new DataView(b.buffer),jl=d.getUint32(12,true),bh=20+jl,bs=bh+8,bl=d.getUint32(bh,true);
  check(d.getUint32(0,true)===0x46546c67&&d.getUint32(4,true)===2&&d.getUint32(8,true)===b.length&&jl>0&&jl%4===0&&d.getUint32(16,true)===0x4e4f534a&&d.getUint32(bh+4,true)===0x004e4942&&bs+bl===b.length);
  const j=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b.subarray(20,bh)));
  check(noExternal(j)&&j.asset.version==='2.0'&&j.scene===0&&j.scenes.length===1&&same(j.scenes[0].nodes,[0])&&j.nodes.length===1&&j.nodes[0].mesh===0&&j.nodes[0].name==='G36_white_OFF_'+lod&&!['matrix','translation','rotation','scale','children'].some(k=>Object.hasOwn(j.nodes[0],k)));
  check(j.meshes.length===1&&j.meshes[0].primitives.length===4&&j.materials.length===4&&j.buffers.length===1&&j.buffers[0].byteLength===bl);
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];let triangles=0;
  for(let i=0;i<4;i++){
   const m=j.materials[i],q=j.meshes[0].primitives[i];
   check(m.name===roles[i]+p.suffix&&(m.alphaMode??'OPAQUE')===(i<2?'OPAQUE':'BLEND')&&Math.abs(m.pbrMetallicRoughness.baseColorFactor[3]-alphas[i]!)<1e-6);
   check(q.material===i&&(q.mode??4)===4&&same(Object.keys(q.attributes).sort(),['NORMAL','POSITION']));
   const access=(ix:number,t:string,c:number,u:number)=>{
    check(uint(ix)&&ix<j.accessors.length);const a=j.accessors[ix],v=j.bufferViews[a.bufferView];
    check(a.type===t&&a.componentType===c&&uint(a.count)&&a.count>0&&v.buffer===0&&!Object.hasOwn(v,'byteStride')&&uint(v.byteOffset??0)&&uint(v.byteLength)&&uint(a.byteOffset??0)&&(a.byteOffset??0)+a.count*u<=v.byteLength&&(v.byteOffset??0)+v.byteLength<=bl);
    return {count:a.count as number,start:bs+(v.byteOffset??0)+(a.byteOffset??0),min:a.min,max:a.max};
   };
   const pos=access(q.attributes.POSITION,'VEC3',5126,12),nor=access(q.attributes.NORMAL,'VEC3',5126,12),idx=access(q.indices,'SCALAR',5123,2);
   check(pos.count===nor.count&&idx.count===p.tri[i]!*3);
   const mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity];
   for(let v=0;v<pos.count;v++)for(let k=0;k<3;k++){const n=d.getFloat32(pos.start+v*12+k*4,true);check(Number.isFinite(n)&&Number.isFinite(d.getFloat32(nor.start+v*12+k*4,true)));mn[k]=Math.min(mn[k]!,n);mx[k]=Math.max(mx[k]!,n);lo[k]=Math.min(lo[k]!,n);hi[k]=Math.max(hi[k]!,n);}
   check(same(mn,pos.min)&&same(mx,pos.max));for(let v=0;v<idx.count;v++)check(d.getUint16(idx.start+v*2,true)<pos.count);
   triangles+=idx.count/3;
  }
  const dims=[(hi[0]!-lo[0]!)*1000,(hi[2]!-lo[2]!)*1000,(hi[1]!-lo[1]!)*1000];
  check(dims.every((v,i)=>Math.abs(v-G36_DIMENSIONS_V1.rawMm[i]!)<.001)&&Math.abs(lo[1]!*1000)<.001);
  return {lod,triangles,materials:4,boundsWDH:dims,sha256:p.sha256,bytes:p.bytes};
 }catch{return null;}
}
export type G36Scope={scope:ArchiveReadScope;generation:number;entryId:string;document:FloorplanDocument};
export type G36Read=()=>G36Scope|null;
export type G36Lease=Readonly<{id:'BL041-G36-A1';lods:readonly Readonly<RawReceipt>[];archiveSHA256:string}>;
const leases=new WeakMap<G36Lease,{bound:G36Scope;canonical:string;raw:Record<G36Lod,Uint8Array>}>();
const valid=(s:G36Scope)=>s.scope.enabled===true&&s.scope.levelId==='level_ground'&&s.entryId==='opening-atelier-entry'&&s.document.project.id==='fiction-atelier-facility-reference-v1'&&uint(s.generation)&&!!s.scope.owner&&!!s.scope.present&&['editing','viewing'].includes(s.scope.mode)&&[s.scope.replacementEpoch,s.scope.levelGeneration,s.scope.modeGeneration].every(uint);
function live(bound:G36Scope,canonical:string,read:G36Read,requested:()=>boolean=()=>true){
 try{const n=read();return !!n&&requested()&&valid(bound)&&valid(n)&&archiveReferenceSameScope(bound.scope,n.scope)&&bound.generation===n.generation&&walkthroughSourceCanonicalV1(n.document)===canonical;}catch{return false;}
}
export function g36Current(l:G36Lease,read:G36Read){const x=leases.get(l);if(!x)return false;if(!live(x.bound,x.canonical,read)){leases.delete(l);return false;}return true;}
export function closeG36(l:G36Lease){leases.delete(l);}
const fail=(reason:'disabled'|'stale'|'source-hold')=>({ok:false as const,reason});
export async function openG36(input:{native:Uint8Array;archive:Uint8Array},bound:G36Scope,read:G36Read,requested:()=>boolean=()=>true,enabled=false){
 if(enabled!==true)return fail('disabled');
 try{
  const anchor={...bound,scope:Object.freeze({...bound.scope})};const c=walkthroughSourceCanonicalV1(anchor.document);if(!c||!live(anchor,c,read,requested))return fail('stale');
  if(input.native.length!==native.bytes||input.archive.length!==archive.bytes)return fail('source-hold');
  const n=Uint8Array.from(input.native),z=Uint8Array.from(input.archive);
  if(!await exact(n,native)||!live(anchor,c,read,requested))return fail('source-hold');
  if(walkthroughSourceCanonicalV1(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(n)))!==c)return fail('source-hold');
  if(!await exact(z,archive)||!live(anchor,c,read,requested))return fail('source-hold');
  const zip=await JSZip.loadAsync(z);
  if(!live(anchor,c,read,requested))return fail('stale');
  if(!same(Object.keys(zip.files).sort(),[...members].sort())||members.some(x=>!zip.file(x)||zip.files[x]?.dir))return fail('source-hold');
  if(!await exact(await zip.file('raw-audit.json')!.async('uint8array'),rawAudit)||!live(anchor,c,read,requested))return fail('source-hold');
  const raw={} as Record<G36Lod,Uint8Array>,rs:Readonly<RawReceipt>[]=[];
  for(const lod of lods){const b=await zip.file('g36-'+lod+'.glb')!.async('uint8array'),r=await verifyG36LodV1(lod,b);if(!r||!live(anchor,c,read,requested))return fail('source-hold');raw[lod]=Uint8Array.from(b);rs.push(Object.freeze({...r,boundsWDH:Object.freeze([...r.boundsWDH])}));}
  if(!live(anchor,c,read,requested))return fail('stale');
  const lease=Object.freeze({id:'BL041-G36-A1' as const,lods:Object.freeze(rs),archiveSHA256:archive.sha256});
  leases.set(lease,{bound:anchor,canonical:c,raw});return {ok:true as const,lease};
 }catch{return fail('source-hold');}
}
export function copyG36(l:G36Lease,lod:G36Lod,read:G36Read){
 const r=leases.get(l);return r&&lods.includes(lod)&&g36Current(l,read)?Uint8Array.from(r.raw[lod]).buffer:null;
}
type Box=readonly[number,number,number,number];
const pair:readonly Box[]=[[3000,10250,3173.17,10520],[5226.83,10250,5400,10520]];
const area=(a:Box,b:Box)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
const gap=(a:Box,b:Box)=>Math.hypot(Math.max(b[0]-a[2],a[0]-b[2],0),Math.max(b[1]-a[3],a[1]-b[3],0));
export function previewG36(l:G36Lease,choice:0|2,read:G36Read){
 if((choice!==0&&choice!==2)||!g36Current(l,read))return null;
 try{
  const n=read(),saved=leases.get(l);if(!n||!saved||!live(saved.bound,saved.canonical,()=>n)||!g36Current(l,read))return null;const d=n.document;
  const e=d.openings.find(o=>o.id===n.entryId),w=d.walls.find(o=>o.id==='wall-atelier-front'),z=d.zones.find(o=>o.id==='zone-fiction-atelier-7'),c=d.project.tenantContext;
  if(d.fixtures.length!==13||!e||!w||!z||!c||e.hostWallId!==w.id||e.width!==2.4||e.height!==2.25||e.offset!==4.2||e.kind!=='passage'||e.operation!=='none'||e.sillHeight!==0||w.start.y!==10.8||w.end.y!==10.8||w.thickness!==.12||c.primaryFrontEdgeId!=='atelier-e2'||c.edges.find(e=>e.id==='atelier-e2')?.owner!=='shared')return null;
  const fx=d.fixtures.map(f=>{const b=fixtureBounds(f);return {id:f.id,box:[b.x*1000,b.y*1000,(b.x+b.width)*1000,(b.y+b.depth)*1000] as Box};});
  const zone:Box=[z.x*1000,z.y*1000,(z.x+z.width)*1000,(z.y+z.depth)*1000];
  const bodies=(choice===2?pair:[]).map(box=>{const nearest=[...fx].sort((a,b)=>gap(box,a.box)-gap(box,b.box))[0]!;
   return {box:[...box] as unknown as Box,rotationDeg:90 as const,zoneOverlapMm2:area(box,zone),wallInnerGapMm:10740-box[3],commonDatumGapMm:10800-box[3],overlaps:fx.filter(f=>area(box,f.box)>1e-6).map(f=>f.id),nearestBody:{id:nearest.id,gapMm:gap(box,nearest.box)}};});
  if(!g36Current(l,read)||bodies.some(b=>b.overlaps.length))return null;
  return {choice,bodies,sourceOpeningWidthMm:2400,nominalRawBodyGapMm:choice===2?2053.66:2400,nominalCatalogBodyGapMm:choice===2?2054:2400,sourcePlanningAisleMm:1300,actualQuantity:null,priceYen:null,scope:'isolated-body-reference' as const,securityEffect:'not-assessed' as const,usableOpeningWidth:'not-assessed' as const,installation:'not-assessed' as const,tenantCommon:'reference-only' as const,fireEgress:'not-assessed' as const};
 }catch{return null;}
}
