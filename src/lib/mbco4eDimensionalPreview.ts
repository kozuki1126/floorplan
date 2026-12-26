import type {FloorplanDocument} from '../types';
import {planningReferenceStatus} from './planningReservationReference';
import {MBCO4E_REFERENCE_SOURCE} from './mbco4ePlanningReference';
import {MBCO5E_ORIGINS,mbco5eReservationComparison} from './mbco5eReservationComparison';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import linked from '../../assets/samples/business-samples-linked.json?raw';
import workline from '../../assets/samples/bakery-workline-width-variants.json?raw';
import tenb from '../../assets/samples/bakery-tre-nb-width-trial.json?raw';
import equipment from '../../assets/samples/bakery-equipment-line.json?raw';
import mixer from '../../assets/samples/bakery-mixer-line.json?raw';
import stand from '../../assets/samples/bakery-mbk4-stand-trial.json?raw';
import display from '../../assets/samples/bakery-nkb120-display-trial.json?raw';

/** Source-only drawing reference. No Fixture, support, placement transaction,
 * shape substitution, estimated cost, installation or operational admission.
 * No region below is an authenticated swept volume or entire installed envelope. */
export const MBCO4E_PREVIEW_ROTATIONS=[0,90,180,270] as const;
type Rotation=typeof MBCO4E_PREVIEW_ROTATIONS[number];
type MmPoint=readonly [number,number];
type RectMm=readonly [number,number,number,number];
export type Mbco4ePreviewRequest=Readonly<
 {activeLevelId:string;gapKey:'oven';variant:'MBCO-4E';rotationDeg:Rotation}
 |{activeLevelId:string;gapKey:'oven-proofer-assembly';variant:'MBCO-4E+MBKH-4E'|'MBCO-4E+MBK-4';hypotheticalHeightMm?:number}
>;
export const MBCO4E_PREVIEW_SOURCE=Object.freeze({
 oven:Object.freeze({sku:'MBCO-4E',nominalMm:[770,645,610] as const,rawFixedEnvelopeMm:[805,740,610] as const,
  rawProjectionMm:{front:65,rightUpper:35,rightLower:25,rearUpper:30},
  drawingMaintenanceMm:{left:200,right:300,rear:150},drawingFrontOpenMm:505,
  drawingFeetH:50,drawingUpperBodyH:560,rawCompleteInstalledEnvelope:false as const,
  sourceUrl:MBCO4E_REFERENCE_SOURCE.drawing,manufacturerProduct:MBCO4E_REFERENCE_SOURCE.officialProduct,
  rawArchiveGitBlob:MBCO4E_REFERENCE_SOURCE.candidateArchiveGitBlob,
  rawNearSha256:MBCO4E_REFERENCE_SOURCE.candidateNearSha256,
  triangles:[1642,1138,422] as const,draws:4,registration:'unregistered-reference' as const,visual:'hold' as const,sourcePriceExTaxYen:874000}),
 pairs:Object.freeze({
  'MBCO-4E+MBKH-4E':Object.freeze({lowerSku:'MBKH-4E',lowerPresetId:'maruzen-mbkh4e-handle680-closed',lowerNominalMm:[770,645,1000] as const,lowerClosedMm:[770,680,1000] as const,
    lowerFrontHandleMm:35,lowerDrawingFrontOpenMm:520,catalogNominalMm:[770,645,1560] as const,standaloneHeightSumMm:1610,
    lowerSourceUrl:'https://www.epoch88.com/wp-content/item_spec/MBKH-4E%28L%29.pdf#page=1',lowerSourcePriceExTaxYen:548000,pairSourcePriceExTaxYen:1422000}),
  'MBCO-4E+MBK-4':Object.freeze({lowerSku:'MBK-4',lowerPresetId:'maruzen-mbk4-stand770645850',lowerNominalMm:[770,645,850] as const,lowerClosedMm:[770,645,850] as const,
    lowerFrontHandleMm:null,lowerDrawingFrontOpenMm:null,catalogNominalMm:[770,645,1410] as const,standaloneHeightSumMm:1460,
    lowerSourceUrl:'https://www.epoch88.com/wp-content/item_spec/MBK-4.pdf',lowerSourcePriceExTaxYen:83000,pairSourcePriceExTaxYen:957000}),
 }),catalogSource:'https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=26',catalogEdition:'2026-07',observedJst:'2026-12-26',
 priceBasis:'manufacturer-listed-tax-exclusive-reference-not-estimate' as const,
});
const restrictions=Object.freeze({actualInstalledEnvelope:null,actualDoorSweep:null,actualSupport:null,actualFastener:null,actualFeetTreatment:null,
 actualUsableHeight:null,actualMaintenanceClearance:null,actualThermalSafety:null,actualUtilityConnection:null,actualThroughput:null,
 placement:null,physicalCertification:false as const,fulfillsDemand:false as const,admitsFixture:false as const,contributesToBudget:false as const});
