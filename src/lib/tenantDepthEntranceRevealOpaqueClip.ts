import * as THREE from 'three';
import type {TenantFrontageGeometryMaster} from './tenantFrontageGeometry';
import {unprojectTenantFrontagePoint,projectTenantFrontagePoint} from './tenantFrontageFrame';
import {prepareTenantDepthEntranceRevealScene} from './tenantDepthEntranceRevealScene';
import type {TenantDepthEntranceRevealAdmission} from './tenantDepthEntranceRevealAdmission';
import type {TenantConceptSceneCandidate,TenantConceptMeshLineage} from './tenantConceptThreeScene';
type Manifest=TenantDepthEntranceRevealAdmission['manifest'];
type Q=readonly[number,number,number,number]; // station/FL 0.1mm integer
type V=readonly[number,number,number];
const metric=(v:number)=>Number.isFinite(v)&&Math.abs(v*10-Math.round(v*10))<1e-6;
const q=(v:number)=>Math.round(v*10);
const area=(r:Q)=>BigInt(r[1]-r[0])*BigInt(r[3]-r[2]);
const intersect=(a:Q,b:Q):Q|null=>{const r=[Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.min(a[3],b[3])]as const;return r[1]>r[0]&&r[3]>r[2]?r:null;};
const mm=(r:Q)=>Object.freeze(r.map(v=>v/10));
function rectangle(s0:number,s1:number,f0:number,f1:number):Q|null{return [s0,s1,f0,f1].every(metric)&&s1>s0&&f1>f0?[q(s0),q(s1),q(f0),q(f1)]:null;}
/** Integer-grid difference. Return disjoint rectangles; zero-area contacts
 * never generate or remove a plane. The narrow M11 v2 adapter admits at most
 * one residual rectangle per original opaque component. */
function subtract(a:Q,b:Q):Q[]{
 const c=intersect(a,b);if(!c)return [a];
 const parts:Q[]=[[a[0],c[0],a[2],a[3]],[c[1],a[1],a[2],a[3]],[c[0],c[1],a[2],c[2]],[c[0],c[1],c[3],a[3]]];
 return parts.filter(p=>p[1]>p[0]&&p[3]>p[2]);
}
/** Source-only precise opaque residual. M11 physical solid covers already
 * proved local station/FL cells. Only that plane area is removed from the
 * independent candidate B, not from the original master or any app source.
 * This addresses the observed center-plane/MSAA seam; no visual oracle waiver. */
