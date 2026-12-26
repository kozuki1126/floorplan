import type {FacadeAssemblyElement,FacadeAssembly} from './facadeAssembly';
import {deriveFacadeAssembly,facadeOpeningIntervalsFromPlans} from './facadeAssembly';
import {deriveFacadeDesign,facadeStoreyRoleForLevel} from './facadeDesign';
import {deriveExteriorShellOwnership} from './exteriorShellOwnership';
import {admitNormalFacadeOwnerIntent,normalFacadeOwnerSourceSnapshot,type NormalFacadeOwnerSource,type NormalFacadeOwnerIntent} from './normalFacadeOwnerIntent';

/** Pure role-mask REVIEW, not renderer admission. Does not alter/reallocate original assembly. */
export const OWNED_FACADE_INTERVAL_REVIEW='owned-facade-interval-review-v1';
type R=readonly[number,number,number,number]; // S/FL 0.1mm
type Identity={assemblyId:string;revision:string;elevationId:string;edgeId:string;levelId:string;owned:R;aperture:R};
type ReviewRow={sourceId:string;sourceRect:R;removed:R|null;residual:readonly R[];residualIds:readonly string[];unchanged:boolean};
type Blocker={id:string;kind:string;reason:string;dependentIds:readonly string[]};
const bad=(reason:string,extra?:{candidates?:readonly string[];blockers?:readonly Blocker[]})=>({ok:false as const,reason,geometryAdmission:false as const,...extra});
const exact=(x:unknown,y:unknown)=>JSON.stringify(x)===JSON.stringify(y);
const num=(x:number)=>Number.isSafeInteger(x)&&Math.abs(x)<=20000000;
const validRect=(r:R)=>Array.isArray(r)&&r.length===4&&r.every(num)&&r[1]>r[0]&&r[3]>r[2];
const tick=(x:number)=>Number.isFinite(x)&&Math.abs(x*10-Math.round(x*10))<1e-6?Math.round(x*10):null;
const area=(r:R)=>BigInt(r[1]-r[0])*BigInt(r[3]-r[2]);
const overlap=(a:R,b:R):R|null=>{const r:R=[Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.min(a[3],b[3])];return validRect(r)?r:null;};
const contains=(a:R,b:R)=>a[0]<=b[0]&&a[1]>=b[1]&&a[2]<=b[2]&&a[3]>=b[3];
const sortRects=(x:readonly R[])=>[...x].sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]||a[3]-b[3]);
function subtract(a:R,b:R):R[]{
 const x=overlap(a,b);if(!x)return [a];
 return sortRects(([ [a[0],x[0],a[2],a[3]], [x[1],a[1],a[2],a[3]], [x[0],x[1],a[2],x[2]], [x[0],x[1],x[3],a[3]] ]as R[]).filter(validRect));
}
const id=(x:unknown)=>typeof x==='string'&&!!x&&x.length<=1024;
function rect(e:FacadeAssemblyElement):R|null{
 const a=[tick(e.rect.xMm),tick(e.rect.xMm+e.rect.widthMm),tick(e.rect.yMm),tick(e.rect.yMm+e.rect.heightMm)];
 return a.every(x=>x!==null)&&validRect(a as unknown as R)?a as unknown as R:null;
}
const allowedRoles:Readonly<Record<string,readonly string[]>>={'opaque-panel':['solid-infill','left-panel','right-panel'],plinth:['authored-plinth'],spandrel:['bottom-spandrel','head-spandrel']};
function opaqueIndependent(e:FacadeAssemblyElement){
 return e.layer==='envelope-partition'&&allowedRoles[e.kind]?.includes(e.role)===true&&id(e.bayId)&&id(e.segmentId)&&e.sourceOpeningId===undefined&&e.slopePercent===undefined&&e.projectionMm===undefined&&e.thicknessMm===undefined&&tick(e.depthMm)!==null&&e.depthMm>0;
}
export const facadeOwnedAssemblySnapshot=(a:FacadeAssembly)=>JSON.stringify(a);

/** This low-level allocation result is never ordinary geometry admission.
 * Caller provenance is separately tagged by the wrapper. All baseline rows are held unchanged on failure. */
