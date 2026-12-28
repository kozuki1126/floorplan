import type {Fixture,FloorplanDocument,Point} from '../types';
import {findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {builtinAssetForPreset,builtinManifestForPreset} from './builtinAssets';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {CHECKOUT_SMALLTOP_DRAWING} from './checkoutSmalltopDrawingReference';
import {checkoutSmalltopNominal,fixturePlacementMode} from './fixturePlacement';
import {fixturePolygon,polygonInsideProjectFootprint,orientedSegmentRect} from './geometry';
import {verticalConnectionOccupancyPolygons} from './verticalConnectionPlacement';
import {planningReferenceStatus} from './planningReservationReference';
import {checkoutReservationComparison} from './checkoutReservationComparison';
import {inspectNkbTrialBlockers,type NkbTrialBlocker} from './nkb120PlacementTrial';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import linked from '../../assets/samples/business-samples-linked.json?raw';
import chilled from '../../assets/samples/convenience-open-chilled-trial.json?raw';
import board from '../../assets/samples/convenience-board-gondola-trial.json?raw';
import freezer from '../../assets/samples/convenience-mrs060-closed-freezer-trial.json?raw';

export const CHECKOUT_TRIAL_SAMPLE_IDS=['convenience','convenience-open-chilled-trial','convenience-board-gondola-trial','convenience-mrs060-closed-freezer-trial'] as const;
export const CHECKOUT_TRIAL_ROTATIONS=[0,90,180,270] as const;
export type CheckoutTrialRotation=typeof CHECKOUT_TRIAL_ROTATIONS[number];
export type CheckoutTrialRequest=Readonly<{activeLevelId:string;gapKey:string;rotationDeg:number;readOnly:boolean;minimumPlanSeparationMm?:number}>;
export const CHECKOUT_TRIAL_ORIGINAL_LODS=Object.freeze([
 Object.freeze({lod:'near' as const,sha256:CHECKOUT_SMALLTOP_DRAWING.sha,bytes:85952,triangles:1832,runtime:true}),
 Object.freeze({lod:'mid' as const,sha256:'2020f9ccf944ff28d2f92765d637d41b725e2c37b6639ac918c1c99194ade122',bytes:55372,triangles:1104,runtime:false}),
 Object.freeze({lod:'far' as const,sha256:'0d85e0dea86b59bfcfd596928b7331b99d6ac20b9f6b44c5d2177d99f1f83b7a',bytes:24744,triangles:416,runtime:true}),
]);
const rawScenarios:readonly BusinessSampleManifest[]=[
 ...(JSON.parse(linked) as {scenes:BusinessSampleManifest[]}).scenes.filter(s=>s.id==='convenience'),
 ...[chilled,board,freezer].map(s=>JSON.parse(s) as BusinessSampleManifest),
];
const eps=1e-9; // metre floating-point precision only; no authored clearance tolerance.
const finite=(n:number)=>Number.isFinite(n);
const stable=(v:unknown):unknown=>Array.isArray(v)?v.map(stable):v!==null&&typeof v==='object'?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0).filter(([,x])=>x!==undefined).map(([k,x])=>[k,stable(x)])):v;
const exact=(v:unknown)=>JSON.stringify(stable(v),(_k,x)=>{if(typeof x==='number'&&!finite(x))throw Error('non-finite');return x;});
const unique=(a:readonly{id:string}[])=>a.every(x=>x.id.length>0)&&new Set(a.map(x=>x.id)).size===a.length;
const rect=(x:number,y:number,w:number,d:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
const validRect=(x:number,y:number,w:number,d:number)=>[x,y,w,d].every(finite)&&w>0&&d>0;
type TrialCandidate=Readonly<{presetId:string;model:'61-830-18-1';nominalMm:readonly[1200,600,1100];modeledFixedMm:readonly[1200,600,1100];centerMm:readonly[number,number];unrotatedOriginMm:readonly[number,number];rotationDeg:CheckoutTrialRotation;projectedBoundsMm:readonly[number,number,number,number];residualMm:readonly[number,number];outline:readonly Point[];staffSideNormal:readonly[number,number];customerSideNormal:readonly[number,number];staffTopMm:900;customerTopMm:1100;supportAllowed:false;gapKey:string;sourceVersion:string;levelId:string;quantityPreview:1;quantityCommitted:0;manufacturerPriceReferenceExTaxYen:93000;manufacturerPriceObservedJst:'2026-12-25';userUnitCostYen:null;actualOperationalEnvelope:null;fulfillsDemand:false;admitsFixture:false;contributesToBudget:false;physicalCertification:false}>;
type Inspection=NonNullable<ReturnType<typeof inspectNkbTrialBlockers>>;
type TrialHold=Readonly<{state:'hold';reason:string;candidate?:TrialCandidate;inspection?:Inspection}>;
export type CheckoutPlacementTrial=TrialHold|Readonly<{state:'preview-only';candidate:TrialCandidate;inspection:Inspection;fingerprint:string;sourceRouteScope:'exact-manifest-only';actualRequiredClearanceMm:null}>;
const hold=(reason:string,candidate?:TrialCandidate,inspection?:Inspection):TrialHold=>({state:'hold',reason,...(candidate?{candidate}:{}),...(inspection?{inspection}:{})});
function mkCandidate(f:Fixture,request:CheckoutTrialRequest,sourceVersion:string,gap:readonly[number,number,number,number]):TrialCandidate {
 const [x,y,w,d]=gap,rotation=request.rotationDeg as CheckoutTrialRotation,cx=x+w/2,cy=y+d/2;
 const [pw,pd]=rotation%180===0?[1200,600]:[600,1200];
 // Source staff side is -Y, customer +Y. Cardinal plan rotation only; actual view orientation remains a later UI gate.
 const normal=rotation===0?[0,-1] as const:rotation===90?[1,0] as const:rotation===180?[0,1] as const:[-1,0] as const;
 const customer=rotation===0?[0,1] as const:rotation===90?[-1,0] as const:rotation===180?[0,-1] as const:[1,0] as const;
 return {presetId:CHECKOUT_SMALLTOP_DRAWING.id,model:'61-830-18-1',nominalMm:[1200,600,1100],modeledFixedMm:[1200,600,1100],centerMm:[cx,cy],unrotatedOriginMm:[cx-600,cy-300],rotationDeg:rotation,projectedBoundsMm:[cx-pw/2,cy-pd/2,pw,pd],residualMm:[w-pw,d-pd],outline:fixturePolygon(f),staffSideNormal:normal,customerSideNormal:customer,staffTopMm:900,customerTopMm:1100,supportAllowed:false,gapKey:request.gapKey,sourceVersion,levelId:request.activeLevelId,quantityPreview:1,quantityCommitted:0,manufacturerPriceReferenceExTaxYen:93000,manufacturerPriceObservedJst:'2026-12-25',userUnitCostYen:null,actualOperationalEnvelope:null,fulfillsDemand:false,admitsFixture:false,contributesToBudget:false,physicalCertification:false};
}
function validateRegistry(doc:FloorplanDocument,fixture:Fixture):boolean{
 const id=CHECKOUT_SMALLTOP_DRAWING.id,p=findAssetPreset(id),profile=resolveAssetRenderProfile(id);
 if(!p||p.widthMm!==1200||p.depthMm!==600||p.heightMm!==1100||p.sourceUrl!==CHECKOUT_SMALLTOP_DRAWING.source||p.kind!=='counter'||profile?.placementMode!=='floor'||!checkoutSmalltopNominal(fixture))return false;
 for(const lod of CHECKOUT_TRIAL_ORIGINAL_LODS){
  const manifest=verifiedNativeManifestForPreset(id,lod.lod,CHECKOUT_SMALLTOP_DRAWING.revision),runtime=builtinManifestForPreset(id,lod.lod,CHECKOUT_SMALLTOP_DRAWING.revision);
  if(!manifest||manifest.sha256!==lod.sha256||manifest.byteLength!==lod.bytes||manifest.placementMode!=='floor'||exact(manifest.dimensionsMm)!==exact({width:1200,depth:600,height:1100})||(lod.runtime&&(!runtime||runtime.sha256!==lod.sha256||runtime.byteLength!==lod.bytes)))return false;
  if(lod.runtime){
   const asset=builtinAssetForPreset(id,lod.lod,CHECKOUT_SMALLTOP_DRAWING.revision);if(!asset||asset.mimeType!=='model/gltf-binary'||asset.byteLength!==lod.bytes)return false;
   for(const a of doc.assets.filter(a=>a.id===asset.id||a.storageKey===asset.storageKey))if(a.id!==asset.id||a.storageKey!==asset.storageKey||a.mimeType!==asset.mimeType||a.byteLength!==asset.byteLength)return false;
   if(doc.assets.filter(a=>a.id===asset.id||a.storageKey===asset.storageKey).length>1)return false;
  }
 }
 const near=builtinAssetForPreset(id,'near',CHECKOUT_SMALLTOP_DRAWING.revision);
 for(const old of doc.fixtures.filter(f=>f.assetPresetId===id)){
  const types=doc.fixtureTypes.filter(t=>t.id===old.fixtureTypeId);
  if(!checkoutSmalltopNominal(old)||!near||types.length!==1||types[0]!.assetModelId!==near.id||!doc.assets.some(a=>a.id===near.id&&a.storageKey===near.storageKey&&a.byteLength===near.byteLength&&a.mimeType===near.mimeType))return false;
 }
 return true;
}
/** Preview only, no app state or fixture UID writes. Every output is explicitly not an admission.
 * Built-in source is independently rebuilt to prevent a forged baseline key/route admission. */
export function checkoutPlacementTrial(doc:FloorplanDocument,request:CheckoutTrialRequest):CheckoutPlacementTrial {
 try {
  if(doc.app!=='floorplan'||doc.version!==4||request.readOnly!==false||request.activeLevelId!=='level_ground'||!CHECKOUT_TRIAL_ROTATIONS.includes(request.rotationDeg as CheckoutTrialRotation)||request.gapKey!=='cash'||!finite(request.minimumPlanSeparationMm??0)||(request.minimumPlanSeparationMm??0)<0)return hold('request-invalid-or-readonly');
  if(![doc.levels,doc.fixtures,doc.fixtureTypes,doc.assets,doc.walls,doc.openings,doc.obstacles,doc.ceilings,doc.zones,doc.verticalConnections].every(r=>unique(r)))return hold('duplicate-or-missing-identity');
  const level=doc.levels.find(l=>l.id===request.activeLevelId);
  if(!level||level.locked||!finite(level.height)||level.height<1.1||doc.project.tenantContext!==undefined)return hold('level-or-tenant-unverified');
  const r=doc.project.planningReference,g=r?.gaps.find(x=>x.key===request.gapKey);
  if(!r||!g||!CHECKOUT_TRIAL_SAMPLE_IDS.some(id=>id===r.origin.sampleId)||planningReferenceStatus(doc)!=='original-layout')return hold('source-or-layout-unverified');
  const comparison=checkoutReservationComparison(r,g,doc.project,'original-layout',request.activeLevelId);
  if(!comparison||comparison.state!=='source-arithmetic-only'||comparison.scope!=='cvs'||comparison.oneSmalltopPriceExTaxYen!==93000)return hold('source-or-layout-unverified');
  const source=rawScenarios.find(s=>s.id===r.origin.sampleId);
  if(!source)return hold('source-manifest-unverified');
  const expected=buildBusinessSampleDocument(source);
  if(expected.diagnostics.issues.length||!expected.document.project.planningReference||exact(expected.document.project.planningReference)!==exact(r))return hold('source-manifest-unverified');
  const expectedFixtures=expected.document.fixtures;
  if(doc.fixtures.length!==expectedFixtures.length||expectedFixtures.some(f=>{
   const old=doc.fixtures.find(v=>v.id===f.id);return !old||old.assetPresetId!==f.assetPresetId||old.kind!==f.kind||old.manufacturer!==f.manufacturer||old.model!==f.model||old.sourceUrl!==f.sourceUrl||old.shapeKey!==f.shapeKey;
  }))return hold('source-fixture-identity-changed');
  const [x,y,w,d]=comparison.reservationMm,cx=x+w/2,cy=y+d/2,p=findAssetPreset(CHECKOUT_SMALLTOP_DRAWING.id);
  if(!p)return hold('registered-model-unverified');
  const fixture:Fixture={id:'checkout-smalltop-preview-only-'+request.gapKey,name:p.label,kind:p.kind,levelId:request.activeLevelId,assetPresetId:p.id,manufacturer:p.manufacturer,model:p.model,sourceUrl:p.sourceUrl,shapeKey:resolveAssetRenderProfile(p.id)?.shapeKey,placementMode:'floor',x:(cx-600)/1000,y:(cy-300)/1000,width:1.2,depth:.6,height:1.1,rotation:request.rotationDeg,color:p.color,locked:false,phase:'new'};
  if(doc.fixtures.some(f=>f.id===fixture.id)||!validateRegistry(doc,fixture))return hold('registered-model-unverified');
  const c=mkCandidate(fixture,request,r.origin.sourceVersion,comparison.reservationMm);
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
   if(ceiling.elevation-ceiling.thickness<=1.1+eps)blockers.push({id:'ceiling:'+ceiling.id,kind:'ceiling-or-unresolved-height',polygon:ceiling.polygon??rect(ceiling.x,ceiling.y,ceiling.width,ceiling.depth)});
  }
  (verticalConnectionOccupancyPolygons(doc.verticalConnections,doc.levels).get(request.activeLevelId)??[]).forEach((polygon,i)=>blockers.push({id:'vertical:'+i,kind:'vertical',polygon}));
  for(const other of r.gaps)if(other!==g&&other.rectMm){const [gx,gy,gw,gd]=other.rectMm;blockers.push({id:'gap:'+other.key,kind:'other-gap',polygon:rect(gx/1000,gy/1000,gw/1000,gd/1000)});}
  for(const route of source.routes){const [rx,ry,rw,rd]=route.rectMm;if(!validRect(rx,ry,rw,rd))return hold('source-route-unverified',c);blockers.push({id:'route:'+route.key,kind:'route',polygon:rect(rx/1000,ry/1000,rw/1000,rd/1000)});}
  const inspection=inspectNkbTrialBlockers([...c.outline],blockers,request.minimumPlanSeparationMm??0);
  if(!inspection)return hold('blocker-geometry-unverified',c);
  if(inspection.blocked.length)return hold('interference-touch-or-separation',c,inspection);
  // Full current doc is retained in an exact canonical fingerprint; no hash collisions
  // or ignoring updatedAt, prices, lock, asset identity, support or view settings.
  const fingerprint=exact({document:doc,request,source,candidate:c,registry:CHECKOUT_TRIAL_ORIGINAL_LODS});
  return {state:'preview-only',candidate:c,inspection,fingerprint,sourceRouteScope:'exact-manifest-only',actualRequiredClearanceMm:null};
 } catch {return hold('invalid-document-or-source');}
}
export function recheckCheckoutPlacementTrial(doc:FloorplanDocument,request:CheckoutTrialRequest,previous:CheckoutPlacementTrial):CheckoutPlacementTrial{
 if(previous.state!=='preview-only')return hold('previous-preview-unavailable');
 const next=checkoutPlacementTrial(doc,request);
 return next.state==='preview-only'&&next.fingerprint===previous.fingerprint?next:hold('stale-preview-reselect');
}