export function deriveTenantRevealOpaqueClip(master:TenantFrontageGeometryMaster,m:Manifest){
 const hold=(reason:string)=>({ok:false as const,reason});
 if(master.edges.length!==1||master.edges[0]!.edgeId!==m.edgeId||master.edges[0]!.layoutId!==m.layoutId||m.solids.length!==3)return hold('reveal-clip-source-hold');
 const edge=master.edges[0]!,frame=edge.frame,cells=m.solids.map(s=>rectangle(s.stationRangeMm[0]!,s.stationRangeMm[1]!,s.flRangeMm[0]!,s.flRangeMm[1]!));
 if(cells.some(x=>!x))return hold('reveal-clip-cell-hold');const cuts=cells as Q[];
 const wallLo=m.wallStationMm[0]!,wallHi=m.wallStationMm[1]!,entryLo=m.aperture.stationStartMm,entryHi=m.aperture.stationEndMm,H=m.wallHeightMm,entryH=m.aperture.heightMm;
 const expected=[rectangle(wallLo,entryLo,0,H),rectangle(entryHi,wallHi,0,H),rectangle(entryLo,entryHi,entryH,H)];
 if(expected.some((x,i)=>!x||x.some((v,k)=>v!==cuts[i]![k])))return hold('reveal-clip-cut-source-mismatch');
 if(cuts.some((p,i)=>cuts.slice(i+1).some(q=>!!intersect(p,q))))return hold('reveal-clip-cell-overlap-hold');
 const source=edge.components.filter(c=>c.role==='panel-opaque'),sourcePositions:number[]=[],sourceIndices:number[]=[],residualPositions:number[]=[],residualIndices:number[]=[],retained:TenantConceptMeshLineage[]=[];
 if(!source.length||source.some(c=>c.evidenceState!=='reference'||!c.mesh||c.thicknessMm!==0))return hold('reveal-clip-opaque-source-hold');
 let originalArea=0n,removedArea=0n,residualArea=0n,maxErrorMm=0;
 const rows=[];
 for(const c of source){
  const r=rectangle(c.rect.startStationMm,c.rect.endStationMm,c.rect.bottomFlMm,c.rect.topFlMm);if(!r||!c.mesh)return hold('reveal-clip-opaque-rect-hold');
  const baseStart=sourcePositions.length/3;sourcePositions.push(...c.float32CornersM.flat());sourceIndices.push(...c.mesh.indices.map(i=>i+baseStart));
  originalArea+=area(r);
  const hit=cuts.flatMap(cut=>{const x=intersect(r,cut);return x?[x]:[];});
  const removed=hit.reduce((n,x)=>n+area(x),0n);
  let rest=[r];for(const cut of cuts)rest=rest.flatMap(x=>subtract(x,cut));
  if(rest.length>1||rest.some(x=>cuts.some(cut=>!!intersect(x,cut)))||rest.reduce((n,x)=>n+area(x),0n)+removed!==area(r))return hold('reveal-clip-bounded-residual-hold');
  removedArea+=removed;residualArea+=rest.reduce((n,x)=>n+area(x),0n);
  rows.push(Object.freeze({elementId:c.id,sourceRectMm:mm(r),removedRectMm:Object.freeze(hit.map(mm)),remainingRectMm:Object.freeze(rest.map(mm))}));
  for(const x of rest){
   const authored=[[x[0],x[2]],[x[1],x[2]],[x[1],x[3]],[x[0],x[3]]]as const,world:V[]=[];
   for(const [s,f]of authored){const w=unprojectTenantFrontagePoint(frame,{stationMm:s/10,normalMm:0,flMm:f/10});if(!w)return hold('reveal-clip-world-hold');world.push([w.x,w.elevationM,w.y]);}
   const fp=world.map(v=>v.map(Math.fround)as unknown as V),outward=new THREE.Vector3(...c.outwardNormal);
   for(let i=0;i<4;i++){const v=fp[i]!,g=projectTenantFrontagePoint(frame,{x:v[0],elevationM:v[1],y:v[2]});if(!g)return hold('reveal-clip-roundtrip-hold');maxErrorMm=Math.max(maxErrorMm,Math.abs(g.stationMm-authored[i]![0]/10),Math.abs(g.flMm-authored[i]![1]/10),Math.abs(g.normalMm));}
   for(let i=0;i<6;i+=3){const a=new THREE.Vector3(...fp[c.mesh.indices[i]!]!),b=new THREE.Vector3(...fp[c.mesh.indices[i+1]!]!),d=new THREE.Vector3(...fp[c.mesh.indices[i+2]!]!);if(b.sub(a).cross(d.sub(a)).dot(outward)<=0)return hold('reveal-clip-winding-hold');}
   const vertexStart=residualPositions.length/3,indexStart=residualIndices.length;residualPositions.push(...fp.flat());residualIndices.push(...c.mesh.indices.map(i=>vertexStart+i));retained.push({edgeId:c.edgeId,layoutId:c.layoutId,elementId:c.id,role:'panel-opaque',vertexStart,vertexCount:4,indexStart,indexCount:6});
  }
 }
 const removedExpected=cuts.reduce((n,r)=>n+area(r),0n);
 if(removedArea!==removedExpected||originalArea!==removedArea+residualArea||removedArea<=0n||residualArea<=0n||retained.length===0||maxErrorMm>.1||sourceIndices.length<=residualIndices.length)return hold('reveal-clip-area-or-batch-hold');
 const oldTriangles=sourceIndices.length/3,newTriangles=residualIndices.length/3;
 return {ok:true as const,manifest:Object.freeze({scope:'M11-B-only-covered-opaque-plane-subtraction' as const,role:'panel-opaque',edgeId:edge.edgeId,layoutId:edge.layoutId,originalAreaMm2:Number(originalArea)/100,removedAreaMm2:Number(removedArea)/100,residualAreaMm2:Number(residualArea)/100,rows:Object.freeze(rows),oldTriangles,newTriangles,removedTriangles:oldTriangles-newTriangles,maxErrorMm,
  originalPositions:Object.freeze(sourcePositions),originalIndices:Object.freeze(sourceIndices),residualPositions:Object.freeze(residualPositions),residualIndices:Object.freeze(residualIndices),retainedLineage:Object.freeze(retained)})};
}
type Clip=Extract<ReturnType<typeof deriveTenantRevealOpaqueClip>,{ok:true}>['manifest'];
type Inputs=Parameters<typeof prepareTenantDepthEntranceRevealScene>[0];
type Prepared={candidate:TenantConceptSceneCandidate;reveal:Manifest;expectedRoles:readonly string[];opaqueClip:Clip};
type Owned={scope:'owned-authored-reveal-with-covered-plane-subtracted-not-rendered';take:()=>Prepared|null;dispose:()=>void};
type Result={ok:false;reason:string}|{ok:true;owned:Owned};
const exact=(a:ArrayLike<number>,b:readonly number[])=>a.length===b.length&&Array.from(a).every((v,i)=>v===b[i]);
/** V2 wrapper, M11 v1 untouched. The V1 CPU candidate is entirely owned here;
 * replace only one verified opaque mesh geometry before any GL allocation.
 * Dispose old CPU geometry once; inherited candidate.dispose owns replacement.
 * No polygon offset, culling, color, camera, world translation or gate change. */
