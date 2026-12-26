import type {Fixture,FloorplanDocument,Point} from '../types';
import {findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {builtinAssetForPreset,builtinManifestForPreset} from './builtinAssets';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {NKB120_DRAWING} from './nkb120DrawingReference';
import {nkb120Nominal,fixturePlacementMode} from './fixturePlacement';
import {fixturePolygon,polygonBounds,polygonInsideProjectFootprint,pointToPolygonBoundaryDistance,orientedSegmentRect} from './geometry';
import {verticalConnectionOccupancyPolygons} from './verticalConnectionPlacement';
import {planningReferenceStatus} from './planningReservationReference';
import {NKB_WIDTH_ORIGINS,nkbWidthReservationComparison} from './nkbWidthReservationComparison';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import linked from '../../assets/samples/business-samples-linked.json?raw';
import workline from '../../assets/samples/bakery-workline-width-variants.json?raw';
import tenb from '../../assets/samples/bakery-tre-nb-width-trial.json?raw';
import equipment from '../../assets/samples/bakery-equipment-line.json?raw';
import mixer from '../../assets/samples/bakery-mixer-line.json?raw';
import stand from '../../assets/samples/bakery-mbk4-stand-trial.json?raw';
import display from '../../assets/samples/bakery-nkb120-display-trial.json?raw';

export const NKB_TRIAL_ROTATIONS=[0,90,180,270] as const;
export type NkbTrialRotation=typeof NKB_TRIAL_ROTATIONS[number];
export type NkbTrialRequest=Readonly<{activeLevelId:string;gapKey:string;rotationDeg:number;readOnly:boolean;minimumPlanSeparationMm?:number}>;
export const NKB_TRIAL_ORIGINAL_LODS=Object.freeze([
 Object.freeze({lod:'near' as const,sha256:NKB120_DRAWING.sha,bytes:63396,triangles:1132,runtime:true}),
 Object.freeze({lod:'mid' as const,sha256:'b478a697971297e93ea00298f3ba18ba08cb1a8f26bb36405c1d18361d3eca20',bytes:50460,triangles:864,runtime:false}),
 Object.freeze({lod:'far' as const,sha256:'b231a0ab9b07b414a3a443c0cf5d0ba1c91dbf8f18cc8de9cff8ee6003646895',bytes:32452,triangles:488,runtime:true}),
]);
const rawScenarios:readonly BusinessSampleManifest[]=[
 ...(JSON.parse(linked) as {scenes:BusinessSampleManifest[]}).scenes.filter(s=>s.id==='bakery'),
 ...[workline,tenb,equipment,mixer,stand,display].map(s=>JSON.parse(s) as BusinessSampleManifest),
];
const eps=1e-9; // metre floating-point precision only; no authored clearance tolerance.
const finite=(n:number)=>Number.isFinite(n);
const stable=(v:unknown):unknown=>Array.isArray(v)?v.map(stable):v!==null&&typeof v==='object'?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0).filter(([,x])=>x!==undefined).map(([k,x])=>[k,stable(x)])):v;
const exact=(v:unknown)=>JSON.stringify(stable(v),(_k,x)=>{if(typeof x==='number'&&!finite(x))throw Error('non-finite');return x;});
const unique=(a:readonly{id:string}[])=>a.every(x=>x.id.length>0)&&new Set(a.map(x=>x.id)).size===a.length;
const rect=(x:number,y:number,w:number,d:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
const validRect=(x:number,y:number,w:number,d:number)=>[x,y,w,d].every(finite)&&w>0&&d>0;
const mm=(n:number)=>n*1000;
const validConvex=(p:readonly Point[])=>{
 if(p.length<3||p.length>64||!p.every(q=>finite(q.x)&&finite(q.y)))return false;
 let sign=0;
 for(let i=0;i<p.length;i++){
  const a=p[i]!,b=p[(i+1)%p.length]!,c=p[(i+2)%p.length]!;
  if(Math.hypot(b.x-a.x,b.y-a.y)<=eps)return false;
  const z=(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x);
  if(Math.abs(z)<=eps*eps)return false;
  if(sign&&Math.sign(z)!==sign)return false;sign=Math.sign(z);
 }
 // Every other vertex must be on the interior side of every edge (also rejects star polygons).
 return p.every((a,i)=>{const b=p[(i+1)%p.length]!;return p.every(q=>sign*((b.x-a.x)*(q.y-a.y)-(b.y-a.y)*(q.x-a.x))>=-eps*eps);});
};
function boundsTouch(a:Point[],b:Point[]):boolean{
 const x=polygonBounds(a),y=polygonBounds(b);
 return x.x+x.width>=y.x-eps&&y.x+y.width>=x.x-eps&&x.y+x.depth>=y.y-eps&&y.y+y.depth>=x.y-eps;
}
export type NkbTrialGeometryRelation='separated'|'touching'|'overlapping'|'invalid';
/** Actual convex footprints. No rounded distances or 0.1mm default contact tolerance.
 * AABB only skips intersection axes; reported distance comes from exact edges. */
export function nkbTrialGeometryRelation(a:Point[],b:Point[]):{relation:NkbTrialGeometryRelation;distanceMm:number|null;broadPhase:boolean}{
 if(!validConvex(a)||!validConvex(b))return {relation:'invalid',distanceMm:null,broadPhase:false};
 const broad=boundsTouch(a,b);
 if(broad){
  const axes=[...a.map((p,i)=>[p,a[(i+1)%a.length]!] as const),...b.map((p,i)=>[p,b[(i+1)%b.length]!] as const)];
  const signed=axes.map(([p,q])=>{const dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len;
   const aa=a.map(v=>v.x*nx+v.y*ny),bb=b.map(v=>v.x*nx+v.y*ny);
   return Math.min(Math.max(...aa),Math.max(...bb))-Math.max(Math.min(...aa),Math.min(...bb));
  });
  if(signed.every(v=>v>=-eps))return {relation:signed.every(v=>v>eps)?'overlapping':'touching',distanceMm:0,broadPhase:true};
 }
 const nearest=Math.min(...a.map(p=>pointToPolygonBoundaryDistance(p,b)),...b.map(p=>pointToPolygonBoundaryDistance(p,a)));
 return finite(nearest)?{relation:nearest<=eps?'touching':'separated',distanceMm:nearest<=eps?0:mm(nearest),broadPhase:broad}:{relation:'invalid',distanceMm:null,broadPhase:broad};
}
export type NkbTrialBlocker=Readonly<{id:string;kind:'fixture'|'wall'|'obstacle'|'vertical'|'route'|'other-gap'|'ceiling-or-unresolved-height';polygon:Point[]}>;
export function inspectNkbTrialBlockers(candidate:Point[],blockers:readonly NkbTrialBlocker[],minimumPlanSeparationMm=0){
 if(!validConvex(candidate)||!finite(minimumPlanSeparationMm)||minimumPlanSeparationMm<0||!unique(blockers))return null;
 const checks=blockers.map(b=>{const rel=nkbTrialGeometryRelation(candidate,b.polygon);return {id:b.id,kind:b.kind,...rel,requiredMm:minimumPlanSeparationMm,blocked:rel.relation!=='separated'||rel.distanceMm===null||rel.distanceMm+mm(eps)<minimumPlanSeparationMm};});
 return {checks,blocked:checks.filter(c=>c.blocked),nearestDistanceMm:checks.reduce<number|null>((min,c)=>c.distanceMm===null?min:min===null?c.distanceMm:Math.min(min,c.distanceMm),null)};
}
type TrialCandidate=Readonly<{presetId:string;model:'NKB-120';nominalMm:readonly[1200,600,1500];modeledFixedMm:readonly[1200,600,1500];centerMm:readonly[number,number];unrotatedOriginMm:readonly[number,number];rotationDeg:NkbTrialRotation;projectedBoundsMm:readonly[number,number,number,number];residualMm:readonly[number,number];outline:readonly Point[];frontNormal:readonly[number,number];gapKey:string;sourceVersion:string;levelId:string;quantityPreview:1;quantityCommitted:0;manufacturerPriceYen:null;actualOperationalEnvelope:null;fulfillsDemand:false;admitsFixture:false;contributesToBudget:false;physicalCertification:false}>;
type Inspection=NonNullable<ReturnType<typeof inspectNkbTrialBlockers>>;
type TrialHold=Readonly<{state:'hold';reason:string;candidate?:TrialCandidate;inspection?:Inspection}>;
export type Nkb120PlacementTrial=TrialHold|Readonly<{state:'preview-only';candidate:TrialCandidate;inspection:Inspection;fingerprint:string;sourceRouteScope:'exact-manifest-only';actualRequiredClearanceMm:null}>;
const hold=(reason:string,candidate?:TrialCandidate,inspection?:Inspection):TrialHold=>({state:'hold',reason,...(candidate?{candidate}:{}),...(inspection?{inspection}:{})});
function mkCandidate(f:Fixture,request:NkbTrialRequest,sourceVersion:string,gap:readonly[number,number,number,number]):TrialCandidate {
 const [x,y,w,d]=gap,rotation=request.rotationDeg as NkbTrialRotation,cx=x+w/2,cy=y+d/2;
 const [pw,pd]=rotation%180===0?[1200,600]:[600,1200];
 const normal=rotation===0?[0,-1] as const:rotation===90?[1,0] as const:rotation===180?[0,1] as const:[-1,0] as const;
 return {presetId:NKB120_DRAWING.id,model:'NKB-120',nominalMm:[1200,600,1500],modeledFixedMm:[1200,600,1500],centerMm:[cx,cy],unrotatedOriginMm:[cx-600,cy-300],rotationDeg:rotation,projectedBoundsMm:[cx-pw/2,cy-pd/2,pw,pd],residualMm:[w-pw,d-pd],outline:fixturePolygon(f),frontNormal:normal,gapKey:request.gapKey,sourceVersion,levelId:request.activeLevelId,quantityPreview:1,quantityCommitted:0,manufacturerPriceYen:null,actualOperationalEnvelope:null,fulfillsDemand:false,admitsFixture:false,contributesToBudget:false,physicalCertification:false};
}
function validateRegistry(doc:FloorplanDocument,fixture:Fixture):boolean{
 const id=NKB120_DRAWING.id,p=findAssetPreset(id),profile=resolveAssetRenderProfile(id);
 if(!p||p.widthMm!==1200||p.depthMm!==600||p.heightMm!==1500||p.sourceUrl!==NKB120_DRAWING.source||p.kind!=='shelf'||profile?.placementMode!=='floor'||!nkb120Nominal(fixture))return false;
 for(const lod of NKB_TRIAL_ORIGINAL_LODS){
  const manifest=verifiedNativeManifestForPreset(id,lod.lod,NKB120_DRAWING.revision),runtime=builtinManifestForPreset(id,lod.lod,NKB120_DRAWING.revision);
  if(!manifest||manifest.sha256!==lod.sha256||manifest.byteLength!==lod.bytes||manifest.placementMode!=='floor'||exact(manifest.dimensionsMm)!==exact({width:1200,depth:600,height:1500})||(lod.runtime&&(!runtime||runtime.sha256!==lod.sha256||runtime.byteLength!==lod.bytes)))return false;
  if(lod.runtime){
   const asset=builtinAssetForPreset(id,lod.lod,NKB120_DRAWING.revision);if(!asset||asset.mimeType!=='model/gltf-binary'||asset.byteLength!==lod.bytes)return false;
   for(const a of doc.assets.filter(a=>a.id===asset.id||a.storageKey===asset.storageKey))if(a.id!==asset.id||a.storageKey!==asset.storageKey||a.mimeType!==asset.mimeType||a.byteLength!==asset.byteLength)return false;
   if(doc.assets.filter(a=>a.id===asset.id||a.storageKey===asset.storageKey).length>1)return false;
  }
 }
 const near=builtinAssetForPreset(id,'near',NKB120_DRAWING.revision);
 for(const old of doc.fixtures.filter(f=>f.assetPresetId===id)){
  const types=doc.fixtureTypes.filter(t=>t.id===old.fixtureTypeId);
  if(!nkb120Nominal(old)||!near||types.length!==1||types[0]!.assetModelId!==near.id||!doc.assets.some(a=>a.id===near.id&&a.storageKey===near.storageKey&&a.byteLength===near.byteLength&&a.mimeType===near.mimeType))return false;
 }
 return true;
}
/** Preview only, no app state or fixture UID writes. Every output is explicitly not an admission.
 * Built-in source is independently rebuilt to prevent a forged baseline key/route admission. */
export function nkb120PlacementTrial(doc:FloorplanDocument,request:NkbTrialRequest):Nkb120PlacementTrial {
 try {
  if(doc.app!=='floorplan'||doc.version!==4||request.readOnly!==false||request.activeLevelId!=='level_ground'||!NKB_TRIAL_ROTATIONS.includes(request.rotationDeg as NkbTrialRotation)||!['bread1','bread2'].includes(request.gapKey)||!finite(request.minimumPlanSeparationMm??0)||(request.minimumPlanSeparationMm??0)<0)return hold('request-invalid-or-readonly');
  if(![doc.levels,doc.fixtures,doc.fixtureTypes,doc.assets,doc.walls,doc.openings,doc.obstacles,doc.ceilings,doc.zones,doc.verticalConnections].every(r=>unique(r)))return hold('duplicate-or-missing-identity');
  const level=doc.levels.find(l=>l.id===request.activeLevelId);
  if(!level||level.locked||level.height<1.5||doc.project.tenantContext!==undefined)return hold('level-or-tenant-unverified');
  const r=doc.project.planningReference,g=r?.gaps.find(x=>x.key===request.gapKey);
  if(!r||!g||!Object.hasOwn(NKB_WIDTH_ORIGINS,r.origin.sampleId)||planningReferenceStatus(doc)!=='original-layout')return hold('source-or-layout-unverified');
  const comparison=nkbWidthReservationComparison(r,g,doc.project,'original-layout',request.activeLevelId);
  if(!comparison||comparison.state!=='source-arithmetic-only')return hold('source-or-layout-unverified');
  const source=rawScenarios.find(s=>s.id===r.origin.sampleId);
  if(!source)return hold('source-manifest-unverified');
  const expected=buildBusinessSampleDocument(source);
  if(expected.diagnostics.issues.length||!expected.document.project.planningReference||exact(expected.document.project.planningReference)!==exact(r))return hold('source-manifest-unverified');
  const expectedFixtures=expected.document.fixtures;
  if(doc.fixtures.length!==expectedFixtures.length||expectedFixtures.some(f=>{
   const old=doc.fixtures.find(v=>v.id===f.id);return !old||old.assetPresetId!==f.assetPresetId||old.kind!==f.kind||old.manufacturer!==f.manufacturer||old.model!==f.model||old.sourceUrl!==f.sourceUrl||old.shapeKey!==f.shapeKey;
  }))return hold('source-fixture-identity-changed');
  const [x,y,w,d]=comparison.originalRectMm,cx=x+w/2,cy=y+d/2,p=findAssetPreset(NKB120_DRAWING.id);
  if(!p)return hold('registered-model-unverified');
  const fixture:Fixture={id:'nkb120-preview-only-'+request.gapKey,name:p.label,kind:p.kind,levelId:request.activeLevelId,assetPresetId:p.id,manufacturer:p.manufacturer,model:p.model,sourceUrl:p.sourceUrl,shapeKey:resolveAssetRenderProfile(p.id)?.shapeKey,placementMode:'floor',x:(cx-600)/1000,y:(cy-300)/1000,width:1.2,depth:.6,height:1.5,rotation:request.rotationDeg,color:p.color,locked:false,phase:'new'};
  if(doc.fixtures.some(f=>f.id===fixture.id)||!validateRegistry(doc,fixture))return hold('registered-model-unverified');
  const c=mkCandidate(fixture,request,r.origin.sourceVersion,comparison.originalRectMm);
  if(c.residualMm.some(n=>n<=0)||!polygonInsideProjectFootprint([...c.outline],doc.project,request.activeLevelId,0))return hold('outside-or-touching-reservation',c);
  const blockers:NkbTrialBlocker[]=[];
  for(const f of doc.fixtures.filter(f=>f.levelId===request.activeLevelId&&f.phase!=='demolish')){
   if(!validRect(f.x,f.y,f.width,f.depth)||!finite(f.rotation)||!finite(f.height??NaN))return hold('fixture-geometry-unverified',c);
   blockers.push({id:'fixture:'+f.id,kind:fixturePlacementMode(f)==='floor'?'fixture':'ceiling-or-unresolved-height',polygon:fixturePolygon(f)});
  }
  for(const o of doc.obstacles.filter(o=>o.levelId===request.activeLevelId)){
   if(!validRect(o.x,o.y,o.width,o.depth))return hold('obstacle-geometry-unverified',c);
   blockers.push({id:'obstacle:'+o.id,kind:'obstacle',polygon:rect(o.x,o.y,o.width,o.depth)});
  }
  for(const wall of doc.walls.filter(w=>w.levelId===request.activeLevelId&&w.phase!=='demolish')){
   if(![wall.start.x,wall.start.y,wall.end.x,wall.end.y,wall.thickness,wall.height,wall.baseOffset].every(finite)||wall.thickness<=0||Math.hypot(wall.end.x-wall.start.x,wall.end.y-wall.start.y)<=eps)return hold('wall-geometry-unverified',c);
   blockers.push({id:'wall:'+wall.id,kind:'wall',polygon:orientedSegmentRect(wall.start,wall.end,wall.thickness)});
  }
  for(const ceiling of doc.ceilings.filter(v=>v.levelId===request.activeLevelId)){
   if(!finite(ceiling.elevation)||!finite(ceiling.thickness)||!validRect(ceiling.x,ceiling.y,ceiling.width,ceiling.depth))return hold('ceiling-height-unverified',c);
   if(ceiling.elevation-ceiling.thickness<=1.5+eps)blockers.push({id:'ceiling:'+ceiling.id,kind:'ceiling-or-unresolved-height',polygon:ceiling.polygon??rect(ceiling.x,ceiling.y,ceiling.width,ceiling.depth)});
  }
  (verticalConnectionOccupancyPolygons(doc.verticalConnections,doc.levels).get(request.activeLevelId)??[]).forEach((polygon,i)=>blockers.push({id:'vertical:'+i,kind:'vertical',polygon}));
  for(const other of r.gaps)if(other!==g&&other.rectMm){const [gx,gy,gw,gd]=other.rectMm;blockers.push({id:'gap:'+other.key,kind:'other-gap',polygon:rect(gx/1000,gy/1000,gw/1000,gd/1000)});}
  for(const route of source.routes){const [rx,ry,rw,rd]=route.rectMm;if(!validRect(rx,ry,rw,rd))return hold('source-route-unverified',c);blockers.push({id:'route:'+route.key,kind:'route',polygon:rect(rx/1000,ry/1000,rw/1000,rd/1000)});}
  const inspection=inspectNkbTrialBlockers([...c.outline],blockers,request.minimumPlanSeparationMm??0);
  if(!inspection)return hold('blocker-geometry-unverified',c);
  if(inspection.blocked.length)return hold('interference-touch-or-separation',c,inspection);
  // Full current doc is retained in an exact canonical fingerprint; no hash collisions
  // or ignoring updatedAt, prices, lock, asset identity, support or view settings.
  const fingerprint=exact({document:doc,request,source,candidate:c,registry:NKB_TRIAL_ORIGINAL_LODS});
  return {state:'preview-only',candidate:c,inspection,fingerprint,sourceRouteScope:'exact-manifest-only',actualRequiredClearanceMm:null};
 } catch {return hold('invalid-document-or-source');}
}
export function recheckNkb120PlacementTrial(doc:FloorplanDocument,request:NkbTrialRequest,previous:Nkb120PlacementTrial):Nkb120PlacementTrial{
 if(previous.state!=='preview-only')return hold('previous-preview-unavailable');
 const next=nkb120PlacementTrial(doc,request);
 return next.state==='preview-only'&&next.fingerprint===previous.fingerprint?next:hold('stale-preview-reselect');
}
