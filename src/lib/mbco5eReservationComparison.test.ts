import {describe,expect,it} from 'vitest';
import {loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {planningReferenceStatus} from './planningReservationReference';
import {mbco4ePlanningReference,MBCO4E_REFERENCE_SOURCE} from './mbco4ePlanningReference';
import {mbco4eAssemblyPlanningReadout} from './mbco4eAssemblyPlanningReadout';
import {MBCO5E_ORIGINS,MBCO5E_SOURCE,mbco5eReservationComparison} from './mbco5eReservationComparison';
import type {FloorplanDocument,SamplePlanningGap,SamplePlanningReferenceV1,StoreProject} from '../types';

async function load(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw Error('sample failed');return result;
}
const ids=Object.keys(MBCO5E_ORIGINS)as(keyof typeof MBCO5E_ORIGINS)[];
describe('BL024 upper oven comparison: only seven exact original oven rectangles',()=>{
 it.each(ids)('exact oven source %s, distinct nominal/closed, maintenance and open arithmetic',async id=>{
  const doc=await load(id),ref=doc.project.planningReference!,g=ref.gaps.find(x=>x.key==='oven')!,known=MBCO5E_ORIGINS[id];
  expect(planningReferenceStatus(doc)).toBe('original-layout');expect(ref.origin.sourceVersion).toBe(known.version);
  expect(doc.fixtures).toHaveLength(known.fixtures);expect(doc.zones).toHaveLength(4);expect(ref.gaps).toHaveLength(known.gaps);
  expect(g.rectMm).toEqual([3150,250,1200,1200]);expect(g.backlogIds).toEqual(['BL-024']);expect(g.state).toBe('unplaced-reference');
  const old=mbco4ePlanningReference(ref,g),oldAssembly=mbco4eAssemblyPlanningReadout(ref,g,doc.project,'original-layout','level_ground'),before=JSON.stringify(doc);
  const r=mbco5eReservationComparison(ref,g,doc.project,'original-layout','level_ground');
  if(!r||r.state!=='source-arithmetic-only')throw Error('source guard failed');
  expect(r.originalRectMm).toEqual(g.rectMm);expect(r.scope).toBe('oven-only');expect(r.rows).toHaveLength(2);
  expect(r.rows.map(x=>[x.model,x.nominalMm,x.closedReferenceProjectionMm,x.closedProjectionBasis,x.nominalResidualMm,x.closedReferenceResidualMm,x.sourceMaintenanceMm,x.nominalMaintenanceWidthMm,x.nominalMaintenanceWidthResidualMm,x.nominalRearOnlyDepthMm,x.nominalRearOnlyDepthResidualMm,x.sourceFrontOpenProjectionMm,x.nominalOpenDrawingDepthMm,x.nominalOpenDrawingDepthResidualMm,x.priceExTaxYen])).toEqual([
   ['MBCO-4E',[770,645,610],[805,740,610],'existing-raw-reference',[430,555],[395,460],{left:200,right:300,rear:150},1270,-70,795,405,505,1150,50,874000],
   ['MBCO-5E',[900,800,705],[925,900,705],'older-source-drawing-arithmetic',[300,400],[275,300],{left:200,right:300,rear:50},1400,-200,850,350,600,1400,-200,990000],
  ]);
  expect(r.source4.source).toBe(MBCO4E_REFERENCE_SOURCE);expect([r.source4.traySourceMm,r.source5.traySourceMm]).toEqual([[450,350],[600,400]]);
  expect(Object.values(r.actualRequirements)).toEqual(Array(11).fill(null));expect([r.actualCombinationMm,r.placement,r.fulfillsDemand,r.admitsFixture,r.contributesToBudget,r.physicalCertification]).toEqual([null,null,false,false,false,false]);
  for(const x of r.rows)expect([x.actualInstalledEnvelope,x.physicalFit]).toEqual([null,'not-assessed']);
  expect(mbco4ePlanningReference(ref,g)).toEqual(old);expect(mbco4eAssemblyPlanningReadout(ref,g,doc.project,'original-layout','level_ground')).toEqual(oldAssembly);
  expect(JSON.stringify(doc)).toBe(before);
 });
 it('exact source facts, not current fixed envelope or registered recipe',()=>{
  const s=MBCO5E_SOURCE;
  expect([s.model,s.doorVariant,s.nominalMm,s.oldDrawingClosedProjectionMm,s.actualClosedEnvelopeMm,s.oldDrawingNumber,s.oldDrawingDate]).toEqual(['MBCO-5E','standard-not-L',[900,800,705],[925,900,705],null,'06918','2017-02']);
  expect(s.oldDrawingFixedProjectionMm).toEqual({right:25,frontBracket:65,rearMaximum:35,rearUpper:30});
  expect(s.oldDrawingMaintenanceMm).toEqual({left:200,right:300,rear:50});expect(s.oldDrawingFrontOpenProjectionMm).toBe(600);
  expect([s.insideMm,s.traySourceMm,s.shelfRails,s.railPitchMm,s.footPitchMm,s.productMassKg,s.electricalSource]).toEqual([[440,670,476],[600,400],5,88,[736,630],125,'三相200V・9.5kW']);
  expect([s.priceExTaxYen,s.priceBasis,s.modelState]).toEqual([990000,'manufacturer-listed-tax-exclusive-reference-not-estimate','source-only-not-registered']);
  expect([s.relatedProofer.model,s.relatedProofer.nominalMm,s.relatedProofer.priceExTaxYen,s.relatedProofer.registration,s.relatedProofer.verifiedCombinationMm]).toEqual(['MBKH-5E',[900,800,1000],598000,'source-only',null]);
 });
 it.each(ids.filter(id=>MBCO5E_ORIGINS[id].assembly))('assembly %s stays unplaced without rect or numeric comparison rows',async id=>{
  const doc=await load(id),ref=doc.project.planningReference!,g=ref.gaps.find(x=>x.key==='oven-proofer-assembly')!,before=JSON.stringify(doc),old=mbco4ePlanningReference(ref,g),oldAssembly=mbco4eAssemblyPlanningReadout(ref,g,doc.project,'original-layout','level_ground');
  expect(g.rectMm).toBeUndefined();expect(g.backlogIds).toEqual(['BL-024','BL-025']);
  const r=mbco5eReservationComparison(ref,g,doc.project,'original-layout','level_ground');
  if(!r||r.state!=='source-no-assembly-frame')throw Error('no-frame assembly guard failed');
  expect(r.scope).toBe('assembly-unplaced');expect(r.originalRectMm).toBeNull();expect(r.rows).toEqual([]);
  expect([r.old4eCombinationHeightMm,r.old4eConstituentHeightSumMm,r.old4eUnresolvedDifferenceMm]).toEqual([1560,1610,50]);
  expect([r.actualCombinationMm,r.placement,r.fulfillsDemand,r.admitsFixture,r.contributesToBudget,r.physicalCertification]).toEqual([null,null,false,false,false,false]);expect(r.source5.relatedProofer.verifiedCombinationMm).toBeNull();
  expect(mbco4ePlanningReference(ref,g)).toEqual(old);expect(mbco4eAssemblyPlanningReadout(ref,g,doc.project,'original-layout','level_ground')).toEqual(oldAssembly);
  expect(JSON.stringify(doc)).toBe(before);
 });
 it.each(ids.filter(id=>!MBCO5E_ORIGINS[id].assembly))('separate BL025 proofer frame %s does not receive upper-oven comparison',async id=>{
  const doc=await load(id),r=doc.project.planningReference!,g=r.gaps.find(x=>x.key==='proofer')!;
  expect(g.rectMm).toEqual([4500,250,1000,850]);expect(g.backlogIds).toEqual(['BL-025']);expect(mbco5eReservationComparison(r,g,doc.project,'original-layout','level_ground')).toBeNull();
 });
 it.each(['bakery','bakery-mixer-line'])('stale, altered, fabricated rect or duplicate admission refused %s',async id=>{
  const doc=await load(id),ref=doc.project.planningReference!,g=ref.gaps.find(x=>x.key==='oven')!;
  const hold=(r:SamplePlanningReferenceV1,x:SamplePlanningGap,status:'original-layout'|'edited-layout'|'source-level-missing'='original-layout',level='level_ground',p:StoreProject={...doc.project,planningReference:r})=>expect(mbco5eReservationComparison(r,x,p,status,level)).toEqual({state:'hold',reason:'source-or-layout-unverified'});
  hold(ref,g,'edited-layout');hold(ref,g,'source-level-missing');hold(ref,g,'original-layout','level_other');hold(ref,g,'original-layout','level_ground',{...doc.project,id:'different'});
  hold({...ref},g,'original-layout','level_ground',doc.project);hold({...ref,origin:{...ref.origin,sourceVersion:'manifest-v1-fnv32-00000000-1'}},g);hold({...ref,origin:{...ref.origin,sourceLevelId:'level_other'}},g);
  hold({...ref,gaps:ref.gaps.filter(x=>x!==g)},g);hold({...ref,gaps:ref.gaps.map(x=>x===g?x:{...x,key:g.key})},g);hold(ref,{...g});
  const changes:SamplePlanningGap[]=[{...g,rectMm:[3150,250,1201,1200]},{...g,backlogIds:['BL-024','BL-025']},{...g,label:'オーブン'},{...g,reason:'変更'},{...g,sizeBasis:'製品寸法'},{...g,candidateReference:{label:'未確認',state:'unregistered-reference'}}];
  for(const x of changes)hold({...ref,gaps:ref.gaps.map(y=>y===g?x:y)},x);
  const a=ref.gaps.find(x=>x.key==='oven-proofer-assembly');
  if(a){const fabricated={...a,rectMm:g.rectMm!};hold({...ref,gaps:ref.gaps.map(x=>x===a?fabricated:x)},fabricated);hold(ref,a,'edited-layout');}
 });
 it.each(['ramen-quick','convenience','mini-super'])('unrelated source remains untouched %s',async id=>{
  const doc=await load(id),r=doc.project.planningReference!;
  for(const g of r.gaps)expect(mbco5eReservationComparison(r,g,doc.project,'original-layout','level_ground')).toBeNull();
 });
});
