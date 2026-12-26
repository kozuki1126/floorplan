import * as THREE from 'three';
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js';
import {planRegisteredWallDesignReference,registeredWallDesignSnapshot,REGISTERED_WALL_DESIGN_REFERENCE,type RegisteredWallDesignSource,type RegisteredWallDesignChoice} from './registeredWallDesignReference';

export type RegisteredWallReferenceGlbInput={source:RegisteredWallDesignSource;choice:RegisteredWallDesignChoice;isCurrent:()=>boolean;signal?:AbortSignal};
type Exporter=Pick<GLTFExporter,'parseAsync'>;
type Factory=()=>Exporter;
type Manifest=Extract<ReturnType<typeof planRegisteredWallDesignReference>,{ok:true}>['manifest'];
type Result={ok:true;blob:Blob;sourceSnapshotSha:string;manifest:Manifest}|{ok:false;reason:string};
const hold=(reason:string):Result=>({ok:false,reason});
const digest=async(text:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),v=>v.toString(16).padStart(2,'0')).join('');
type Extras=Record<string,unknown>;
type Node={name?:string;extras?:Extras;children?:number[];mesh?:number;matrix?:number[];translation?:number[];rotation?:number[];scale?:number[]};
type GlbJson={asset?:{version?:string};scene?:number;scenes?:{nodes?:number[]}[];nodes?:Node[];meshes?:{primitives?:{mode?:number;attributes?:Record<string,number>;indices?:number;material?:number}[]}[];accessors?:{count?:number;type?:string;componentType?:number}[];materials?:{name?:string}[];images?:unknown[];textures?:unknown[]};
function verifyRawHeaderAndScope(raw:ArrayBuffer,metadata:Extras,meshMetadata:Extras,faceCount:number):boolean{
 try{
  if(raw.byteLength<32)return false;
  const v=new DataView(raw);
  if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==raw.byteLength)return false;
  const n=v.getUint32(12,true);if(n===0||n%4!==0||20+n+8>raw.byteLength||v.getUint32(16,true)!==0x4e4f534a)return false;
  const binLen=v.getUint32(20+n,true);if(binLen===0||binLen%4!==0||v.getUint32(24+n,true)!==0x004e4942||28+n+binLen!==raw.byteLength)return false;
  const j=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,20,n))) as GlbJson;
  if(j.asset?.version!=='2.0'||j.nodes?.length!==2||j.meshes?.length!==1||j.materials?.length!==1||j.images?.length||j.textures?.length)return false;
  const roots=j.scenes?.[j.scene??0]?.nodes;if(roots?.length!==1)return false;
  const root=j.nodes[roots[0]!];if(!root||root.name!=='Registered_Wall_Design_Dimension_Reference'||root.children?.length!==1||root.mesh!==undefined)return false;
  const mesh=j.nodes[root.children[0]!];if(!mesh||mesh===root||mesh.name!=='registered-wall-design-reference'||mesh.mesh===undefined||mesh.children?.length)return false;
  if(j.nodes.some(n=>n.matrix!==undefined||n.translation!==undefined||n.rotation!==undefined||n.scale!==undefined))return false;
  const exact=(got:Extras|undefined,expected:Extras)=>got!==undefined&&Object.keys(got).length===Object.keys(expected).length&&Object.keys(expected).every(k=>JSON.stringify(got[k])===JSON.stringify(expected[k]));
  if(!exact(root.extras,metadata)||!exact(mesh.extras,meshMetadata))return false;
  const primitives=j.meshes[mesh.mesh]?.primitives;if(primitives?.length!==1)return false;
  const p=primitives[0]!,a=j.accessors,position=a?.[p.attributes?.POSITION??-1],normal=a?.[p.attributes?.NORMAL??-1],indices=a?.[p.indices??-1];
  return (p.mode??4)===4&&position?.type==='VEC3'&&position.componentType===5126&&position.count===faceCount*4&&normal?.type==='VEC3'&&normal.componentType===5126&&normal.count===faceCount*4&&indices?.type==='SCALAR'&&[5121,5123,5125].includes(indices.componentType??0)&&indices.count===faceCount*6&&j.materials[p.material??-1]?.name==='registered-wall-design-reference';
 }catch{return false;}
}
/** Independent selected source wall GLB only (no ordinary renderer/root/staging, no download here).
 * The owner supplies live current-source callback; abort/stale is checked before allocation,
 * after the real exporter settles, and immediately before return. Never disposing underneath
 * in-flight exporter or returning stale bytes; caller must additionally recheck before save. */
