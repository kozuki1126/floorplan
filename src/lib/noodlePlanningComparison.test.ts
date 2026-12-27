import {describe,expect,it} from 'vitest';
import {loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {planningReferenceStatus} from './planningReservationReference';
import {NOODLE_RAMEN_SOURCE_VERSIONS,NOODLE_SOURCE_ROWS,noodlePlanningComparison} from './noodlePlanningComparison';
import type {FloorplanDocument,SamplePlanningGap,SamplePlanningReferenceV1} from '../types';
const ids=Object.keys(NOODLE_RAMEN_SOURCE_VERSIONS);
async function load(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw Error('sample failed');return result;
}
describe('source-only noodle body differences / catalogue functionality, never fit or fulfillment',()=>{
 it.each(ids)('exact original source %s without document mutation',async id=>{
  const doc=await load(id),ref=doc.project.planningReference!,gap=ref.gaps.find(g=>g.key==='noodle')!;
  expect(planningReferenceStatus(doc)).toBe('original-layout');
  expect(ref.gaps).toHaveLength(5);expect(gap.rectMm).toEqual([1550,250,900,650]);
  const before=JSON.stringify(doc);
  const r=noodlePlanningComparison(ref,gap,doc.project,'original-layout','level_ground');
  expect(r?.state).toBe('source-comparison-only');if(!r||r.state!=='source-comparison-only')throw Error('not exact');
  expect(r.actual.scenario.kind).toBe('original-reservation-reference');
  expect(r.actual.scenario.nominalWidthDepthMm).toEqual([900,650]);
  expect(r.actual.rows.map(x=>[x.source.sku,x.nominalDifferenceMm,x.basketDifference,x.automaticRequirement])).toEqual([
   ['MREY-L06',[300,50],null,'not-specified'],
   ['MREY-L04W',[500,50],null,'not-specified'],
   ['MREY-L04',[300,200],null,'not-specified'],
   ['MREY-06',[450,50],null,'not-specified'],
   ['MRY-CL06',[300,-50],null,'not-specified'],
   ['MRY-CL04',[300,50],null,'not-specified'],
  ]);
  expect(r.actualRequirements).toEqual({automatic:null,basketCount:null,heatSource:null,facilityServices:null,requiredRaisedHeightMm:null});
  expect(r.synthetic.scenario).toEqual({kind:'synthetic-example-not-project',nominalWidthDepthMm:[500,650],minimumBaskets:6,automaticRequired:true});
  expect(r.synthetic.rows.map(x=>[x.source.sku,x.nominalDifferenceMm,x.basketDifference,x.automaticRequirement])).toEqual([
   ['MREY-L06',[-100,50],0,'matches-catalogue-class'],
   ['MREY-L04W',[100,50],-2,'matches-catalogue-class'],
   ['MREY-L04',[-100,200],-2,'matches-catalogue-class'],
   ['MREY-06',[50,50],0,'not-automatic'],
   ['MRY-CL06',[-100,-50],0,'matches-catalogue-class'],
   ['MRY-CL04',[-100,50],-2,'matches-catalogue-class'],
  ]);
  for(const row of [...r.actual.rows,...r.synthetic.rows]){
   expect([row.occupiedEnvelopeVerified,row.fulfillsDemand,row.admitsFixture,row.contributesToBudget]).toEqual([false,false,false,false]);
   expect(row).not.toHaveProperty('price');expect(row.source).not.toHaveProperty('price');expect(row).not.toHaveProperty('placement');
  }
  expect(r.fulfillsDemand).toBe(false);expect(r.installationVerified).toBe(false);
  expect(JSON.stringify(doc)).toBe(before);
 });
 it('retains distinct SKU, nominal, drawn reference, unmeasured L04W raised height and manual',()=>{
  expect(sourceFacts()).toEqual([
   ['MREY-L06',[600,600,800],950,1215,null,430,6,40,'automatic','side','electric','raw-pass-visual-hold'],
   ['MREY-L04W',[400,600,800],950,null,null,380,4,28,'automatic','rear-pair','electric','raw-pass-visual-hold'],
   ['MREY-L04',[600,450,800],950,1215,null,430,4,28,'automatic','side','electric','source-only'],
   ['MREY-06',[450,600,800],950,null,null,430,6,40,'manual','none','electric','manual-reference-hold'],
   ['MRY-CL06',[600,700,800],950,1190,1145,null,6,48,'automatic','side','gas','registered-reference-not-equivalent'],
   ['MRY-CL04',[600,600,800],950,1190,1145,null,4,36,'automatic','side','gas','raw-pass-visual-hold'],
  ]);
 });
 it('refuses adjacent, stale, edited, altered rectangle, other level, and altered source label',async()=>{
  const doc=await load('ramen-quick'),ref=doc.project.planningReference!,gap=ref.gaps.find(g=>g.key==='noodle')!;
  const hold=(r:SamplePlanningReferenceV1,g:SamplePlanningGap,status:'original-layout'|'edited-layout'|'source-level-missing'='original-layout',level='level_ground')=>expect(noodlePlanningComparison(r,g,doc.project,status,level)).toEqual({state:'hold',reason:'source-or-layout-unverified'});
  hold(ref,gap,'edited-layout');hold(ref,gap,'source-level-missing');hold(ref,gap,'original-layout','level_other');
  hold({...ref,origin:{...ref.origin,sourceVersion:'manifest-v1-fnv32-00000000-1'}},gap);
  for(const altered of [{...gap,rectMm:[1550,250,500,650] as const},{...gap,backlogIds:['BL-050']},{...gap,candidateReference:{label:'MREY参考・未登録',state:'unregistered-reference' as const}}]){
   hold({...ref,gaps:ref.gaps.map(g=>g===gap?altered:g)},altered);
  }
  expect(noodlePlanningComparison(ref,ref.gaps.find(g=>g.key==='hood')!,doc.project,'original-layout','level_ground')).toBeNull();
  const other=await load('convenience'),ore=other.project.planningReference!;
  expect(noodlePlanningComparison(ore,ore.gaps[0],other.project,'original-layout','level_ground')).toBeNull();
 });
});
function sourceFacts(){return NOODLE_SOURCE_ROWS.map(x=>[x.sku,x.nominalBodyMm,x.backGuardTopMm,x.drawnRaisedReferenceTopMm,x.fixedExhaustTopReferenceMm,x.sourceDoorFrontSwingMm,x.baskets,x.tankLitres,x.lift,x.liftArrangement,x.heatSource,x.modelState]);}