function review(input:{authority:'synthetic-opaque-fixture-only'|'current-generated-source-review-only';identity:Identity;baseline:FacadeAssembly;baselineSnapshot:string;elevationWidthTicks:number;elevationHeightTicks:number}){
 try{
  const {identity:i,baseline:b}=input,before=facadeOwnedAssemblySnapshot(b);
  if(before!==input.baselineSnapshot||b.id!==i.assemblyId||b.designRevisionKey!==i.revision||![i.assemblyId,i.revision,i.edgeId,i.elevationId,i.levelId].every(id)||!validRect(i.owned)||!validRect(i.aperture)||!contains(i.owned,i.aperture)||i.aperture[2]!==0||i.owned[2]!==0||i.aperture[0]<=i.owned[0]||i.aperture[1]>=i.owned[1]||i.aperture[3]>=i.owned[3])return bad('mask-source-identity');
  const {elevationWidthTicks:W,elevationHeightTicks:H}=input;
  if(!num(W)||!num(H)||W<=0||H<=0||i.owned[0]<=0||i.owned[1]>=W||i.owned[3]>=H)return bad('mask-domain');
  const elevation=b.elevations.filter(e=>e.elevationId===i.elevationId);
  if(elevation.length!==1||tick(elevation[0]!.widthMm)!==W||tick(elevation[0]!.heightMm)!==H||b.elements.length>8192||new Set(b.elements.map(e=>e.id)).size!==b.elements.length||b.elements.some(e=>!id(e.id)))return bad('assembly-roster');
  const original=b.elements.map(e=>({e,r:rect(e)}));
  if(original.some(x=>!x.r))return bad('assembly-rect');
  const all=original as {e:FacadeAssemblyElement;r:R}[],sameElevation=all.filter(x=>x.e.elevationId===i.elevationId);
  if(!exact(elevation[0]!.elementIds,sameElevation.map(x=>x.e.id)))return bad('elevation-roster-order');
  const positives=sameElevation.filter(x=>overlap(x.r,i.owned));
  if(!positives.length)return bad('owned-coverage-missing');
  const blockers:Blocker[]=[];
  for(const x of positives){
   const e=x.e,group=id(e.segmentId)&&id(e.bayId)?sameElevation.filter(y=>y.e.segmentId===e.segmentId&&y.e.bayId===e.bayId):[x];
   const dependent=group.filter(y=>!opaqueIndependent(y.e)||y.e.sourceOpeningId!==undefined);
   const reason=e.sourceOpeningId!==undefined?'source-opening-role':!opaqueIndependent(e)?'unsupported-dependent-role':dependent.length?'dependent-assembly-group':overlap(x.r,i.aperture)?'source-aperture-conflict':null;
   if(reason)blockers.push({id:e.id,kind:e.kind,reason,dependentIds:dependent.map(y=>y.e.id)});
  }
  if(blockers.length)return bad('unresolved-generated-assembly-roles',{candidates:positives.map(x=>x.e.id),blockers});
  // Coverage is a source contract: every source-owned opaque body cell is allocated once.
  // Aperture remains negative; an omitted source body region is not implicitly repaired.
  const intersections=positives.map(x=>overlap(x.r,i.owned)!);
  if(intersections.some((x,j)=>intersections.slice(j+1).some(y=>overlap(x,y)))||intersections.reduce((n,x)=>n+area(x),0n)!==area(i.owned)-area(i.aperture))return bad('owned-opaque-coverage');
  const rows:ReviewRow[]=[],elements:FacadeAssemblyElement[]=[],oldIds=new Set(b.elements.map(e=>e.id)),newIds=new Set<string>();
  for(const {e,r} of all){
   const removed=e.elevationId===i.elevationId?overlap(r,i.owned):null;
   if(!removed){elements.push(e);newIds.add(e.id);rows.push({sourceId:e.id,sourceRect:r,removed:null,residual:[r],residualIds:[e.id],unchanged:true});continue;}
   const residual=subtract(r,i.owned);
   if(residual.reduce((n,x)=>n+area(x),0n)+area(removed)!==area(r)||residual.some((x,j)=>overlap(x,i.owned)||residual.slice(j+1).some(y=>overlap(x,y))))return bad('residual-area');
   const residualIds=residual.map(x=>e.id+':owned-residual:'+x.join(','));
   if(residualIds.some(x=>oldIds.has(x)||newIds.has(x)||!id(x)))return bad('residual-id');
   residual.forEach((x,j)=>{
    const nid=residualIds[j]!;newIds.add(nid);
    elements.push({...e,id:nid,rect:{xMm:x[0]/10,yMm:x[2]/10,widthMm:(x[1]-x[0])/10,heightMm:(x[3]-x[2])/10}});
   });
   rows.push({sourceId:e.id,sourceRect:r,removed,residual,residualIds,unchanged:false});
  }
  if(newIds.size!==elements.length||facadeOwnedAssemblySnapshot(b)!==before)return bad('immutable-baseline');
  return {ok:true as const,geometryAdmission:false as const,manifest:{scope:OWNED_FACADE_INTERVAL_REVIEW,authority:input.authority,normalFacadeUnchanged:true,sourceOnly:true,identity:i,rows,previewElements:elements,baselineElementIds:b.elements.map(x=>x.id),baselineTargetAndAreasUnchanged:b.elevations,removedOwnedOpaqueAreaTicks2:(area(i.owned)-area(i.aperture)).toString(),originalAssemblyMetadataUnchanged:true}};
 }catch{return bad('review-source-error');}
}
/** QA-only source fixture. Never use as actual normal source admission. */
export function reviewSyntheticOpaqueOwnedFacade(input:{scope:'synthetic-opaque-fixture-only';identity:Identity;baseline:FacadeAssembly;baselineSnapshot:string;elevationWidthTicks:number;elevationHeightTicks:number}){
 if(input.scope!=='synthetic-opaque-fixture-only')return bad('synthetic-source-required');
 return review({...input,authority:'synthetic-opaque-fixture-only'});
}
/** Actual normal *source* derivation, same public pure inputs. No normal app or GLB hook.
 * Re-derive original assembly internally, no caller-edited role roster or per-cell reallocation. */
