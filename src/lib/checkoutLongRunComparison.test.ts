import {describe,expect,it} from 'vitest';
import {loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {planningReferenceStatus} from './planningReservationReference';
import {CHECKOUT_LONG_ORIGINS,CHECKOUT_LONG_STOCK,checkoutLongRunComparison} from './checkoutLongRunComparison';
import type {FloorplanDocument,SamplePlanningGap,SamplePlanningReferenceV1} from '../types';
async function load(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw Error('sample failed');return result;
}
const ids=Object.keys(CHECKOUT_LONG_ORIGINS) as (keyof typeof CHECKOUT_LONG_ORIGINS)[];
const fixtureCounts:Record<(typeof ids)[number],number>={'ramen-quick':21,'ramen-bs096-width-trial':23,'ramen-fryer-extension':22,'ramen-hr120bt-cold-access-trial':22,'ramen-mihl10-reference-trial':24,'ramen-mrycl06-fixed-trial':23,'ramen-vtb20-estimated-ticket-trial':25,'bakery':8,'bakery-workline-width-variants':10,'bakery-tre-nb-width-trial':9,'bakery-nkb120-display-trial':11};
describe('long checkout SKU stock arithmetic only; no fit, assembly, product, budget or placement mutation',()=>{
 it.each(ids)('exact original uncovered long counter %s',async id=>{
  const doc=await load(id),ref=doc.project.planningReference!,gap=ref.gaps.find(g=>g.key==='counter')!,known=CHECKOUT_LONG_ORIGINS[id],ramen=known.scope==='ramen-3300';
  expect(planningReferenceStatus(doc)).toBe('original-layout');expect(ref.origin.sourceVersion).toBe(known.version);
  expect(doc.fixtures).toHaveLength(fixtureCounts[id]);expect(doc.zones).toHaveLength(ramen?5:4);expect(ref.gaps).toHaveLength(ramen?5:8);
  expect(gap.rectMm).toEqual(ramen?[300,3000,3300,600]:[350,5200,3500,650]);
  expect(gap.backlogIds).toEqual(ramen?['BL-005','BL-006']:['BL-005']);
  const before=JSON.stringify(doc),r=checkoutLongRunComparison(ref,gap,doc.project,'original-layout','level_ground');
  expect(r?.state).toBe('source-arithmetic-only');if(!r||r.state!=='source-arithmetic-only')throw Error('not exact');
  expect(r.scope).toBe(known.scope);expect(r.gapMm).toEqual(gap.rectMm);expect(r.rows).toHaveLength(7);
  expect(r.rows.map(x=>[x.sourceStockKeys.join(''),x.sumWidthMm,x.maxDepthMm,x.maxNominalOverallHeightMm,x.nominalDifferenceMm,x.hypotheticalJointCount,x.hypotheticalJointEachMm,x.hypotheticalJointTotalMm,x.widthWithHypotheticalJointsMm,x.widthDifferenceWithHypotheticalJointsMm,x.separateSourcePricesExTaxYen,x.containsSmalltop])).toEqual([
   ['ABC',3300,600,1100,ramen?[0,0]:[200,50],2,10,20,3320,ramen?-20:180,245000,true],
   ['AB',2400,600,1100,ramen?[900,0]:[1100,50],1,10,10,2410,ramen?890:1090,173000,true],
   ['ABB',3600,600,1100,ramen?[-300,0]:[-100,50],2,10,20,3620,ramen?-320:-120,253000,true],
   ['BBC',3300,600,900,ramen?[0,0]:[200,50],2,10,20,3320,ramen?-20:180,232000,false],
   ['AAC',3300,600,1100,ramen?[0,0]:[200,50],2,10,20,3320,ramen?-20:180,258000,true],
   ['ABD',3000,600,1100,ramen?[300,0]:[500,50],2,10,20,3020,ramen?280:480,240200,true],
   ['ECF',3300,600,1100,ramen?[0,0]:[200,50],2,10,20,3320,ramen?-20:180,272200,true],
  ]);
  expect(r.actualRequirements).toEqual({continuousWorktop:null,jointClearanceMm:null,frontWorkingSpace:null,endAllowanceMm:null,installation:null});
  expect(r.flatBModelNominalHeightDifferenceMm).toBe(10);
  expect([r.fulfillsDemand,r.admitsFixture,r.contributesToBudget,r.physicalCertification]).toEqual([false,false,false,false]);
  for(const row of r.rows)expect([row.physicalFit,row.interconnection,row.placement,row.fulfillsDemand,row.admitsFixture,row.contributesToBudget]).toEqual(['not-assessed','not-assessed',null,false,false,false]);
  expect(r.source.priceBasis).toBe('manufacturer-listed-tax-exclusive-reference-not-estimate');
  expect(JSON.stringify(doc)).toBe(before);
 });
 it('distinct nominal/registered H, new stock only source and no invented widths/normalized substitute',()=>{
  const s=CHECKOUT_LONG_STOCK;
  expect(Object.values(s).map(x=>[x.key,x.sku,x.finish,x.productType,x.nominalMm,x.sourcePriceExTaxYen,x.modelState])).toEqual([
   ['A','61-830-18-1','white','smalltop-open',[1200,600,1100],93000,'registered-reference'],
   ['B','61-838-6-1','black','flat-open',[1200,600,900],80000,'registered-reference'],
   ['C','61-838-5-1','black','flat-open',[900,600,900],72000,'raw-visual-hold'],
   ['D','61-830-26-2','white','flat-stand',[600,600,900],67200,'raw-visual-hold'],
   ['E','61-838-12-1','black','smalltop-open',[1800,600,1100],133000,'source-only'],
   ['F','61-830-26-11','black','flat-stand',[600,600,900],67200,'source-only'],
  ]);
  expect(Object.values(s).map(x=>x.visualState)).toEqual(['reference-restrictions','HOLD','HOLD','HOLD','not-modelled','not-modelled']);
  expect(s.A.sourceWorktopHeightMm).toBe(900);expect(s.A.sourceSmalltopDepthMm).toBe(200);expect(s.A.modelReferenceMm).toEqual([1200,600,1100]);
  expect(s.B.nominalMm[2]).toBe(900);expect(s.B.modelReferenceMm?.[2]).toBe(910);expect(s.E.sourceWorktopHeightMm).toBeNull();
  expect(s.E.modelReferenceMm).toBeNull();expect(s.F.modelReferenceMm).toBeNull();expect(s.C.modelReferenceMm).toEqual([900,600,900]);
  expect(s.C.sourceRawNearSha256).toBe('a37bb5aff39b5695f2dcc9626f99ef96710a357823700fe83c203d12eb953588');
  expect(Object.values(s).some(x=>x.productType==='smalltop-open'&&x.nominalMm[0]===900)).toBe(false);
  expect(Object.values(s).some(x=>x.productType==='flat-open'&&x.nominalMm[0]===1800)).toBe(false);
 });
 it('reject edited, foreign, duplicate/missing source gap, altered exact rect/labels/IDs/price-context source',async()=>{
  for(const id of ['ramen-quick','bakery'] as const){
   const doc=await load(id),ref=doc.project.planningReference!,gap=ref.gaps.find(g=>g.key==='counter')!;
   const hold=(r:SamplePlanningReferenceV1,g:SamplePlanningGap,status:'original-layout'|'edited-layout'|'source-level-missing'='original-layout',level='level_ground',project=doc.project)=>expect(checkoutLongRunComparison(r,g,project,status,level)).toEqual({state:'hold',reason:'source-or-layout-unverified'});
   hold(ref,gap,'edited-layout');hold(ref,gap,'source-level-missing');hold(ref,gap,'original-layout','level_other');hold(ref,gap,'original-layout','level_ground',{...doc.project,id:'project-foreign'});
   hold({...ref,origin:{...ref.origin,sourceVersion:'manifest-v1-fnv32-00000000-1'}},gap);
   hold({...ref,origin:{...ref.origin,sourceLevelId:'level_other'}},gap);
   hold({...ref,gaps:ref.gaps.filter(g=>g!==gap)},gap);
   hold({...ref,gaps:ref.gaps.map(g=>g.key==='counter'?g:{...g,key:'counter'})},gap);
   hold(ref,{...gap});
   const changes:SamplePlanningGap[]=[{...gap,rectMm:[300,3000,3301,600]},{...gap,backlogIds:id==='bakery'?['BL-005','BL-006']:['BL-006','BL-005']},{...gap,label:'カウンター'},{...gap,priority:'P1'},{...gap,candidateReference:{label:'未確認',state:'unregistered-reference'}}];
   for(const g of changes)hold({...ref,gaps:ref.gaps.map(x=>x===gap?g:x)},g);
   const other=ref.gaps.find(g=>g.key!=='counter')!;
   expect(checkoutLongRunComparison(ref,other,doc.project,'original-layout','level_ground')).toBeNull();
  }
 });
 it.each(['convenience','cafe-compact','bakery-mixer-line','apparel-cutaway-checkout','mini-super'])('does not displace existing comparison scope %s',async id=>{
  const doc=await load(id),ref=doc.project.planningReference!;
  for(const g of ref.gaps)expect(checkoutLongRunComparison(ref,g,doc.project,'original-layout','level_ground')).toBeNull();
 });
});
