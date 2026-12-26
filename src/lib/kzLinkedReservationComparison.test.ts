import {describe,expect,it} from 'vitest';
import {loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {planningReferenceStatus} from './planningReservationReference';
import {KZ_LINK_ORIGINS,KZ_LINK_STOCK,KZ_LINK_SOURCE,kzLinkedPairArithmetic,kzLinkedReservationComparison} from './kzLinkedReservationComparison';
import type {FloorplanDocument,SamplePlanningGap,SamplePlanningReferenceV1,StoreProject} from '../types';
async function load(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw Error('sample failed');return result;
}
const ids=Object.keys(KZ_LINK_ORIGINS)as(keyof typeof KZ_LINK_ORIGINS)[];
describe('KZ exact linked-component source arithmetic only, no physical assembly or endcap admission',()=>{
 it('four exact official stock rows and source scope',()=>{
  expect(Object.keys(KZ_LINK_STOCK).sort()).toEqual(['61-651-3-1','61-651-3-4','61-651-4-1','61-651-4-4']);
  expect(Object.values(KZ_LINK_STOCK).map(x=>[x.sku,x.backlogId,x.role,x.nominalMm,x.sourcePriceExTaxYen,x.standaloneSourceAllowed,x.registration])).toEqual([
   ['61-651-3-1','BL-001','body',[926,876,1200],25970,true,'existing-reference-body'],
   ['61-651-3-4','BL-002','body',[926,876,1650],27960,true,'existing-reference-body'],
   ['61-651-4-1','BL-047','linked-component',[900,876,1200],20380,false,'pending-component-not-registered'],
   ['61-651-4-4','BL-048','linked-component',[900,876,1650],21900,false,'pending-component-not-registered'],
  ]);
  for(const x of Object.values(KZ_LINK_STOCK))expect(x.sourceUrl).toBe('https://www.store-express.com/shop/g/g'+x.sku+'/');
  const s=KZ_LINK_SOURCE;
  expect([s.netPitchMm,s.stageDepthPerSideMm,s.innerWidthMm,s.innerDepthPerSideMm,s.slitCentrePitchMm]).toEqual([50,400,874,423,888]);
  expect(s.priceBasis).toBe('official-seller-listed-tax-exclusive-reference-not-estimate');
  expect([s.sourceRequiresBody,s.sourceLinkCountGuideline,s.sourceLinkCountIsOnlyGuideline]).toEqual([true,5,true]);
  expect([s.exactSkuJointDrawing,s.exactClawSlotWidthMm,s.exactSheetThicknessMm,s.actualEngagementDepthMm,s.endcapCompatibility,s.boardCompatibility,s.mixedHeightCompatibility]).toEqual(Array(7).fill(null));
  expect(s.assemblyManual).toBe('https://www.store-express.com/pdf/KZKS_assembly-instructions.pdf');
  expect(s.assemblyManualPages).toEqual([3,4]);expect(s.excludedShelf).toEqual({sku:'61-27-11-6',backlogId:'BL-049',sourceMm:[899,405,27],priorProxyInterferenceMm:6,qualification:'mount-interference-HOLD'});
 });
 it('only same-height exact pair estimates; 26mm difference is arithmetic not a physical join',()=>{
  const a=kzLinkedPairArithmetic('61-651-3-1','61-651-4-1'),b=kzLinkedPairArithmetic('61-651-3-4','61-651-4-4');
  if(!a||!b)throw Error('known pair missing');
  expect([a,b].map(x=>[x.bodySku,x.linkSku,x.heightMm,x.nominalBodyPlusLinkMm,x.nominalTwoBodiesMm,x.nominalWidthDifferenceMm,x.bodySourcePriceExTaxYen,x.linkSourcePriceExTaxYen,x.bodyPlusLinkSourcePriceSumExTaxYen,x.twoBodySourcePriceSumExTaxYen,x.sourcePriceDifferenceExTaxYen])).toEqual([
   ['61-651-3-1','61-651-4-1',1200,[1826,876,1200],[1852,876,1200],-26,25970,20380,46350,51940,-5590],
   ['61-651-3-4','61-651-4-4',1650,[1826,876,1650],[1852,876,1650],-26,27960,21900,49860,55920,-6060],
  ]);
  for(const x of[a,b]){expect(x.sourcePairScope).toBe('same-height-exact-sku-arithmetic-only');expect(Object.values(x.restrictions)).toEqual([...Array(13).fill(null),false,false,false,false]);}
 });
 it('refuses mixed heights, reversed/standalone link, other variants, board, shelf and prototype keys',()=>{
  for(const [a,b] of [['61-651-3-1','61-651-4-4'],['61-651-3-4','61-651-4-1'],['61-651-4-1','61-651-4-1'],['61-651-4-1','61-651-3-1'],['61-651-3-1','61-651-3-1'],['61-651-3-2','61-651-4-2'],['61-535-29-1','61-651-4-1'],['61-651-3-1','61-27-11-6'],['','61-651-4-1'],['__proto__','61-651-4-1'],['61-651-3-1','constructor']])expect(kzLinkedPairArithmetic(a,b)).toBeNull();
 });
 it.each(ids)('original exact no-frame source %s, endcap separate and unfulfilled',async id=>{
  const doc=await load(id),r=doc.project.planningReference!,cvs=id.startsWith('convenience'),key=cvs?'gondola':'endcap',g=r.gaps.find(x=>x.key===key)!,known=KZ_LINK_ORIGINS[id],before=JSON.stringify(doc);
  expect(planningReferenceStatus(doc)).toBe('original-layout');expect(r.origin.sourceVersion).toBe(known.version);
  expect(doc.fixtures).toHaveLength(known.fixtures);expect(r.gaps).toHaveLength(known.gaps);expect(doc.zones).toHaveLength(cvs?5:8);
  expect(g.rectMm).toBeUndefined();expect(g.backlogIds).toEqual(['BL-001','BL-002','BL-003','BL-027']);expect(g.state).toBe('unplaced-reference');
  const v=kzLinkedReservationComparison(r,g,doc.project,'original-layout','level_ground');
  if(!v||v.state!=='source-arithmetic-no-frame')throw Error('original guard failed');
  expect([v.scope,v.originalRectMm,v.endcapRequirementResolved]).toEqual([known.scope,null,false]);
  expect(v.rows).toEqual([kzLinkedPairArithmetic('61-651-3-1','61-651-4-1'),kzLinkedPairArithmetic('61-651-3-4','61-651-4-4')]);expect(Object.values(v.restrictions)).toEqual([...Array(13).fill(null),false,false,false,false]);
  for(const other of r.gaps.filter(x=>x!==g))expect(kzLinkedReservationComparison(r,other,doc.project,'original-layout','level_ground')).toBeNull();
  expect(JSON.stringify(doc)).toBe(before);
 });
 it.each(['convenience','mini-super'])('stale, altered, fabricated frame, wrong source and duplicate refused %s',async id=>{
  const doc=await load(id),r=doc.project.planningReference!,g=r.gaps.find(x=>x.key===(id==='convenience'?'gondola':'endcap'))!;
  const hold=(ref:SamplePlanningReferenceV1,gap:SamplePlanningGap,status:'original-layout'|'edited-layout'|'source-level-missing'='original-layout',level='level_ground',project:StoreProject={...doc.project,planningReference:ref})=>expect(kzLinkedReservationComparison(ref,gap,project,status,level)).toEqual({state:'hold',reason:'source-or-layout-unverified'});
  hold(r,g,'edited-layout');hold(r,g,'source-level-missing');hold(r,g,'original-layout','other');hold(r,g,'original-layout','level_ground',{...doc.project,id:'another'});
  hold({...r},g,'original-layout','level_ground',doc.project);hold({...r,origin:{...r.origin,sourceVersion:'manifest-v1-fnv32-00000000-1'}},g);hold({...r,origin:{...r.origin,sourceLevelId:'other'}},g);
  hold({...r,gaps:r.gaps.filter(x=>x!==g)},g);hold({...r,gaps:r.gaps.map(x=>x===g?x:{...x,key:g.key})},g);hold(r,{...g});
  const changes:SamplePlanningGap[]=[{...g,rectMm:[0,0,1826,876]},{...g,backlogIds:['BL-027','BL-047','BL-048']},{...g,label:'連結候補'},{...g,reason:'変更'},{...g,sizeBasis:'製品寸法'},{...g,candidateReference:{label:'未確認',state:'unregistered-reference'}}];
  for(const x of changes)hold({...r,gaps:r.gaps.map(y=>y===g?x:y)},x);
 });
 it.each(['ramen-quick','bakery','apparel'])('unrelated industry remains untouched %s',async id=>{
  const doc=await load(id),r=doc.project.planningReference!;
  for(const g of r.gaps)expect(kzLinkedReservationComparison(r,g,doc.project,'original-layout','level_ground')).toBeNull();
 });
});
