/** Scratch adapter proposal, not part of the shipping app. Typed structural read of r185
 * renderer.properties only; never edits that store, program.usedTimes, or shader cache. */
import * as THREE from 'three';
import {selectShaderMaterialLease,type LeaseProgram,type LeaseTexture,type LeaseCandidate} from './shaderMaterialLease';
type ProgramRef=LeaseProgram&{usedTimes:number};
type MaterialProperties={programs?:Map<string,unknown>;uniforms?:unknown;environment?:unknown;envMap?:unknown};
function inspectProgram(value:unknown,key:string):ProgramRef|null{
 if(!value||typeof value!=='object')return null;
 const v=value as {id?:unknown;cacheKey?:unknown;usedTimes?:unknown};
 if(typeof v.id!=='number'||!Number.isInteger(v.id)||v.id<0||v.cacheKey!==key||!key||typeof v.usedTimes!=='number'||!Number.isInteger(v.usedTimes)||v.usedTimes<1)return null;
 return {id:v.id,key,usedTimes:v.usedTimes};
}
function materialPrograms(renderer:THREE.WebGLRenderer,material:THREE.Material):{programs:ProgramRef[];properties:MaterialProperties}|null{
 if(!renderer.properties.has(material))return {programs:[],properties:{}};
 const properties=renderer.properties.get(material) as MaterialProperties;
 if(!properties.programs)return {programs:[],properties};
 if(!(properties.programs instanceof Map))return null;
 const programs:ProgramRef[]=[];
 for(const [key,value] of properties.programs){if(typeof key!=='string')return null;const p=inspectProgram(value,key);if(!p)return null;programs.push(p);}
 return {programs,properties};
}
function sourceImageBytes(value:unknown):number|null{
 if(Array.isArray(value)){
   const a=value.map(sourceImageBytes);return a.some(v=>v===null)?null:a.reduce<number>((n,v)=>n+(v??0),0);
 }
 if(!value||typeof value!=='object')return null;
 const image=value as {width?:unknown;height?:unknown;depth?:unknown;data?:unknown;naturalWidth?:unknown;naturalHeight?:unknown};
 const w=typeof image.naturalWidth==='number'&&image.naturalWidth>0?image.naturalWidth:image.width;
 const h=typeof image.naturalHeight==='number'&&image.naturalHeight>0?image.naturalHeight:image.height;
 const depth=image.depth===undefined?1:image.depth;
 if(typeof w!=='number'||typeof h!=='number'||typeof depth!=='number'||![w,h,depth].every(v=>Number.isSafeInteger(v)&&v>0))return null;
 // Canvas/image decode bound RGBA8; DataTexture data gives its actual element width. Count the larger.
 const pixels=w*h*depth*4;
 const dataBytes=ArrayBuffer.isView(image.data)||image.data instanceof ArrayBuffer?image.data.byteLength:image.data==null?0:null;
 if(dataBytes===null)return null;
 const n=Math.max(pixels,dataBytes);
 return Number.isSafeInteger(n)?n:null;
}
function textureCost(texture:THREE.Texture):LeaseTexture[]|null{
 if((texture as THREE.Texture&{isVideoTexture?:boolean}).isVideoTexture)return null;
 const source=texture.source;
 if(!source||!source.uuid)return null;
 const bytes=sourceImageBytes(source.data);
 if(bytes===null)return null;
 const rows:LeaseTexture[]=[{id:'source:'+source.uuid,estimatedBytes:bytes}];
 for(let i=0;i<texture.mipmaps.length;i++){
   const n=sourceImageBytes(texture.mipmaps[i]);if(n===null)return null;
   rows.push({id:'mipmap:'+texture.uuid+':'+i,estimatedBytes:n});
 }
 return rows;
}
function estimateMaterialTextures(material:THREE.Material,properties:MaterialProperties):LeaseTexture[]|null{
 const found=new Map<string,number>(),seen=new WeakSet<object>();let nodes=0;
 function walk(v:unknown,depth:number):boolean{
  if(v===null||v===undefined||['string','boolean','number'].includes(typeof v))return true;
  if(typeof v!=='object'||depth>8||++nodes>4096)return false;
  if(seen.has(v))return true;seen.add(v);
  if(v instanceof THREE.Texture){
   const costs=textureCost(v);if(!costs)return false;
   for(const x of costs){if(found.has(x.id)&&found.get(x.id)!==x.estimatedBytes)return false;found.set(x.id,x.estimatedBytes);}
   return true;
  }
  if(ArrayBuffer.isView(v))return v.byteLength<=65536;
  if(v instanceof THREE.Color||v instanceof THREE.Vector2||v instanceof THREE.Vector3||v instanceof THREE.Vector4||v instanceof THREE.Matrix3||v instanceof THREE.Matrix4||v instanceof THREE.Quaternion)return true;
  if(Array.isArray(v))return v.length<=512&&v.every(x=>walk(x,depth+1));
  if(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null)return Object.values(v).every(x=>walk(x,depth+1));
  return false;
 }
 // Direct material fields can reference maps; skip functions/primitive structural flags; userData
 // and renderer uniforms are scanned conservatively and cannot retain unknown object graphs.
 for(const v of Object.values(material)){
   if(v instanceof THREE.Texture&&!walk(v,0))return null;
 }
 if(!walk(material.userData,0)||!walk(properties.uniforms,0)||!walk(properties.environment,0)||!walk(properties.envMap,0))return null;
 return [...found].map(([id,estimatedBytes])=>({id,estimatedBytes}));
}
function imported(object:THREE.Object3D):boolean{
 for(let o:THREE.Object3D|null=object;o;o=o.parent)if(o.name.startsWith('Imported_')||o.userData.importedAssetVerifiedPresetId)return true;
 return false;
}
function collectMaterials(roots:readonly THREE.Object3D[]):Map<THREE.Material,boolean>{
 const result=new Map<THREE.Material,boolean>();
 for(const root of roots)root.traverse(o=>{
   const m=(o as THREE.Mesh).material;if(!m)return;
   for(const item of Array.isArray(m)?m:[m]){
    const isImported=imported(o);
    result.set(item,(result.get(item)??false)||isImported);
   }
 });
 return result;
}
export type ShaderLeaseAudit = Readonly<{
 status:'eligible'|'skipped';reason:string;outgoingMaterialCount:number;incomingMaterialCount:number;
 requiredPrograms:readonly LeaseProgram[];eligibleOwnerCount:number;eligiblePrograms:readonly LeaseProgram[];missingProgramIds:readonly number[];
 rejectedOwners:Readonly<Record<string,number>>;selection:{materials:number;programIds:readonly number[];programKeys:readonly string[];textureBytes:number}|null;
}>;
/** Plan and audit only. The diagnostic contains no actual material or texture references. */
export function auditThreeShaderLease(renderer:THREE.WebGLRenderer,outgoing:readonly THREE.Object3D[],incoming:readonly THREE.Object3D[]){
 const toDispose=collectMaterials(outgoing),stillOwned=collectMaterials(incoming);
 const refs=new Map<number,{program:ProgramRef;count:number;ordinary:boolean}>();
 const eligible:LeaseCandidate<THREE.Material>[]=[];
 const rejectedOwners:Record<string,number>={};
 const reject=(reason:string)=>{rejectedOwners[reason]=(rejectedOwners[reason]??0)+1;};
 const assemble=(reason:string,required:LeaseProgram[]=[],plan:ReturnType<typeof selectShaderMaterialLease<THREE.Material>>=null)=>{
  const known=new Map<number,LeaseProgram>();eligible.forEach(x=>x.programs.forEach(p=>known.set(p.id,{id:p.id,key:p.key})));
  const observation:ShaderLeaseAudit={status:plan?'eligible':'skipped',reason,outgoingMaterialCount:toDispose.size,incomingMaterialCount:stillOwned.size,
   requiredPrograms:required.map(p=>({id:p.id,key:p.key})),eligibleOwnerCount:eligible.length,eligiblePrograms:[...known.values()],missingProgramIds:required.filter(p=>known.get(p.id)?.key!==p.key).map(p=>p.id),
   rejectedOwners,selection:plan?{materials:plan.materials.length,programIds:plan.programIds,programKeys:plan.programKeys,textureBytes:plan.estimatedTextureBytes}:null};
  return {plan,observation};
 };
 for(const [material,isImported]of toDispose){
  if(material.userData.sharedResource||stillOwned.has(material)){reject('shared-or-still-owned');continue;}
  const inspection=materialPrograms(renderer,material);if(!inspection)return assemble('unknown-program-properties');
  const {programs,properties}=inspection;
  for(const p of programs){
   const existing=refs.get(p.id);
   if(existing&&(existing.program.key!==p.key||existing.program.usedTimes!==p.usedTimes))return assemble('inconsistent-program-identity');
   refs.set(p.id,{program:p,count:(existing?.count??0)+1,ordinary:(existing?.ordinary??false)||!isImported});
  }
  if(isImported){reject('imported');continue;}
  if(!programs.length){reject('uncompiled');continue;}
  if(!(material instanceof THREE.MeshBasicMaterial||material instanceof THREE.MeshStandardMaterial)){reject('unsupported-material');continue;}
  // Known own fast-oak shader callback is static/finite, no unknown external closures.
  const defaultCallback=material.onBeforeCompile===THREE.Material.prototype.onBeforeCompile;
  const knownOak=programs.every(p=>p.key.endsWith('fast-oak-world-top-boards-v2'));
  if(!defaultCallback&&!knownOak){reject('unknown-custom-callback');continue;}
  const textures=estimateMaterialTextures(material,properties);if(!textures){reject('unknown-texture-or-uniform-source');continue;}
  eligible.push({id:material.uuid,material,programs,textures});
 }
 const required:LeaseProgram[]=[];
 for(const row of refs.values()){
  if(row.count>row.program.usedTimes)return assemble('inconsistent-refcount');
  if(row.ordinary&&row.count===row.program.usedTimes)required.push(row.program);
 }
 if(!required.length)return assemble('no-disappearing-core-programs');
 const missing=required.filter(p=>!eligible.some(c=>c.programs.some(q=>q.id===p.id&&q.key===p.key)));
 if(missing.length)return assemble('incomplete-exact-cover',required);
 const plan=selectShaderMaterialLease(required,eligible);
 return assemble(plan?'exact-cover-within-cap':'cap-or-cover-selection-rejected',required,plan);
}
export function planThreeShaderLease(renderer:THREE.WebGLRenderer,outgoing:readonly THREE.Object3D[],incoming:readonly THREE.Object3D[]){
 return auditThreeShaderLease(renderer,outgoing,incoming).plan;
}