export async function prepareTenantDepthEntranceRevealSceneV2(input:Inputs,current:()=>boolean,signal:AbortSignal):Promise<Result>{
 let snapshot:string;let ready:Prepared|null=null,candidate:TenantConceptSceneCandidate|undefined,transferred=false;
 const dispose=()=>{if(transferred)return;ready=null;candidate?.dispose();candidate=undefined;signal.removeEventListener('abort',dispose);};
 const hold=(reason:string):Result=>{dispose();return{ok:false,reason};};
 try{snapshot=JSON.stringify(input);}catch{return hold('reveal-clip-snapshot-hold');}
 const valid=()=>{try{return !signal.aborted&&current()&&snapshot===JSON.stringify(input);}catch{return false;}};
 if(!valid())return hold('reveal-clip-stale-hold');
 signal.addEventListener('abort',dispose,{once:true});
 try{
  const r=await prepareTenantDepthEntranceRevealScene(input,valid,signal);
  if(!r.ok)return hold(r.reason);
  if(!valid()){r.owned.dispose();return hold('reveal-clip-stale-v1-hold');}
  const t=r.owned.take();if(!t){r.owned.dispose();return hold('reveal-clip-take-hold');}candidate=t.candidate;
  const computed=deriveTenantRevealOpaqueClip(input.master,t.reveal);if(!computed.ok)return hold(computed.reason);
  const clip=computed.manifest,c=candidate,matches=c.root.children.filter(o=>o.userData.role==='panel-opaque');
  const mesh=matches[0];
  if(matches.length!==1||!(mesh instanceof THREE.Mesh)||!(mesh.material instanceof THREE.MeshBasicMaterial)||!mesh.geometry.index||mesh.material.color.getHexString()!=='596879'||mesh.material.side!==THREE.FrontSide||mesh.material.transparent||!mesh.material.depthWrite||!mesh.material.depthTest||!exact(mesh.geometry.getAttribute('position').array,clip.originalPositions)||!exact(mesh.geometry.index.array,clip.originalIndices))return hold('reveal-clip-old-batch-evidence-hold');
  const oldLineage=c.lineage.filter(x=>x.role==='panel-opaque');if(oldLineage.length!==clip.rows.length||oldLineage.some((l,i)=>l.elementId!==clip.rows[i]!.elementId||l.vertexStart!==i*4||l.indexStart!==i*6))return hold('reveal-clip-old-lineage-hold');
  const g=new THREE.BufferGeometry();g.name=mesh.geometry.name;g.setAttribute('position',new THREE.Float32BufferAttribute([...clip.residualPositions],3));g.setIndex([...clip.residualIndices]);g.computeBoundingBox();g.computeBoundingSphere();
  // Replace only the CPU geometry, then let original owned scene disposal
  // release the new geometry; no duplicate shared material allocation.
  const old=mesh.geometry;mesh.geometry=g;old.dispose();mesh.updateMatrixWorld(true);
  const matrix=new THREE.Matrix4().multiplyMatrices(c.camera.projectionMatrix,c.camera.matrixWorldInverse),frustum=new THREE.Frustum().setFromProjectionMatrix(matrix,THREE.WebGLCoordinateSystem);
  const vs=clip.residualPositions,cent=[0,1,2].map(k=>(Math.min(...vs.filter((_,i)=>i%3===k))+Math.max(...vs.filter((_,i)=>i%3===k)))/2),vertices=Array.from({length:vs.length/3},(_,i)=>vs.slice(i*3,i*3+3)),radius=Math.max(...vertices.map(v=>Math.hypot(...v.map((x,k)=>x-cent[k]!))));
  const e=matrix.elements,r0=[e[0]!,e[4]!,e[8]!,e[12]!],r1=[e[1]!,e[5]!,e[9]!,e[13]!],r2=[e[2]!,e[6]!,e[10]!,e[14]!],r3=[e[3]!,e[7]!,e[11]!,e[15]!],planes=[r0,r1,r2].flatMap(r=>[-1,1].map(sign=>{const p=r3.map((v,i)=>v+sign*r[i]!);const norm=Math.hypot(p[0]!,p[1]!,p[2]!);return p.map(v=>v/norm);}));
  if(!mesh.frustumCulled||!g.boundingSphere||!Number.isFinite(radius)||Math.abs(g.boundingSphere.radius-radius)>1e-9||g.boundingSphere.center.toArray().some((v,k)=>Math.abs(v-cent[k]!)>1e-9)||!planes.every(p=>p.every(Number.isFinite)&&p[0]!*cent[0]!+p[1]!*cent[1]!+p[2]!*cent[2]!+p[3]!+radius>1e-6)||!frustum.intersectsObject(mesh)||!g.index||!exact(g.getAttribute('position').array,clip.residualPositions)||!exact(g.index.array,clip.residualIndices))return hold('reveal-clip-residual-frustum-shape-hold');
  // Preserve order for other role lineages; original master remains untouched.
  c.lineage=Object.freeze([...clip.retainedLineage,...c.lineage.filter(x=>x.role!=='panel-opaque')]);c.expectedTriangles-=clip.removedTriangles;c.maxVertexErrorMm=Math.max(c.maxVertexErrorMm,clip.maxErrorMm);
  if(!valid()||c.expectedTriangles<=0||c.root.children.length!==t.expectedRoles.length)return hold('reveal-clip-final-hold');
  ready={candidate:c,reveal:t.reveal,expectedRoles:t.expectedRoles,opaqueClip:clip};
  const owned:Owned=Object.freeze({scope:'owned-authored-reveal-with-covered-plane-subtracted-not-rendered',take:()=>{if(!ready||!valid()){dispose();return null;}const result=ready;ready=null;transferred=true;candidate=undefined;signal.removeEventListener('abort',dispose);return result;},dispose});
  return {ok:true,owned};
 }catch{return hold('reveal-clip-unexpected-hold');}
}
