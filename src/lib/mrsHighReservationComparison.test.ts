import {describe,expect,it} from 'vitest';
import {loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {planningReferenceStatus} from './planningReservationReference';
import {MRS_HIGH_ORIGINS,MRS_HIGH_SOURCE,MRS_HIGH_STOCK,mrsHighReservationComparison} from './mrsHighReservationComparison';
import type {FloorplanDocument,SamplePlanningGap,SamplePlanningReferenceV1,StoreProject} from '../types';
async function load(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw Error('sample failed');return result;
}
const ids=Object.keys(MRS_HIGH_ORIGINS)as(keyof typeof MRS_HIGH_ORIGINS)[];
describe('BL040 high MRS source-only comparative arithmetic, no actual fit or registration',()=>{
 it.each(ids)('matches exact original freezer reservation %s',async id=>{
  const doc=await load(id),ref=doc.project.planningReference!,cvs=id.startsWith('convenience'),key=cvs?'freezer':'frozen',gap=ref.gaps.find(g=>g.key===key)!,known=MRS_HIGH_ORIGINS[id];
  expect(planningReferenceStatus(doc)).toBe('original-layout');expect(ref.origin.sourceVersion).toBe(known.version);
  expect(doc.fixtures).toHaveLength(known.fixtures);expect(doc.zones).toHaveLength(cvs?5:8);expect(ref.gaps).toHaveLength(known.gaps);
  expect(gap.rectMm).toEqual(cvs?[10900,2550,850,3400]:[13800,4050,3800,1000]);expect(gap.backlogIds).toEqual(['BL-040']);expect(gap.state).toBe('unplaced-reference');expect(gap.candidateReference).toBeUndefined();
  const original=JSON.stringify(doc),r=mrsHighReservationComparison(ref,gap,doc.project,'original-layout','level_ground');
  if(!r||r.state!=='source-arithmetic-only')throw Error('source match failed');
  expect(r.originalRectMm).toEqual(gap.rectMm);expect(r.scope).toBe(known.scope);expect(r.comparisonRunDepthMm).toEqual(cvs?[3400,850]:[3800,1000]);expect(r.comparisonOrientation).toBe(cvs?'rotated-axis-arithmetic-only':'original-axis-arithmetic-only');
  expect(r.rows).toHaveLength(4);
  expect(r.rows.map(x=>[x.keys.join('+'),x.sumWidthMm,x.nominalWidthDepthDifferenceMm,x.closedWidthDepthDifferenceMm,x.hypotheticalBetweenCabinetCount,x.hypotheticalTotalMm,x.hypotheticalWidthDifferenceMm,x.illustratedOpenDepthDifferenceMm,x.separateSourcePricesExTaxYen])).toEqual(cvs?[
   ['180+120',3000,[400,200],[400,106.5],1,20,380,-412,4069000],['060',600,[2800,200],[2800,106.5],0,0,2800,-412,1044000],['120',1200,[2200,200],[2200,106.5],0,0,2200,-412,1755000],['180',1800,[1600,200],[1600,106.5],0,0,1600,-412,2314000],
  ]:[
   ['180+180',3600,[200,350],[200,256.5],1,20,180,-262,4628000],['060',600,[3200,350],[3200,256.5],0,0,3200,-262,1044000],['120',1200,[2600,350],[2600,256.5],0,0,2600,-262,1755000],['180',1800,[2000,350],[2000,256.5],0,0,2000,-262,2314000],
  ]);
  for(const row of r.rows){expect([row.maxNominalDepthMm,row.maxClosedDrawingDepthMm,row.maxNominalHeightMm]).toEqual([650,743.5,1900]);expect([row.placement,row.actualFit,row.actualDoorSweep,row.fulfillsDemand,row.admitsFixture,row.contributesToBudget]).toEqual([null,'not-assessed','not-assessed',false,false,false]);}
  expect(Object.values(r.actualRequirements)).toEqual(Array(8).fill(null));expect([r.fulfillsDemand,r.admitsFixture,r.contributesToBudget,r.physicalCertification]).toEqual([false,false,false,false]);expect(JSON.stringify(doc)).toBe(original);
  for(const other of ref.gaps.filter(g=>g.key!==key))expect(mrsHighReservationComparison(ref,other,doc.project,'original-layout','level_ground')).toBeNull();
 });
 it('exact three independently sourced SKUs, closed/open/source-price distinct, lower registered -15 is not substituted',()=>{
  expect(Object.keys(MRS_HIGH_STOCK).sort()).toEqual(['060','120','180']);
  expect((['060','120','180'] as const).map(k=>MRS_HIGH_STOCK[k]).map(s=>[s.key,s.sku,s.nominalMm,s.closedDrawingMm,s.innerDrawingMm,s.catalogCapacityL,s.doorCount,s.shelfCount,s.sourcePriceExTaxYen,s.modelState,s.visualState,s.registered])).toEqual([
   ['060','MRS-060FWSR2',[600,650,1900],[600,743.5,1900],[500,525,1382],276,1,6,1044000,'source-only','not-modelled',false],
   ['120','MRS-120FWTR2',[1200,650,1900],[1200,743.5,1900],[1100,525,1382],616,2,12,1755000,'raw-visual-hold','HOLD',false],
   ['180','MRS-180FWTR2',[1800,650,1900],[1800,743.5,1900],[1700,525,1382],955,3,18,2314000,'raw-visual-hold','HOLD',false],
  ]);
  expect(MRS_HIGH_SOURCE.closedDrawingDepthMm).toBe(600+50+93.5);
  expect(MRS_HIGH_SOURCE.nominalDepthMm).toBe(650);
  expect([MRS_HIGH_SOURCE.illustratedOpenRightDoorDepthMm,MRS_HIGH_SOURCE.illustratedOpenSideProjectionMm,MRS_HIGH_SOURCE.illustratedOpenAngleDeg]).toEqual([1262,227,110]);
  expect(MRS_HIGH_SOURCE.adjustableHeightRangeMm).toEqual([1895,1910]);expect(MRS_HIGH_SOURCE.supplyCableLengthMm).toBe(3000);expect(MRS_HIGH_SOURCE.flexibleCableNotInClosedEnvelope).toBe(true);
  expect(MRS_HIGH_SOURCE.relatedRegisteredLowModel).toEqual({sku:'MRS-060FWSR2-15',closedReferenceMm:[602,743.5,1500],substitution:'not-assessed'});
  expect(MRS_HIGH_SOURCE.priceBasis).toBe('manufacturer-listed-tax-exclusive-reference-not-estimate');
  expect([MRS_HIGH_SOURCE.model180RawScope,MRS_HIGH_SOURCE.model180WholeVisual]).toEqual(['raw-geometry-pass-only','HOLD']);
  const p=MRS_HIGH_SOURCE.model120Proof;
  expect([p.revision,p.rawScope,p.localGrilleVisual,p.wholeVisual,p.nativeOldBaseline,p.nativeCandidate,p.registered]).toEqual(['0.1.2','raw-geometry-pass-only','front-oblique-local-pass','HOLD','v0.1.0-resource-hold','not-attempted',false]);
  expect([p.rawArchiveBlob,p.nearSha256,p.frontLocalProofBlob,p.obliqueLocalProofBlob,p.oldHandleWholeHoldBlob,p.oldNativeHoldBlob]).toEqual(['2f02d5f357a102428c6209084e3a5f89e54e83aa','8a834e932726e158c498090cd5f57c2cbd05d0f9bed6a211a0a8f9b3ca7fe2e0','bb89821bab3ea3f805e9109a2394aeb948fa658f','43315229d3b44d33055f1fde609b41326f464204','5e36497e4c6fe62e68759da3f625c740ac237267','5a2bd7581fd66ad33da1ffb83c0bba1d160637c9']);
  expect(p.associatedPhotoScope).toBe('R1-filename-associated-with-R2-page-not-confirmed-exact-R2');
  for(const s of Object.values(MRS_HIGH_STOCK))expect(s.drawingUrl).toBe('https://www.galilei.co.jp/Files/siyozu/'+s.sku+'.pdf');
 });
 it.each(['convenience','mini-super'])('fail closed for wrong, stale, edited, detached, duplicate and altered original %s',async id=>{
  const doc=await load(id),ref=doc.project.planningReference!,gap=ref.gaps.find(g=>g.key===(id==='convenience'?'freezer':'frozen'))!;
  const hold=(r:SamplePlanningReferenceV1,g:SamplePlanningGap,status:'original-layout'|'edited-layout'|'source-level-missing'='original-layout',level='level_ground',p:StoreProject={...doc.project,planningReference:r})=>expect(mrsHighReservationComparison(r,g,p,status,level)).toEqual({state:'hold',reason:'source-or-layout-unverified'});
  hold(ref,gap,'edited-layout');hold(ref,gap,'source-level-missing');hold(ref,gap,'original-layout','level_other');hold(ref,gap,'original-layout','level_ground',{...doc.project,id:'different'});hold({...ref},gap,'original-layout','level_ground',doc.project);
  hold({...ref,origin:{...ref.origin,sourceVersion:'manifest-v1-fnv32-00000000-1'}},gap);hold({...ref,origin:{...ref.origin,sourceLevelId:'level_other'}},gap);
  hold({...ref,gaps:ref.gaps.filter(g=>g!==gap)},gap);hold({...ref,gaps:ref.gaps.map(g=>g===gap?g:{...g,key:gap.key})},gap);hold(ref,{...gap});
  const changes:SamplePlanningGap[]=[{...gap,rectMm:[0,0,1,1]},{...gap,backlogIds:['BL-054']},{...gap,label:'冷蔵'},{...gap,priority:'P0'},{...gap,reason:'変更'},{...gap,sizeBasis:'製品寸法'},{...gap,candidateReference:{label:'未確認',state:'unregistered-reference'}}];
  for(const g of changes)hold({...ref,gaps:ref.gaps.map(x=>x===gap?g:x)},g);
 });
 it.each(['ramen-quick','bakery','cafe-compact','apparel'])('unrelated scope not offered %s',async id=>{
  const doc=await load(id),r=doc.project.planningReference!;
  for(const g of r.gaps)expect(mrsHighReservationComparison(r,g,doc.project,'original-layout','level_ground')).toBeNull();
 });
});
