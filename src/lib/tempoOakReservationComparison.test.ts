import {describe,expect,it} from 'vitest';
import {loadBusinessSample,BUSINESS_SAMPLE_CHOICES} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {planningReferenceStatus} from './planningReservationReference';
import {TEMPO_ORIGINS,TEMPO_STOCK,tempoOakReservationComparison} from './tempoOakReservationComparison';
import type {FloorplanDocument,SamplePlanningGap,SamplePlanningReferenceV1} from '../types';
async function load(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw Error('sample failed');return result;
}
const ids=Object.keys(TEMPO_ORIGINS) as (keyof typeof TEMPO_ORIGINS)[];
const oracle={
 apparel:{gap:[5400,500,600,600],count:1,skus:['RFTRC-60OA'],w:600,body:[0,100],closed:[0,-18],joint:0,withJoint:0,price:32890},
 cvs:{gap:[300,7750,1700,650],count:2,skus:['RFTRC-11OA','RFTRC-60OA'],w:1700,body:[0,150],closed:[0,32],joint:10,withJoint:-10,price:83380},
 cafe:{gap:[300,2600,3600,650],count:3,skus:['RFTRC-11OA','RFTRC-11OA','RFTRC-11OA'],w:3300,body:[300,150],closed:[300,32],joint:20,withJoint:280,price:151470},
 ramen:{gap:[300,3000,3300,600],count:3,skus:['RFTRC-11OA','RFTRC-11OA','RFTRC-11OA'],w:3300,body:[0,100],closed:[0,-18],joint:20,withJoint:-20,price:151470},
 bakery:{gap:[350,5200,3500,650],count:3,skus:['RFTRC-11OA','RFTRC-11OA','RFTRC-11OA'],w:3300,body:[200,150],closed:[200,32],joint:20,withJoint:180,price:151470},
};
describe('TEMPO exact source arithmetic only',()=>{
 it('19 unique currently imported alternative layout reservations, not demand quantities',()=>{
  expect(ids).toHaveLength(19);
  expect(Object.fromEntries(Object.keys(oracle).map(k=>[k,ids.filter(id=>TEMPO_ORIGINS[id].scope===k).length]))).toEqual({apparel:2,cvs:4,cafe:2,ramen:7,bakery:4});
  expect(ids.every(id=>BUSINESS_SAMPLE_CHOICES.some(s=>s.id===id))).toBe(true);
  expect(new Set(ids.map(id=>id+'/'+TEMPO_ORIGINS[id].key)).size).toBe(19);
  expect(ids).not.toContain('convenience-kz-pilot');
 });
 it.each(ids)('exact source %s',async id=>{
  const doc=await load(id),ref=doc.project.planningReference!,known=TEMPO_ORIGINS[id],gap=ref.gaps.find(g=>g.key===known.key)!,expected=oracle[known.scope],before=JSON.stringify(doc);
  expect(planningReferenceStatus(doc)).toBe('original-layout');expect(ref.origin.sourceVersion).toBe(known.version);
  expect(gap.rectMm).toEqual(expected.gap);expect(gap.backlogIds).toEqual(known.ids);expect(ref.gaps).toHaveLength(known.gaps);
  const r=tempoOakReservationComparison(ref,gap,doc.project,'original-layout','level_ground');
  expect(r?.state).toBe('source-arithmetic-only');if(!r||r.state!=='source-arithmetic-only')throw Error('not exact');
  expect(r.scope).toBe(known.scope);expect(r.skus).toEqual(expected.skus);expect(r.hypotheticalCount).toBe(expected.count);
  expect(r.bodyMm).toEqual([expected.w,500,1000]);expect(r.occupiedClosedMm).toEqual([expected.w,618,1000]);
  expect(r.bodyResidualMm).toEqual(expected.body);expect(r.occupiedClosedResidualMm).toEqual(expected.closed);
  expect(r.hypotheticalJointCount).toBe(expected.count-1);expect(r.hypotheticalJointEachMm).toBe(10);expect(r.hypotheticalJointTotalMm).toBe(expected.joint);
  expect(r.residualWidthWithHypotheticalJointMm).toBe(expected.withJoint);expect(r.separateDirectListedPriceIncTaxYen).toBe(expected.price);
  expect([r.staffDeckMm,r.upperSmalltopMm,r.priceBasis,r.visualState,r.registration]).toEqual([832,1000,'manufacturer-direct-listed-tax-included-not-estimate','HOLD','not-registered']);
  expect([r.currentPlacement,r.actualQuantity,r.actualJointMm,r.interconnection,r.physicalFit,r.fulfillsDemand,r.admitsFixture,r.contributesToBudget,r.physicalCertification]).toEqual([null,null,null,'not-assessed','not-assessed',false,false,false,false]);
  expect(JSON.stringify(doc)).toBe(before);
  for(const g of ref.gaps.filter(g=>g!==gap))expect(tempoOakReservationComparison(ref,g,doc.project,'original-layout','level_ground')).toBeNull();
 });
 it('distinct SKU and tax-inclusive price basis, exact full envelope and model state',()=>{
  expect(Object.values(TEMPO_STOCK).map(s=>[s.sku,s.bodyMm,s.occupiedClosedMm,s.staffDeckMm,s.upperSmalltopMm,s.bagShelfMm,s.priceIncTaxYen,s.visualState,s.registered])).toEqual([
   ['RFTRC-60OA',[600,500,1000],[600,618,1000],832,1000,[400,120,720],32890,'HOLD',false],
   ['RFTRC-11OA',[1100,500,1000],[1100,618,1000],832,1000,[400,120,720],50490,'HOLD',false],
  ]);
  expect(TEMPO_STOCK['RFTRC-60OA'].priceUrl).toBe('https://www.rf-y-shop.com/c/counter/high-counter/rftrc-60oa');
  expect(TEMPO_STOCK['RFTRC-11OA'].priceUrl).toBe('https://www.rf-y-shop.com/c/counter/tempo/tempo-high-counter/rftrc-11oa');
 });
 it.each(['apparel-smalltop-checkout','convenience','cafe-compact','ramen-quick','bakery'] as const)('denies changed/foreign/stale %s',async id=>{
  const doc=await load(id),ref=doc.project.planningReference!,gap=ref.gaps.find(g=>g.key===TEMPO_ORIGINS[id].key)!;
  const hold=(r:SamplePlanningReferenceV1,g:SamplePlanningGap,status:'original-layout'|'edited-layout'|'source-level-missing'='original-layout',level='level_ground',p=doc.project)=>expect(tempoOakReservationComparison(r,g,p,status,level)).toEqual({state:'hold',reason:'source-or-layout-unverified'});
  hold(ref,gap,'edited-layout');hold(ref,gap,'source-level-missing');hold(ref,gap,'original-layout','other');
  hold(ref,gap,'original-layout','level_ground',{...doc.project,id:'foreign'});hold(ref,gap,'original-layout','level_ground',{...doc.project,depth:doc.project.depth+0.001});
  hold({...ref,origin:{...ref.origin,sourceVersion:'manifest-v1-fnv32-00000000-1'}},gap);hold({...ref,origin:{...ref.origin,sourceLevelId:'other'}},gap);
  hold({...ref,gaps:[...ref.gaps,gap]},gap);hold(ref,{...gap});
  const variants:SamplePlanningGap[]=[{...gap,rectMm:[1,2,600,600]},{...gap,backlogIds:['BL-999']},{...gap,label:'仮変更'},{...gap,reason:'変更'},{...gap,sizeBasis:'変更'},{...gap,priority:'P1'},{...gap,candidateReference:{label:'別候補',state:'unregistered-reference'}}];
  for(const v of variants)hold({...ref,gaps:ref.gaps.map(g=>g===gap?v:g)},v);
 });
 it.each(['mini-super','bakery-mixer-line','bakery-mbk4-stand-trial','mini-super-sar-es90fu-island-trial'])('outside scope %s',async id=>{
  const doc=await load(id),ref=doc.project.planningReference!;
  for(const g of ref.gaps)expect(tempoOakReservationComparison(ref,g,doc.project,'original-layout','level_ground')).toBeNull();
 });
});