const HOLD=(reason:string)=>({state:'hold' as const,reason});
const sourceRows:readonly BusinessSampleManifest[]=[
 ...(JSON.parse(linked) as {scenes:BusinessSampleManifest[]}).scenes.filter(s=>s.id==='bakery'),
 ...[workline,tenb,equipment,mixer,stand,display].map(raw=>JSON.parse(raw) as BusinessSampleManifest),
];
const stable=(v:unknown):unknown=>Array.isArray(v)?v.map(stable):v!==null&&typeof v==='object'?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0).filter(([,x])=>x!==undefined).map(([k,x])=>[k,stable(x)])):v;
const exact=(v:unknown)=>JSON.stringify(stable(v),(_k,x)=>{if(typeof x==='number'&&!Number.isFinite(x))throw Error('non-finite');return x;});
const unique=(a:readonly{id:string}[])=>a.every(x=>typeof x.id==='string'&&x.id.length>0)&&new Set(a.map(x=>x.id)).size===a.length;
const rect=(x:number,y:number,w:number,d:number):RectMm=>[x,y,w,d];
function rotate(q:MmPoint,angle:Rotation):MmPoint{
 const [x,y]=q;const [a,b]=angle===0?[x,y]:angle===90?[-y,x]:angle===180?[-x,-y]:[y,-x];
 // Canonical signed cardinal components: -0 must not persist into SVG or
 // preview comparison; keep exact same coordinates and strict oracle.
 return [a===0?0:a,b===0?0:b];
}
function worldRect(r:RectMm,c:MmPoint,angle:Rotation):RectMm{
 const [x,y,w,d]=r,pts=([[x,y],[x+w,y],[x+w,y+d],[x,y+d]] as const).map(p=>rotate(p,angle));
 const l=Math.min(...pts.map(p=>p[0])),t=Math.min(...pts.map(p=>p[1])),right=Math.max(...pts.map(p=>p[0])),bottom=Math.max(...pts.map(p=>p[1]));
 return rect(c[0]+l,c[1]+t,right-l,bottom-t);
}
const residual=(frame:RectMm,r:RectMm):MmPoint=>[frame[2]-r[2],frame[3]-r[3]];
/** Distinct drawing regions; rectangular front band is projection reference,
 * not swept hinge geometry. Margins originate from nominal body, not fixed raw
 * projections; never add handle/rear projection on top of these source dimensions.
 * Centering is a visualization convention, not a recommended install location. */
