import type {Fixture,FloorplanDocument,Point} from '../types';
import {findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {builtinAssetForPreset,builtinManifestForPreset} from './builtinAssets';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {SAR350TVC_DRAWING} from './sar350tvcDrawingReference';
import {sar350tvcNominal,fixturePlacementMode} from './fixturePlacement';
import {fixturePolygon,polygonInsideProjectFootprint,orientedSegmentRect} from './geometry';
import {verticalConnectionOccupancyPolygons} from './verticalConnectionPlacement';
import {planningReferenceStatus} from './planningReservationReference';
import {bl008ChilledReservationComparison} from './bl008ChilledReservationComparison';
import {inspectNkbTrialBlockers,type NkbTrialBlocker} from './nkb120PlacementTrial';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import linked from '../../assets/samples/business-samples-linked.json?raw';
import receiving from '../../assets/samples/mini-super-mpr3-receiving-trial.json?raw';
import bagging from '../../assets/samples/mini-super-rcs612n-bagging-trial.json?raw';
import island from '../../assets/samples/mini-super-sar-es90fu-island-trial.json?raw';

export const SAR350_TRIAL_SAMPLE_IDS=['convenience','mini-super','mini-super-mpr3-receiving-trial','mini-super-rcs612n-bagging-trial','mini-super-sar-es90fu-island-trial'] as const;
export const SAR350_TRIAL_ROTATIONS=[0,90,180,270] as const;
export type Sar350TrialRotation=typeof SAR350_TRIAL_ROTATIONS[number];
export type Sar350TrialRequest=Readonly<{activeLevelId:string;gapKey:string;rotationDeg:number;readOnly:boolean;minimumPlanSeparationMm?:number}>;
export const SAR350_TRIAL_ORIGINAL_LODS=Object.freeze([
 Object.freeze({lod:'near' as const,sha256:SAR350TVC_DRAWING.sha,bytes:66852,triangles:1242,runtime:true}),
 Object.freeze({lod:'mid' as const,sha256:'24b784788470c4a5c226bcaab391d379f6b1fefc38c58efbfafb0b25b57b144b',bytes:50984,triangles:890,runtime:false}),
 Object.freeze({lod:'far' as const,sha256:'07f7ffa89cecd5cca0cac37cf83a75b8a52585b3ef79fe452722c54d5ecf3eca',bytes:31132,triangles:494,runtime:true}),
]);
const rawScenarios:readonly BusinessSampleManifest[]=[
 ...(JSON.parse(linked) as {scenes:BusinessSampleManifest[]}).scenes.filter(s=>s.id==='convenience'||s.id==='mini-super'),
 ...[receiving,bagging,island].map(s=>JSON.parse(s) as BusinessSampleManifest),
];
const eps=1e-9; // metre floating-point precision only; no authored clearance tolerance.
const finite=(n:number)=>Number.isFinite(n);
const stable=(v:unknown):unknown=>Array.isArray(v)?v.map(stable):v!==null&&typeof v==='object'?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0).filter(([,x])=>x!==undefined).map(([k,x])=>[k,stable(x)])):v;
const exact=(v:unknown)=>JSON.stringify(stable(v),(_k,x)=>{if(typeof x==='number'&&!finite(x))throw Error('non-finite');return x;});
const unique=(a:readonly{id:string}[])=>a.every(x=>x.id.length>0)&&new Set(a.map(x=>x.id)).size===a.length;
const rect=(x:number,y:number,w:number,d:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
const validRect=(x:number,y:number,w:number,d:number)=>[x,y,w,d].every(finite)&&w>0&&d>0;
type TrialCandidate=Readonly<{presetId:string;model:'SAR-350TVC';nominalMm:readonly[890,600,1500];modeledFixedMm:readonly[890,600,1500];centerMm:readonly[number,number];unrotatedOriginMm:readonly[number,number];rotationDeg:Sar350TrialRotation;projectedBoundsMm:readonly[number,number,number,number];residualMm:readonly[number,number];outline:readonly Point[];frontNormal:readonly[number,number];sourceRouteSideNormal:readonly[0,1];frontFacesSourceRoute:boolean;shelfCount:3;supportAllowed:false;coolingVerified:false;actualInstallationEnvelopeMm:null;actualTemperatureRequirementC:null;actualCapacityRequirementL:null;actualPowerRequirementW:null;gapKey:string;sourceVersion:string;levelId:string;quantityPreview:1;quantityCommitted:0;manufacturerPriceReferenceExTaxYen:1373000;manufacturerPriceObservedJst:'2026-12-26';userUnitCostYen:null;actualOperationalEnvelope:null;fulfillsDemand:false;admitsFixture:false;contributesToBudget:false;physicalCertification:false}>;
type Inspection=NonNullable<ReturnType<typeof inspectNkbTrialBlockers>>;
type TrialHold=Readonly<{state:'hold';reason:string;candidate?:TrialCandidate;inspection?:Inspection}>;
export type Sar350PlacementTrial=TrialHold|Readonly<{state:'preview-only';candidate:TrialCandidate;inspection:Inspection;fingerprint:string;sourceRouteScope:'exact-manifest-only';actualRequiredClearanceMm:null}>;
const hold=(reason:string,candidate?:TrialCandidate,inspection?:Inspection):TrialHold=>({state:'hold',reason,...(candidate?{candidate}:{}),...(inspection?{inspection}:{})});
function mkCandidate(f:Fixture,request:Sar350TrialRequest,sourceVersion:string,gap:readonly[number,number,number,number]):TrialCandidate {
 const [x,y,w,d]=gap,rotation=request.rotationDeg as Sar350TrialRotation,cx=x+w/2,cy=y+d/2;
 const [pw,pd]=rotation%180===0?[890,600]:[600,890];
 // Original product front is local -Y. Only 180° faces the original planning aisle's positive Y, not operational fit.
 const normal=rotation===0?[0,-1] as const:rotation===90?[1,0] as const:rotation===180?[0,1] as const:[-1,0] as const;
 return {presetId:SAR350TVC_DRAWING.id,model:'SAR-350TVC',nominalMm:[890,600,1500],modeledFixedMm:[890,600,1500],centerMm:[cx,cy],unrotatedOriginMm:[cx-445,cy-300],rotationDeg:rotation,projectedBoundsMm:[cx-pw/2,cy-pd/2,pw,pd],residualMm:[w-pw,d-pd],outline:fixturePolygon(f),frontNormal:normal,sourceRouteSideNormal:[0,1],frontFacesSourceRoute:rotation===180,shelfCount:3,supportAllowed:false,coolingVerified:false,actualInstallationEnvelopeMm:null,actualTemperatureRequirementC:null,actualCapacityRequirementL:null,actualPowerRequirementW:null,gapKey:request.gapKey,sourceVersion,levelId:request.activeLevelId,quantityPreview:1,quantityCommitted:0,manufacturerPriceReferenceExTaxYen:1373000,manufacturerPriceObservedJst:'2026-12-26',userUnitCostYen:null,actualOperationalEnvelope:null,fulfillsDemand:false,admitsFixture:false,contributesToBudget:false,physicalCertification:false};
}
function validateRegistry(doc:FloorplanDocument,fixture:Fixture):boolean{
 const id=SAR350TVC_DRAWING.id,p=findAssetPreset(id),profile=resolveAssetRenderProfile(id);
 if(!p||p.widthMm!==890||p.depthMm!==600||p.heightMm!==1500||p.sourceUrl!==SAR350TVC_DRAWING.manufacturerSource||p.kind!=='fridge'||profile?.placementMode!=='floor'||!sar350tvcNominal(fixture))return false;
 for(const lod of SAR350_TRIAL_ORIGINAL_LODS){
  const manifest=verifiedNativeManifestForPreset(id,lod.lod,SAR350TVC_DRAWING.revision),runtime=builtinManifestForPreset(id,lod.lod,SAR350TVC_DRAWING.revision);
  if(!manifest||manifest.sha256!==lod.sha256||manifest.byteLength!==lod.bytes||manifest.placementMode!=='floor'||exact(manifest.dimensionsMm)!==exact({width:890,depth:600,height:1500})||(lod.runtime&&(!runtime||runtime.sha256!==lod.sha256||runtime.byteLength!==lod.bytes)))return false;
  if(lod.runtime){
   const asset=builtinAssetForPreset(id,lod.lod,SAR350TVC_DRAWING.revision);if(!asset||asset.mimeType!=='model/gltf-binary'||asset.byteLength!==lod.bytes)return false;
   for(const a of doc.assets.filter(a=>a.id===asset.id||a.storageKey===asset.storageKey))if(a.id!==asset.id||a.storageKey!==asset.storageKey||a.mimeType!==asset.mimeType||a.byteLength!==asset.byteLength)return false;
   if(doc.assets.filter(a=>a.id===asset.id||a.storageKey===asset.storageKey).length>1)return false;
  }
 }
 const near=builtinAssetForPreset(id,'near',SAR350TVC_DRAWING.revision);
 for(const old of doc.fixtures.filter(f=>f.assetPresetId===id)){
  const types=doc.fixtureTypes.filter(t=>t.id===old.fixtureTypeId);
  if(!sar350tvcNominal(old)||!near||types.length!==1||types[0]!.assetModelId!==near.id||!doc.assets.some(a=>a.id===near.id&&a.storageKey===near.storageKey&&a.byteLength===near.byteLength&&a.mimeType===near.mimeType))return false;
 }
 return true;
}
/** Preview only, no app state or fixture UID writes. Every output is explicitly not an admission.
 * Built-in source is independently rebuilt to prevent a forged baseline key/route admission. */
export function sar350PlacementTrial(doc:FloorplanDocument,request:Sar350TrialRequest):Sar350PlacementTrial {
 try {
  if(doc.app!=='floorplan'||doc.version!==4||request.readOnly!==false||request.activeLevelId!=='level_ground'||!SAR350_TRIAL_ROTATIONS.includes(request.rotationDeg as Sar350TrialRotation)||request.gapKey!=='chilled'||!finite(request.minimumPlanSeparationMm??0)||(request.minimumPlanSeparationMm??0)<0)return hold('request-invalid-or-readonly');
  if(![doc.levels,doc.fixtures,doc.fixtureTypes,doc.assets,doc.walls,doc.openings,doc.obstacles,doc.ceilings,doc.zones,doc.verticalConnections].every(r=>unique(r)))return hold('duplicate-or-missing-identity');
  const level=doc.levels.find(l=>l.id===request.activeLevelId);
  if(!level||level.locked||!finite(level.height)||level.height<1.5||doc.project.tenantContext!==undefined)return hold('level-or-tenant-unverified');
  const r=doc.project.planningReference,g=r?.gaps.find(x=>x.key===request.gapKey);
  if(!r||!g||!SAR350_TRIAL_SAMPLE_IDS.some(id=>id===r.origin.sampleId)||planningReferenceStatus(doc)!=='original-layout')return hold('source-or-layout-unverified');
  const comparison=bl008ChilledReservationComparison(r,g,doc.project,'original-layout',request.activeLevelId);
  if(!comparison||comparison.state!=='source-arithmetic-only'||comparison.scope!=='open-front-multistage-reference'||comparison.stocks['350'].sourcePriceExTaxYen!==1373000||comparison.manufacturerPriceObservedOn!=='2026-12-26')return hold('source-or-layout-unverified');
  const source=rawScenarios.find(s=>s.id===r.origin.sampleId);
  if(!source)return hold('source-manifest-unverified');
  const expected=buildBusinessSampleDocument(source);
  if(expected.diagnostics.issues.length||!expected.document.project.planningReference||exact(expected.document.project.planningReference)!==exact(r))return hold('source-manifest-unverified');
  const expectedFixtures=expected.document.fixtures;
  if(doc.fixtures.length!==expectedFixtures.length||expectedFixtures.some(f=>{
   const old=doc.fixtures.find(v=>v.id===f.id);return !old||old.assetPresetId!==f.assetPresetId||old.kind!==f.kind||old.manufacturer!==f.manufacturer||old.model!==f.model||old.sourceUrl!==f.sourceUrl||old.shapeKey!==f.shapeKey;
  }))return hold('source-fixture-identity-changed');
  const [x,y,w,d]=comparison.originalRectMm,cx=x+w/2,cy=y+d/2,p=findAssetPreset(SAR350TVC_DRAWING.id);
  if(!p)return hold('registered-model-unverified');
  const fixture:Fixture={id:'sar350-preview-only-'+request.gapKey,name:p.label,kind:p.kind,levelId:request.activeLevelId,assetPresetId:p.id,manufacturer:p.manufacturer,model:p.model,sourceUrl:p.sourceUrl,shapeKey:resolveAssetRenderProfile(p.id)?.shapeKey,placementMode:'floor',x:(cx-445)/1000,y:(cy-300)/1000,width:.89,depth:.6,height:1.5,rotation:request.rotationDeg,color:p.color,locked:false,phase:'new'};
  if(doc.fixtures.some(f=>f.id===fixture.id)||!validateRegistry(doc,fixture))return hold('registered-model-unverified');
  const c=mkCandidate(fixture,request,r.origin.sourceVersion,comparison.originalRectMm);
  // This pilot is for the source wall run only, not any geometrically fitting pose.
  const route1=source.routes.filter(v=>v.key==='route1');const rr=route1[0]?.rectMm;
  if(route1.length!==1||!rr||!validRect(...rr)||!(rr[1]>y+d&&rr[0]<=cx&&rr[0]+rr[2]>=cx))return hold('source-run-route-unverified',c);
  if(c.residualMm.some(n=>n<=0)||!polygonInsideProjectFootprint([...c.outline],doc.project,request.activeLevelId,0))return hold('outside-or-touching-reservation',c);
  if(!c.frontFacesSourceRoute)return hold('source-run-front-orientation',c);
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
  const fingerprint=exact({document:doc,request,source,candidate:c,registry:SAR350_TRIAL_ORIGINAL_LODS});
  return {state:'preview-only',candidate:c,inspection,fingerprint,sourceRouteScope:'exact-manifest-only',actualRequiredClearanceMm:null};
 } catch {return hold('invalid-document-or-source');}
}
export function recheckSar350PlacementTrial(doc:FloorplanDocument,request:Sar350TrialRequest,previous:Sar350PlacementTrial):Sar350PlacementTrial{
 if(previous.state!=='preview-only')return hold('previous-preview-unavailable');
 const next=sar350PlacementTrial(doc,request);
 return next.state==='preview-only'&&next.fingerprint===previous.fingerprint?next:hold('stale-preview-reselect');
}
