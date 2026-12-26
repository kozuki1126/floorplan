import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from '../lib/businessSampleDocument';
import {parseDocument} from '../lib/storage';
import {planningReferenceStatus} from '../lib/planningReservationReference';
import {checkoutReservationComparison,CHECKOUT_COMPARISON_SOURCES as S} from '../lib/checkoutReservationComparison';
import {PlanningReservationPanel} from './PlanningReservationReference';
import {fixturesCsvBlob} from '../lib/exporters';
import {fixtureSpecificationAuditCsvBlob} from '../lib/fixtureSpecificationAudit';
import {summarizeManufacturerReferenceBudget} from '../lib/manufacturerReferenceBudget';
import {BUSINESS_SAMPLE_CHOICES} from '../lib/businessSampleLibrary';
import linked from '../../assets/samples/business-samples-linked.json?raw';
import cold from '../../assets/samples/convenience-open-chilled-trial.json?raw';
import board from '../../assets/samples/convenience-board-gondola-trial.json?raw';
import freezer from '../../assets/samples/convenience-mrs060-closed-freezer-trial.json?raw';
import cafe from '../../assets/samples/cafe-espresso-extension.json?raw';
import legacyKz from '../../assets/samples/convenience-kz-pilot.json?raw';
const ls=JSON.parse(linked).scenes as BusinessSampleManifest[];
const cvs=[ls.find(s=>s.id==='convenience')!,...([cold,board,freezer].map(s=>JSON.parse(s) as BusinessSampleManifest))];
const cafes=[ls.find(s=>s.id==='cafe-compact')!,JSON.parse(cafe) as BusinessSampleManifest];
const docFor=(s:BusinessSampleManifest)=>parseDocument(JSON.stringify(buildBusinessSampleDocument(s).document))!;
const noop=()=>{};
const panel=(d:ReturnType<typeof docFor>,key:string,status=planningReferenceStatus(d)!,level='level_ground')=>renderToStaticMarkup(<PlanningReservationPanel reference={d.project.planningReference!} status={status} project={d.project} activeLevelId={level} visible selectedKey={key} onToggle={noop} onSelect={noop}/>);
describe('source-only checkout comparison',()=>{
 it('four currently imported CVS, same closed envelope, no normal data/CSV/price mutation',async()=>{
  for(const s of cvs){
   const d=docFor(s),r=d.project.planningReference!,g=r.gaps.find(g=>g.key==='cash')!,before=JSON.stringify(d),csv=await fixturesCsvBlob(d).text(),spec=await fixtureSpecificationAuditCsvBlob(d).text(),budget=summarizeManufacturerReferenceBudget(d.fixtures,d.levels.map(l=>l.id));
   expect(BUSINESS_SAMPLE_CHOICES.some(x=>x.id===s.id)).toBe(true);expect(planningReferenceStatus(d)).toBe('original-layout');
   const a=checkoutReservationComparison(r,g,d.project,'original-layout','level_ground')!;
   expect(a).toMatchObject({state:'source-arithmetic-only',scope:'cvs',reservationMm:[300,7750,1700,650],singleUnitResidualMm:[500,50],threeUnitResidualMm:null,unadopted600WidthShortfallMm:100,modelHeightDifferenceMm:10,oneSmalltopPriceExTaxYen:93000,oneFlatPriceExTaxYen:80000,onePriceDeltaYen:13000,position:null,physicalCertification:false,fulfillsDemand:false,admitsFixture:false,contributesToBudget:false});
   const html=panel(d,'cash');for(const text of ['余幅500／残奥行50 mm','¥93,000','¥80,000','モデル H910 mm（+10）','幅100 mm不足','未配置・未充足','予算加算なし','メーカー公式商品ページ'])expect(html).toContain(text);
   expect(html).not.toContain('20 mm不足');expect(await fixturesCsvBlob(d).text()).toBe(csv);expect(await fixtureSpecificationAuditCsvBlob(d).text()).toBe(spec);expect(summarizeManufacturerReferenceBudget(d.fixtures,d.levels.map(l=>l.id))).toEqual(budget);expect(JSON.stringify(d)).toBe(before);
  }
 });
 it('two original cafés, 3×1200 arithmetic only, 20 shortfall after arbitrary two 10mm spaces',async()=>{
  for(const s of cafes){
   const d=docFor(s),r=d.project.planningReference!,g=r.gaps.find(g=>g.key==='counter')!,before=JSON.stringify(d),budget=summarizeManufacturerReferenceBudget(d.fixtures,d.levels.map(l=>l.id));
   expect(BUSINESS_SAMPLE_CHOICES.some(x=>x.id===s.id)).toBe(true);const a=checkoutReservationComparison(r,g,d.project,'original-layout','level_ground')!;
   expect(a).toMatchObject({state:'source-arithmetic-only',scope:'cafe',singleUnitResidualMm:[2400,50],threeUnitResidualMm:[0,50],hypotheticalJointGapMm:10,hypotheticalJointWidthShortfallMm:20,cafeMixedPriceExTaxYen:253000,cafeFlatOnlyPriceExTaxYen:240000,cafeSmalltopOnlyPriceExTaxYen:279000,unadopted600WidthShortfallMm:null,position:null,fulfillsDemand:false});
   const html=panel(d,'counter');for(const text of ['余幅0／残奥行50 mm','20 mm不足','¥253,000','¥240,000','¥279,000','任意の算術仮定','排他的な案','未配置・未充足'])expect(html).toContain(text);
   expect(JSON.stringify(d)).toBe(before);expect(summarizeManufacturerReferenceBudget(d.fixtures,d.levels.map(l=>l.id))).toEqual(budget);
  }
 });
 it('exact source/version/key/bounds/identity/level and original geometry only; otherwise hold or unrelated hidden',()=>{
  const d=docFor(cvs[0]),r=d.project.planningReference!,g=r.gaps.find(g=>g.key==='cash')!;
  const hold={state:'hold',reason:'source-or-layout-unverified'};
  for(const [status,level]of [['edited-layout','level_ground'],['source-level-missing','level_ground'],['original-layout','other']] as const){
   expect(checkoutReservationComparison(r,g,d.project,status,level)).toEqual(hold);const html=panel(d,'cash',status,level);expect(html).toContain('原本照合HOLD');expect(html).not.toContain('余幅500');expect(html).not.toContain('¥93,000');
  }
  expect(checkoutReservationComparison({...r,origin:{...r.origin,sourceVersion:'manifest-v1-fnv32-00000000-1'}},g,d.project,'original-layout','level_ground')).toEqual(hold);
  expect(checkoutReservationComparison(r,{...g},d.project,'original-layout','level_ground')).toEqual(hold);
  expect(checkoutReservationComparison(r,g,{...d.project,id:'foreign'},'original-layout','level_ground')).toEqual(hold);
  const wrongGap={...g,rectMm:[300,7750,1701,650] as const};expect(checkoutReservationComparison({...r,gaps:r.gaps.map(x=>x===g?wrongGap:x)},wrongGap,d.project,'original-layout','level_ground')).toEqual(hold);
  const wrongIds={...g,backlogIds:['BL-005']};expect(checkoutReservationComparison({...r,gaps:r.gaps.map(x=>x===g?wrongIds:x)},wrongIds,d.project,'original-layout','level_ground')).toEqual(hold);
  const edited=structuredClone(d);edited.fixtures[0].x+=.01;expect(planningReferenceStatus(edited)).toBe('edited-layout');
  expect(checkoutReservationComparison(r,g,edited.project,planningReferenceStatus(edited)!,'level_ground')).toEqual(hold);
  expect(checkoutReservationComparison(r,r.gaps.find(x=>x.key==='chilled')!,d.project,'original-layout','level_ground')).toBeNull();expect(panel(d,'chilled')).not.toContain('既製カウンター比較');
 });
 it('unimported KZ pilot not counted, other scenarios not offered, no new registry/counts/price records',()=>{
  expect(BUSINESS_SAMPLE_CHOICES).toHaveLength(27);
  // Preserve the original 26 scenario identities in order; SAR is a distinct non-checkout trial.
  expect(BUSINESS_SAMPLE_CHOICES.slice(0,26).map(s=>s.id)).toEqual([
   'cafe-compact', 'ramen-quick', 'bakery', 'convenience',
   'apparel', 'mini-super', 'cafe-espresso', 'bakery-workline-width-variants',
   'bakery-equipment-line', 'bakery-mixer-line', 'ramen-fryer-extension', 'apparel-smalltop-checkout',
   'ramen-bs096-width-trial', 'convenience-open-chilled-trial', 'convenience-board-gondola-trial', 'bakery-tre-nb-width-trial',
   'ramen-hr120bt-cold-access-trial', 'ramen-mrycl06-fixed-trial', 'bakery-mbk4-stand-trial', 'ramen-mihl10-reference-trial',
   'convenience-mrs060-closed-freezer-trial', 'mini-super-mpr3-receiving-trial', 'ramen-vtb20-estimated-ticket-trial', 'bakery-nkb120-display-trial',
   'apparel-cutaway-checkout', 'mini-super-rcs612n-bagging-trial',
  ]);
  expect(BUSINESS_SAMPLE_CHOICES[26]).toMatchObject({id:'mini-super-sar-es90fu-island-trial',fixtureCount:65,gapCount:9});
  expect(BUSINESS_SAMPLE_CHOICES.some(s=>s.id==='convenience-kz-pilot')).toBe(false);
  const d=docFor(cvs[0]),r=d.project.planningReference!,g=r.gaps.find(g=>g.key==='cash')!,unimported=JSON.parse(legacyKz) as BusinessSampleManifest;expect(unimported.id).toBe('convenience-kz-pilot');
  expect(checkoutReservationComparison({...r,origin:{...r.origin,sampleId:unimported.id}},g,d.project,'original-layout','level_ground')).toBeNull();
  expect(S.smalltop.referenceMm).toEqual([1200,600,1100]);expect(S.flat.nominalMm).toEqual([1200,600,900]);expect(S.flat.referenceMm).toEqual([1200,600,910]);
 });
});
