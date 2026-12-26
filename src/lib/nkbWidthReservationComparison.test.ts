import {describe,expect,it} from 'vitest';
import {loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {planningReferenceStatus} from './planningReservationReference';
import {NKB120_DRAWING} from './nkb120DrawingReference';
import {nkb120Nominal} from './fixturePlacement';
import {NKB_WIDTH_ORIGINS,NKB_WIDTH_SOURCE,nkbWidthReservationComparison} from './nkbWidthReservationComparison';
import type {FloorplanDocument,SamplePlanningGap,SamplePlanningReferenceV1,StoreProject} from '../types';
async function load(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw Error('sample failed');return result;
}
const ids=Object.keys(NKB_WIDTH_ORIGINS)as(keyof typeof NKB_WIDTH_ORIGINS)[];
describe('BL028 NKB named stock widths, only source arithmetic',()=>{
 it.each(ids)('two original distinct frames in %s; fixture and document unmodified',async id=>{
  const doc=await load(id),r=doc.project.planningReference!,before=JSON.stringify(doc);
  expect(planningReferenceStatus(doc)).toBe('original-layout');
  expect(doc.fixtures).toHaveLength(NKB_WIDTH_ORIGINS[id].fixtures);expect(r.gaps).toHaveLength(NKB_WIDTH_ORIGINS[id].gaps);
  for(const [i,k]of ['bread1','bread2'].entries()){
   const g=r.gaps.find(x=>x.key===k)!;expect(g.rectMm).toEqual([350,6500+i*2200,1400,650]);expect(g.state).toBe('unplaced-reference');
   const x=nkbWidthReservationComparison(r,g,doc.project,'original-layout','level_ground');if(!x||x.state!=='source-arithmetic-only')throw Error('exact source scope failed');
   expect(x.originalRectMm).toEqual(g.rectMm);expect(x.rows.map(v=>[v.model,v.nominalMm,v.sourceSlidingDoors,v.nominalResidualMm,v.widthVsNkb120Mm,v.state])).toEqual([
    ['NKB-90',[900,600,1500],2,[500,50],-300,'source-only-not-registered'],
    ['NKB-120',[1200,600,1500],2,[200,50],0,'existing-registered-static-reference'],
    ['NKB-150',[1500,600,1500],4,[-100,50],300,'source-only-not-registered'],
   ]);
   expect(x.rows.map(v=>v.nominalWidthComparison)).toEqual(['within-frame-width-arithmetic-only','within-frame-width-arithmetic-only','exceeds-frame-width']);
   expect(x.rows.every(v=>v.placement===null&&v.price===null&&v.physicalFit==='not-assessed')).toBe(true);
   expect(Object.values(x.actualRequirements)).toEqual(Array(9).fill(null));
   expect([x.placement,x.fulfillsDemand,x.admitsFixture,x.contributesToBudget,x.physicalCertification]).toEqual([null,false,false,false,false]);
   expect(x.source).toBe(NKB_WIDTH_SOURCE);
  }
  const oldNkb=doc.fixtures.filter(f=>f.model==='NKB-120');
  expect(oldNkb).toHaveLength(id==='bakery-nkb120-display-trial'?2:0);
  expect(oldNkb.every(nkb120Nominal)).toBe(true);expect(doc.fixtures.some(f=>f.model==='NKB-90'||f.model==='NKB-150')).toBe(false);
  expect(JSON.stringify(doc)).toBe(before);
 });
 it('source variables and original exact registered identity separate; related roll-in excluded',()=>{
  expect(NKB_WIDTH_SOURCE.url).toBe(NKB120_DRAWING.source);
  expect(NKB120_DRAWING).toMatchObject({id:'aichi-display-nkb120-back-open-box-shelf-reference',model:'NKB-120',width:1200,depth:600,height:1500,sha:'a5844ca1e882d5d2708710f1dfa8aeb12e9d6836f7288e1a03933b9cd8ef622a'});
  expect([NKB_WIDTH_SOURCE.sourceCounterFlMm,NKB_WIDTH_SOURCE.sourceTrayCount,NKB_WIDTH_SOURCE.sourceTrayDepthMm,NKB_WIDTH_SOURCE.sourceTrayLipHeightMm,NKB_WIDTH_SOURCE.sourceTrayAdjustPitchMm,NKB_WIDTH_SOURCE.sourceTierLoadKg,NKB_WIDTH_SOURCE.sourceCasters,NKB_WIDTH_SOURCE.price]).toEqual([600,2,320,30,25,30,true,null]);
  expect(NKB_WIDTH_SOURCE.excludesRelatedFamily).toContain('NKB-R');
  expect(Object.isFrozen(NKB_WIDTH_SOURCE.variants)).toBe(true);
 });
 it.each(['bakery','bakery-nkb120-display-trial'])('reject stale, detached, altered and duplicate frame %s',async id=>{
  const doc=await load(id),r=doc.project.planningReference!,g=r.gaps.find(x=>x.key==='bread1')!,g2=r.gaps.find(x=>x.key==='bread2')!;
  const hold=(rr:SamplePlanningReferenceV1,gg:SamplePlanningGap,status:'original-layout'|'edited-layout'|'source-level-missing'='original-layout',level='level_ground',project:StoreProject={...doc.project,planningReference:rr})=>expect(nkbWidthReservationComparison(rr,gg,project,status,level)).toEqual({state:'hold',reason:'source-or-layout-unverified'});
  hold(r,g,'edited-layout');hold(r,g,'source-level-missing');hold(r,g,'original-layout','other');hold(r,g,'original-layout','level_ground',{...doc.project,id:'different'});
  hold({...r},g,'original-layout','level_ground',doc.project);hold(r,{...g});hold({...r,origin:{...r.origin,sourceVersion:'manifest-v1-fnv32-00000000-0'}},g);
  for(const newGap of [{...g,rectMm:[350,6500,1401,650]as const},{...g,label:'別陳列台'},{...g,priority:'P1'as const},{...g,backlogIds:['BL-028','BL-029']},{...g,sizeBasis:'製品寸法'},{...g,candidateReference:{label:'未確認',state:'unregistered-reference'as const}}]){
   const ng=newGap as SamplePlanningGap;hold({...r,gaps:r.gaps.map(v=>v===g?ng:v)},ng);
  }
  hold({...r,gaps:r.gaps.map(v=>v===g2?{...g2,rectMm:[350,8700,1400,651]}:v)},g);
  hold({...r,gaps:r.gaps.map(v=>v===g2?{...g}:v)},g);
  expect(nkbWidthReservationComparison(r,r.gaps.find(x=>x.key==='oven')!,doc.project,'original-layout','level_ground')).toBeNull();
 });
 it.each(['convenience','mini-super','ramen-quick'])('no unrelated source %s',async id=>{
  const doc=await load(id),r=doc.project.planningReference!;for(const g of r.gaps)expect(nkbWidthReservationComparison(r,g,doc.project,'original-layout','level_ground')).toBeNull();
 });
});