export function reviewActualOwnedFacadeAllocator(source:NormalFacadeOwnerSource,intent:NormalFacadeOwnerIntent|null,expectedBaselineSnapshot:string){
 try{
  const snapshot=normalFacadeOwnerSourceSnapshot(source),verified=admitNormalFacadeOwnerIntent(source,intent);
  if(!verified.ok||!intent)return bad('owner-intent-source');
  const i=intent.identity,level=source.levels.filter(l=>l.id===i.levelId);
  if(level.length!==1)return bad('level-source');
  const l=level[0]!,shell=deriveExteriorShellOwnership({project:source.project,levelId:l.id,zones:source.zones,walls:source.walls,openings:source.openings});
  if(shell.invalidAuthoritativeFootprint||!shell.exteriorAuthoredWallIds.has(i.wallId))return bad('ordinary-shell-source');
  const d=deriveFacadeDesign({project:source.project,level:{id:l.id,elevation:source.project.floorElevation??0,height:shell.wallHeight},walls:source.walls,openings:source.openings,storeyRole:facadeStoreyRoleForLevel(source.levels,l.id)});
  if(!d.ok)return bad('ordinary-facade-source');
  const edges=d.design.edges.filter(e=>e.footprintSetId===i.footprintSetId&&e.regionId===i.regionId&&e.ringId===i.ringId&&e.ringRole==='outer'&&exact({x:e.start.x,y:e.start.y},i.boundaryStart)&&exact({x:e.end.x,y:e.end.y},i.boundaryEnd));
  if(edges.length!==1)return bad('ordinary-edge-identity');
  const edge=edges[0]!,elevs=d.design.facadeElevations.filter(x=>x.edgeId===edge.id);
  if(elevs.length!==1)return bad('ordinary-elevation-identity');
  const elev=elevs[0]!,openings=facadeOpeningIntervalsFromPlans(d.design,shell.exteriorOpeningPlans3D);
  const actual=openings.filter(x=>x.elevationId===elev.id&&x.sourceId===i.openingId);
  const ap=verified.manifest.aperture;
  if(actual.length!==1||actual[0]!.kind!=='service'||!exact([actual[0]!.startStationMm*10,actual[0]!.endStationMm*10,actual[0]!.bottomMm*10,actual[0]!.topMm*10],ap))return bad('ordinary-aperture-source');
  const b=deriveFacadeAssembly({design:d.design,storeyRole:d.design.storeyRole,actualOpeningIntervals:openings});
  if(facadeOwnedAssemblySnapshot(b)!==expectedBaselineSnapshot||normalFacadeOwnerSourceSnapshot(source)!==snapshot)return bad('ordinary-assembly-stale');
  const W=tick(elev.widthMm),H=tick(elev.heightMm);
  if(W===null||H===null)return bad('ordinary-elevation-grid');
  const result=review({authority:'current-generated-source-review-only',identity:{assemblyId:b.id,revision:b.designRevisionKey,elevationId:elev.id,edgeId:edge.id,levelId:l.id,owned:verified.manifest.owned,aperture:ap},baseline:b,baselineSnapshot:expectedBaselineSnapshot,elevationWidthTicks:W,elevationHeightTicks:H});
  return result;
 }catch{return bad('ordinary-review-source-error');}
}
