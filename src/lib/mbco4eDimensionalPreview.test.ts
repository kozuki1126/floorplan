import {describe,it,expect} from 'vitest';
import type {FloorplanDocument} from '../types';
import {loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {MBCO5E_ORIGINS} from './mbco5eReservationComparison';
import {MBCO4E_PREVIEW_SOURCE,MBCO4E_PREVIEW_ROTATIONS,mbco4eDimensionalPreview,recheckMbco4eDimensionalPreview,type Mbco4ePreviewRequest} from './mbco4eDimensionalPreview';

async function load(id:string):Promise<FloorplanDocument>{
 let doc:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{doc=parseDocument(raw);return doc!==null;})).toBe(true);
 if(!doc)throw Error('source failed: '+id);return doc;
}
const ids=Object.keys(MBCO5E_ORIGINS) as (keyof typeof MBCO5E_ORIGINS)[];
const comboIds=ids.filter(id=>MBCO5E_ORIGINS[id].assembly);
const oven=(rotationDeg:0|90|180|270=0):Mbco4ePreviewRequest=>({activeLevelId:'level_ground',gapKey:'oven',variant:'MBCO-4E',rotationDeg});
const combo=(variant:'MBCO-4E+MBKH-4E'|'MBCO-4E+MBK-4',hypotheticalHeightMm?:number):Mbco4ePreviewRequest=>({activeLevelId:'level_ground',gapKey:'oven-proofer-assembly',variant,...(hypotheticalHeightMm===undefined?{}:{hypotheticalHeightMm})});
const clone=(d:FloorplanDocument)=>JSON.parse(JSON.stringify(d)) as FloorplanDocument;
describe('MBCO-4E reference only: body, fixed projection bands, source figure strips, no physical admission',()=>{
 it('exact source data, component registrations remain independent, feet mechanism unresolved',()=>{
  const s=MBCO4E_PREVIEW_SOURCE;
  expect(s.oven).toMatchObject({sku:'MBCO-4E',nominalMm:[770,645,610],rawFixedEnvelopeMm:[805,740,610],rawProjectionMm:{front:65,rightUpper:35,rightLower:25,rearUpper:30},
   drawingMaintenanceMm:{left:200,right:300,rear:150},drawingFrontOpenMm:505,drawingFeetH:50,drawingUpperBodyH:560,rawCompleteInstalledEnvelope:false,
   registration:'unregistered-reference',visual:'hold',sourcePriceExTaxYen:874000,triangles:[1642,1138,422],draws:4});
  const p=s.pairs;
  expect(p['MBCO-4E+MBKH-4E']).toMatchObject({lowerNominalMm:[770,645,1000],lowerClosedMm:[770,680,1000],lowerFrontHandleMm:35,lowerDrawingFrontOpenMm:520,
   catalogNominalMm:[770,645,1560],standaloneHeightSumMm:1610,lowerSourcePriceExTaxYen:548000,pairSourcePriceExTaxYen:1422000});
  expect(p['MBCO-4E+MBK-4']).toMatchObject({lowerNominalMm:[770,645,850],lowerClosedMm:[770,645,850],lowerFrontHandleMm:null,lowerDrawingFrontOpenMm:null,
   catalogNominalMm:[770,645,1410],standaloneHeightSumMm:1460,lowerSourcePriceExTaxYen:83000,pairSourcePriceExTaxYen:957000});
  for(const row of Object.values(p))expect(s.oven.sourcePriceExTaxYen+row.lowerSourcePriceExTaxYen).toBe(row.pairSourcePriceExTaxYen);
 });
 it.each(ids)('%s exact original oven frame ×4 directions and unchanged source',async(id)=>{
  const d=await load(id),before=JSON.stringify(d);
  expect(d.fixtures).toHaveLength(MBCO5E_ORIGINS[id].fixtures);
  const oracle=[
   {angle:0,body:[3365,527.5,770,645],fixed:[3365,462.5,805,740],span:[3165,22.5,1270,1300],front:[0,-1],overflow:{left:0,top:227.5,right:85,bottom:0}},
   {angle:90,body:[3427.5,465,645,770],fixed:[3397.5,465,740,805],span:[3277.5,265,1300,1270],front:[1,0],overflow:{left:0,top:0,right:227.5,bottom:85}},
   {angle:180,body:[3365,527.5,770,645],fixed:[3330,497.5,805,740],span:[3065,377.5,1270,1300],front:[0,1],overflow:{left:85,top:0,right:0,bottom:227.5}},
   {angle:270,body:[3427.5,465,645,770],fixed:[3362.5,430,740,805],span:[2922.5,165,1300,1270],front:[-1,0],overflow:{left:227.5,top:85,right:0,bottom:0}},
  ] as const;
  for(const angle of MBCO4E_PREVIEW_ROTATIONS){
   const a=mbco4eDimensionalPreview(d,oven(angle)),o=oracle.find(x=>x.angle===angle)!;
   if(a.state!=='oven-reference-preview')throw Error(id+' '+angle+' '+a.state);
   expect(a).toMatchObject({sourceId:id,sourceVersion:MBCO5E_ORIGINS[id].version,gapKey:'oven',variant:'MBCO-4E',centerMm:[3750,850],
    frameMm:[3150,250,1200,1200],rotationDeg:angle,frontNormal:o.front,regions:{body:o.body,rawFixedEnvelope:o.fixed,sourceSummedSpanBounds:o.span},
    nominalResidualMm:angle%180===0?[430,555]:[555,430],rawFixedResidualMm:angle%180===0?[395,460]:[460,395],
    summedSourceSpanResidualMm:angle%180===0?[-70,-100]:[-100,-70],sourceSpanOverflowMm:o.overflow,
    projectionBandsAreSolidGeometry:false,sourceSummedSpanIsSafeZone:false,restrictions:{physicalCertification:false,fulfillsDemand:false,admitsFixture:false,contributesToBudget:false,
     actualInstalledEnvelope:null,actualDoorSweep:null,actualSupport:null,actualMaintenanceClearance:null,placement:null}});
   if(angle===0)expect(a.regions).toMatchObject({
    rawFrontProjectionBand:[3365,462.5,770,65],rawRightProjectionBand:[4135,527.5,35,645],rawRearProjectionBand:[3365,1172.5,770,30],
    sourceLeftMaintenance:[3165,527.5,200,645],sourceRightMaintenance:[4135,527.5,300,645],
    sourceRearMaintenance:[3365,1172.5,770,150],sourceFrontOpenProjection:[3365,22.5,770,505]});
   expect(recheckMbco4eDimensionalPreview(d,oven(angle),a).state).toBe('oven-reference-preview');
  }
  expect(d.project.planningReference!.gaps.find(g=>g.key==='oven')!.state).toBe('unplaced-reference');
  expect(JSON.stringify(d)).toBe(before);
 });
 it.each(comboIds)('%s no authored assembly frame: choose lower independently and actual usable height stays unknown',async id=>{
  const d=await load(id),before=JSON.stringify(d),g=d.project.planningReference!.gaps.find(g=>g.key==='oven-proofer-assembly')!;
  expect(g.rectMm).toBeUndefined();expect(g.backlogIds).toEqual(['BL-024','BL-025']);
  for(const [variant,h] of [['MBCO-4E+MBKH-4E',1600],['MBCO-4E+MBK-4',1450]]as const){
   const blank=mbco4eDimensionalPreview(d,combo(variant)),a=mbco4eDimensionalPreview(d,combo(variant,h));
   if(blank.state!=='combo-height-reference'||a.state!=='combo-height-reference')throw Error(id+' '+variant+' '+a.state);
   expect(blank).toMatchObject({frameMm:null,centerMm:null,regions:null,rotationDeg:null,assemblyCoordinate:null,mechanismUnverified:true,drawingFeetHeightMatchesDifference:true,
    catalogMinusStandaloneHeightMm:-50,hypotheticalHeightMm:null,hypotheticalHeightBasis:null,catalogHeightResidualMm:null,standaloneHeightResidualMm:null,
    restrictions:{actualUsableHeight:null,actualInstalledEnvelope:null,actualFeetTreatment:null,actualSupport:null,actualFastener:null,physicalCertification:false,admitsFixture:false,fulfillsDemand:false,contributesToBudget:false}});
   expect(a).toMatchObject({variant,frameMm:null,centerMm:null,regions:null,rotationDeg:null,assemblyCoordinate:null,catalogHeightResidualMm:40,standaloneHeightResidualMm:-10,
    hypotheticalHeightMm:h,hypotheticalHeightBasis:'user-entered-hypothetical-height-not-authored-clearance',catalogMinusStandaloneHeightMm:-50,mechanismUnverified:true});
   const frac=mbco4eDimensionalPreview(d,combo(variant,h+.1));
   expect(frac).toMatchObject({catalogHeightResidualMm:40.1,standaloneHeightResidualMm:-9.9});
   expect(recheckMbco4eDimensionalPreview(d,combo(variant,h+1),a)).toEqual({state:'hold',reason:'stale-preview-reselect'});
  }
  expect(g.state).toBe('unplaced-reference');expect(JSON.stringify(d)).toBe(before);
 });
 it.each(ids.filter(id=>!MBCO5E_ORIGINS[id].assembly))('%s no fabricated assembly gap',async id=>{
  expect(mbco4eDimensionalPreview(await load(id),combo('MBCO-4E+MBKH-4E',1600)).state).toBe('hold');
 });
 it('rejects unsupported model, noncardinal angle, invalid height, wrong gap/level, and positional data for no-rect combo',async()=>{
  const d=await load('bakery-equipment-line');
  const bad=[
   {...oven(),rotationDeg:30},{...oven(),rotationDeg:NaN},{...oven(),variant:'MBCO-4EL'},{...oven(),variant:'MBCO-5E'},
   {...oven(),activeLevelId:'other'},{...oven(),gapKey:'proofer'},{...oven(),hypotheticalHeightMm:1600},
   {...combo('MBCO-4E+MBKH-4E'),rotationDeg:0},{...combo('MBCO-4E+MBKH-4E'),variant:'MBCO-5E+MBKH-5E'},
   ...[0,-1,NaN,Infinity,1600.01,120001].map(h=>combo('MBCO-4E+MBKH-4E',h)),
  ];
  for(const req of bad)expect(mbco4eDimensionalPreview(d,req as Mbco4ePreviewRequest).state).toBe('hold');
  expect(mbco4eDimensionalPreview(await load('convenience'),oven()).state).toBe('hold');
 });
 it('strict current source rebuild rejects forged source and geometry identity; same-session fingerprint includes pricing and timestamps',async()=>{
  const d=await load('bakery-mbk4-stand-trial'),a=mbco4eDimensionalPreview(d,oven());
  expect(a.state).toBe('oven-reference-preview');
  const mutations=[
   (q:FloorplanDocument)=>{q.fixtures[0]!.x+=.001;},
   (q:FloorplanDocument)=>{q.fixtures[0]!.manufacturer='wrong';},
   (q:FloorplanDocument)=>{q.fixtures.push(q.fixtures[0]!);},
   (q:FloorplanDocument)=>{q.project.planningReference={...q.project.planningReference!,origin:{...q.project.planningReference!.origin,sourceVersion:'manifest-v1-fnv32-00000000-1234'}};},
   (q:FloorplanDocument)=>{q.project.planningReference={...q.project.planningReference!,gaps:q.project.planningReference!.gaps.map(g=>g.key==='oven-proofer-assembly'?{...g,rectMm:[3150,250,1200,1200]}:g)};},
   (q:FloorplanDocument)=>{q.fixtures[0]!.width=NaN;},
  ];
  for(const change of mutations){const q=clone(d);change(q);expect(mbco4eDimensionalPreview(q,oven()).state).toBe('hold');expect(recheckMbco4eDimensionalPreview(q,oven(),a)).toEqual({state:'hold',reason:'stale-preview-reselect'});}
  const q=clone(d);q.updatedAt='2000-01-01T00:00:00Z';expect(recheckMbco4eDimensionalPreview(q,oven(),a)).toEqual({state:'hold',reason:'stale-preview-reselect'});
  const price=clone(d);price.fixtures[0]!.unitCostYen=999;expect(recheckMbco4eDimensionalPreview(price,oven(),a)).toEqual({state:'hold',reason:'stale-preview-reselect'});
  expect(recheckMbco4eDimensionalPreview(d,oven(90),a)).toEqual({state:'hold',reason:'stale-preview-reselect'});
 });
});