function ovenPreview(frame:RectMm,angle:Rotation){
 const c:MmPoint=[frame[0]+frame[2]/2,frame[1]+frame[3]/2];
 const regions=Object.freeze({
  body:worldRect(rect(-385,-322.5,770,645),c,angle),
  rawFixedEnvelope:worldRect(rect(-385,-387.5,805,740),c,angle),
  rawFrontProjectionBand:worldRect(rect(-385,-387.5,770,65),c,angle),
  rawRightProjectionBand:worldRect(rect(385,-322.5,35,645),c,angle),
  rawRearProjectionBand:worldRect(rect(-385,322.5,770,30),c,angle),
  sourceLeftMaintenance:worldRect(rect(-585,-322.5,200,645),c,angle),
  sourceRightMaintenance:worldRect(rect(385,-322.5,300,645),c,angle),
  sourceRearMaintenance:worldRect(rect(-385,322.5,770,150),c,angle),
  sourceFrontOpenProjection:worldRect(rect(-385,-827.5,770,505),c,angle),
  sourceSummedSpanBounds:worldRect(rect(-585,-827.5,1270,1300),c,angle),
 });
 // Reference-only conservative bands visualize maximum projection distance;
 // not the solid footprint of each specific protrusion. The summed outer span
 // is arithmetic of distinct source directions, not a simultaneous safe zone.
 const [x,y,w,d]=frame,[sx,sy,sw,sd]=regions.sourceSummedSpanBounds;
 const sourceSpanOverflowMm={left:Math.max(0,x-sx),top:Math.max(0,y-sy),right:Math.max(0,sx+sw-x-w),bottom:Math.max(0,sy+sd-y-d)};
 return {centerMm:c,centerBasis:'nominal-body-center-illustrative-only' as const,frontNormal:rotate([0,-1],angle),regions,
  nominalResidualMm:residual(frame,regions.body),rawFixedResidualMm:residual(frame,regions.rawFixedEnvelope),
  summedSourceSpanResidualMm:residual(frame,regions.sourceSummedSpanBounds),sourceSpanOverflowMm,
  projectionBandsAreSolidGeometry:false as const,sourceSummedSpanIsSafeZone:false as const,
 };
}
export function mbco4eDimensionalPreview(doc:FloorplanDocument,request:Mbco4ePreviewRequest){
 try{
  if(doc.app!=='floorplan'||doc.version!==4||request.activeLevelId!=='level_ground'||doc.project.tenantContext!==undefined||
   ![doc.levels,doc.fixtures,doc.fixtureTypes,doc.assets,doc.zones,doc.walls,doc.openings,doc.obstacles,doc.ceilings,doc.verticalConnections].every(rows=>unique(rows)))return HOLD('invalid-source-or-level');
  const r=doc.project.planningReference;
  if(!r||!Object.hasOwn(MBCO5E_ORIGINS,r.origin.sampleId)||planningReferenceStatus(doc)!=='original-layout')return HOLD('source-or-layout-unverified');
  const g=r.gaps.find(g=>g.key===request.gapKey);
  if(!g)return HOLD('source-gap-unverified');
  const readout=mbco5eReservationComparison(r,g,doc.project,'original-layout',request.activeLevelId);
  if(!readout||readout.state==='hold')return HOLD('source-or-layout-unverified');
  const source=sourceRows.find(s=>s.id===r.origin.sampleId);
  if(!source)return HOLD('source-manifest-unverified');
  const expected=buildBusinessSampleDocument(source);
  if(expected.diagnostics.issues.length||!expected.document.project.planningReference||exact(expected.document.project.planningReference)!==exact(r))return HOLD('source-manifest-unverified');
  if(doc.fixtures.length!==expected.document.fixtures.length||expected.document.fixtures.some(f=>{
    const old=doc.fixtures.find(v=>v.id===f.id);
    return !old||old.assetPresetId!==f.assetPresetId||old.kind!==f.kind||old.manufacturer!==f.manufacturer||old.model!==f.model||old.sourceUrl!==f.sourceUrl||old.shapeKey!==f.shapeKey;
   }))return HOLD('source-fixture-identity-changed');
  // Read-only source preview: no transaction, no authoring action. Exact
  // same-session fingerprint includes even timestamp, locks and price edits.
  const fingerprint=exact({document:doc,request,source,sourceData:MBCO4E_PREVIEW_SOURCE});
  const common={sourceId:source.id,sourceVersion:r.origin.sourceVersion,gapKey:g.key,source:MBCO4E_PREVIEW_SOURCE,restrictions,fingerprint};
  if(request.gapKey==='oven'){
   if(request.variant!=='MBCO-4E'||!MBCO4E_PREVIEW_ROTATIONS.includes(request.rotationDeg)||readout.state!=='source-arithmetic-only'||'hypotheticalHeightMm' in request)return HOLD('invalid-oven-request');
   return {...common,state:'oven-reference-preview' as const,variant:request.variant,rotationDeg:request.rotationDeg,frameMm:readout.originalRectMm,
    ...ovenPreview(readout.originalRectMm,request.rotationDeg)};
  }
  if(request.gapKey!=='oven-proofer-assembly'||readout.state!=='source-no-assembly-frame'||!Object.hasOwn(MBCO4E_PREVIEW_SOURCE.pairs,request.variant)||'rotationDeg' in request)return HOLD('invalid-combo-request');
  const h=request.hypotheticalHeightMm;
  if(h!==undefined&&(!Number.isFinite(h)||h<=0||h>120000||Math.abs(h*10-Math.round(h*10))>1e-7))return HOLD('invalid-hypothetical-height');
  const pair=MBCO4E_PREVIEW_SOURCE.pairs[request.variant];
  return {...common,state:'combo-height-reference' as const,variant:request.variant,pair,
   frameMm:null,centerMm:null,regions:null,rotationDeg:null,assemblyCoordinate:null,
   catalogMinusStandaloneHeightMm:pair.catalogNominalMm[2]-pair.standaloneHeightSumMm,
   drawingFeetHeightMatchesDifference:true as const,mechanismUnverified:true as const,
   hypotheticalHeightMm:h??null,hypotheticalHeightBasis:h===undefined?null:'user-entered-hypothetical-height-not-authored-clearance' as const,
   catalogHeightResidualMm:h===undefined?null:(Math.round(h*10)-pair.catalogNominalMm[2]*10)/10,
   standaloneHeightResidualMm:h===undefined?null:(Math.round(h*10)-pair.standaloneHeightSumMm*10)/10,
  };
 }catch{return HOLD('invalid-document-or-source');}
}
export type Mbco4eDimensionalPreview=ReturnType<typeof mbco4eDimensionalPreview>;
export function recheckMbco4eDimensionalPreview(doc:FloorplanDocument,req:Mbco4ePreviewRequest,previous:Mbco4eDimensionalPreview):Mbco4eDimensionalPreview{
 if(previous.state==='hold')return HOLD('previous-preview-unavailable');
 const fresh=mbco4eDimensionalPreview(doc,req);
 return fresh.state!=='hold'&&fresh.fingerprint===previous.fingerprint?fresh:HOLD('stale-preview-reselect');
}