export async function buildRegisteredWallDesignReferenceGlb(input:RegisteredWallReferenceGlbInput,createExporter:Factory=()=>new GLTFExporter()):Promise<Result>{
 let choicePin:string;try{choicePin=JSON.stringify(input.choice);}catch{return hold('source-snapshot');}
 const current=()=>{try{return !input.signal?.aborted&&input.isCurrent()&&JSON.stringify(input.choice)===choicePin&&registeredWallDesignSnapshot(input.source)===input.choice.sourceSnapshot;}catch{return false;}};
 if(!current())return hold('source-stale-or-aborted');
 let root:THREE.Group|undefined,geometry:THREE.BufferGeometry|undefined,material:THREE.MeshStandardMaterial|undefined;
 try{
  const first=planRegisteredWallDesignReference(input.source,input.choice);if(!first.ok)return hold(first.reason);
  if(first.manifest.scope!==REGISTERED_WALL_DESIGN_REFERENCE||!current())return hold('source-stale-or-aborted');
  if(typeof crypto==='undefined'||!crypto.subtle)return hold('source-hash-unavailable');
  const sourceSnapshotSha=await digest(input.choice.sourceSnapshot);if(!current())return hold('source-stale-or-aborted');
  const fresh=planRegisteredWallDesignReference(input.source,input.choice);
  if(!fresh.ok||JSON.stringify(fresh.manifest)!==JSON.stringify(first.manifest))return hold('source-recheck');
  const m=fresh.manifest;
  if(m.faces.length===0||m.expectedTriangles!==m.faces.length*2||m.expectedRoleDraws!==1||m.upperShell!=='not-in-reference-scope')return hold('manifest-boundary');
  const positions:number[]=[],indices:number[]=[];
  // No new geometry/math: the pure source manifest owns every world vertex.
  for(const f of m.faces){
   if(f.worldVerticesM.length!==4||f.worldVerticesM.some(v=>v.length!==3||v.some(n=>!Number.isFinite(n)||Math.round(Math.fround(n)*10000)!==Math.round(n*10000))))return hold('manifest-vertex');
   const offset=positions.length/3;positions.push(...f.worldVerticesM.flat());indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3);
  }
  if(!current())return hold('source-stale-or-aborted');
  geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingBox();
  const normals=geometry.getAttribute('normal');
  if(geometry.getAttribute('position').count!==positions.length/3||geometry.index?.count!==indices.length||!normals||normals.count!==positions.length/3||Array.from(normals.array).some(n=>!Number.isFinite(n))||!geometry.boundingBox||geometry.boundingBox.isEmpty())return hold('allocated-geometry');
  material=new THREE.MeshStandardMaterial({color:m.sourceMaterial.baseColor,roughness:.85,metalness:0,side:THREE.FrontSide});material.name='registered-wall-design-reference';
  root=new THREE.Group();root.name='Registered_Wall_Design_Dimension_Reference';
  const metadata:Extras={scope:m.scope,sourceSnapshotSha,referenceOnly:true,normalFacadeUnchanged:true,upperShell:m.upperShell,coordinateUnit:'m',coordinateFrame:'document-world',wallId:m.sourceIdentity.wallId,levelId:m.sourceIdentity.levelId,edgeId:m.sourceIdentity.edgeId,tenantId:m.sourceIdentity.tenantId,commonAreaId:m.sourceIdentity.commonAreaId,ownerScope:m.sourceIdentity.ownerScope,openingIds:m.apertures.map(o=>o.id),negativeApertures:m.apertures.map(o=>({id:o.id,kind:o.kind,rectTicks:o.rect})),datumTicks:m.datumTicks,lengthTicks:m.lengthTicks,thicknessTicks:m.thicknessTicks,heightTicks:m.heightTicks,sourceFrame:m.sourceFrame,areaTicks2:m.areaTicks2,volumeTicks3:m.volumeTicks3,expectedTriangles:m.expectedTriangles,omittedRoles:m.omitted,unverified:m.unverified};
  const meshMetadata:Extras={role:'registered-wall-design-reference',sourceSnapshotSha,wallId:m.sourceIdentity.wallId,openingIds:m.apertures.map(o=>o.id),materialId:m.sourceIdentity.materialId,referenceOnly:true,normalFacadeUnchanged:true};
  root.userData=metadata;
  const mesh=new THREE.Mesh(geometry,material);mesh.name='registered-wall-design-reference';mesh.userData=meshMetadata;root.add(mesh);
  if(!current())return hold('source-stale-or-aborted');
  const raw=await createExporter().parseAsync(root,{binary:true,onlyVisible:true});
  if(!current())return hold('source-stale-or-aborted');
  if(!(raw instanceof ArrayBuffer)||!verifyRawHeaderAndScope(raw,metadata,meshMetadata,m.faces.length))return hold('reference-glb-invalid');
  if(!current())return hold('source-stale-or-aborted');
  return {ok:true,blob:new Blob([raw],{type:'model/gltf-binary'}),sourceSnapshotSha,manifest:m};
 }catch{return hold(current()?'reference-export-error':'source-stale-or-aborted');}
 finally{root?.clear();geometry?.dispose();material?.dispose();}
}
