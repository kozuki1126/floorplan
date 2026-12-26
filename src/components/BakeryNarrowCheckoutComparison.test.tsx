import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from '../lib/businessSampleDocument';
import {parseDocument} from '../lib/storage';
import {planningReferenceStatus} from '../lib/planningReservationReference';
import {bakeryNarrowCheckoutComparison,BAKERY_NARROW_CHECKOUT_SOURCE as S} from '../lib/bakeryNarrowCheckoutComparison';
import {checkoutReservationComparison} from '../lib/checkoutReservationComparison';
import {PlanningReservationPanel} from './PlanningReservationReference';
import {fixturesCsvBlob} from '../lib/exporters';
import {fixtureSpecificationAuditCsvBlob} from '../lib/fixtureSpecificationAudit';
import {summarizeManufacturerReferenceBudget} from '../lib/manufacturerReferenceBudget';
import {BUSINESS_SAMPLE_CHOICES} from '../lib/businessSampleLibrary';
import mixer from '../../assets/samples/bakery-mixer-line.json?raw';
import mbk from '../../assets/samples/bakery-mbk4-stand-trial.json?raw';
import equipment from '../../assets/samples/bakery-equipment-line.json?raw';
import other from '../../assets/samples/business-samples-linked.json?raw';
const samples=[mixer,mbk,equipment].map(s=>JSON.parse(s) as BusinessSampleManifest);
const docFor=(s:BusinessSampleManifest)=>parseDocument(JSON.stringify(buildBusinessSampleDocument(s).document))!;
const noop=()=>{};
const panel=(d:ReturnType<typeof docFor>,key:string,status=planningReferenceStatus(d)!,level='level_ground')=>renderToStaticMarkup(<PlanningReservationPanel reference={d.project.planningReference!} status={status} project={d.project} activeLevelId={level} visible selectedKey={key} onToggle={noop} onSelect={noop}/>);
describe('black W900 source-only reference (not registered)',()=>{
 it('original three bakery gaps display identical arithmetic and no normal geometry/CSV/price writes',async()=>{
  for(const [s,n,gapn] of samples.map((s,i)=>[s,[14,15,13][i],[7,7,8][i]] as const)){
   const d=docFor(s),r=d.project.planningReference!,g=r.gaps.find(g=>g.key==='counter')!,before=JSON.stringify(d),csv=await fixturesCsvBlob(d).text(),spec=await fixtureSpecificationAuditCsvBlob(d).text(),budget=summarizeManufacturerReferenceBudget(d.fixtures,d.levels.map(l=>l.id));
   expect(r.origin.sourceVersion).toBe(({ 'bakery-mixer-line':'manifest-v1-fnv32-742880af-5929','bakery-mbk4-stand-trial':'manifest-v1-fnv32-7e559eb5-6608','bakery-equipment-line':'manifest-v1-fnv32-fc568d88-5606' } as Record<string,string>)[s.id]);
   expect(d.fixtures).toHaveLength(n);expect(r.gaps).toHaveLength(gapn);expect(BUSINESS_SAMPLE_CHOICES.some(x=>x.id===s.id)).toBe(true);
   expect(d.fixtures.filter(f=>f.assetPresetId==='storeexpress-61-838-6-1-black-flat-open-h910-reference')).toHaveLength(2);
   expect(bakeryNarrowCheckoutComparison(r,g,d.project,planningReferenceStatus(d)!,'level_ground')).toMatchObject({state:'source-arithmetic-only',gapMm:[2850,5200,1000,650],residualMm:[100,50],registeredWidthShortfallMm:200,hypotheticalIntervalMm:10,hypotheticalRemainingWidthMm:90,nominalHeightDeltaMm:0,sourceModelHeightDeltaMm:-10,candidatePriceExTaxYen:72000,priceDifferenceYen:-8000,visual:'HOLD',adoption:'not-registered',position:null,fulfillsDemand:false,physicalCertification:false,contributesToBudget:false,admitsFixture:false});
   expect(checkoutReservationComparison(r,g,d.project,'original-layout','level_ground')).toBeNull();
   const html=panel(d,'counter');for(const text of ['販売カウンター残幅比較','W900 D600 H900','余幅100／残奥行50 mm','参考 ¥72,000','公称高さ差0 mm','元モデル H910 との差−10 mm','未配置・未充足／視覚HOLD・未登録','予算加算なし','幅200 mm不足','幅残90 mm','差−¥8,000'])expect(html).toContain(text);
   expect(await fixturesCsvBlob(d).text()).toBe(csv);expect(await fixtureSpecificationAuditCsvBlob(d).text()).toBe(spec);expect(summarizeManufacturerReferenceBudget(d.fixtures,d.levels.map(l=>l.id))).toEqual(budget);expect(JSON.stringify(d)).toBe(before);
  }
 });
 it('rejects edited, foreign, wrong version, wrong frame or nonmember/duplicate gap; unrelated gaps hidden',()=>{
  for(const s of samples){
   const d=docFor(s),r=d.project.planningReference!,g=r.gaps.find(g=>g.key==='counter')!,hold={state:'hold',reason:'source-or-layout-unverified'};
   for(const [status,level]of [['edited-layout','level_ground'],['source-level-missing','level_ground'],['original-layout','other']] as const){
    expect(bakeryNarrowCheckoutComparison(r,g,d.project,status,level)).toEqual(hold);const html=panel(d,'counter',status,level);expect(html).toContain('原本照合HOLD');expect(html).not.toContain('¥72,000');expect(html).not.toContain('余幅100／残奥行50 mm');expect(html).toContain('販売カウンター残余幅1000mm');
   }
   expect(bakeryNarrowCheckoutComparison({...r,origin:{...r.origin,sourceVersion:'manifest-v1-fnv32-00000000-1'}},g,d.project,'original-layout','level_ground')).toEqual(hold);
   expect(bakeryNarrowCheckoutComparison(r,{...g},d.project,'original-layout','level_ground')).toEqual(hold);
   expect(bakeryNarrowCheckoutComparison(r,g,{...d.project,id:'foreign'},'original-layout','level_ground')).toEqual(hold);
   const wrong={...g,rectMm:[2850,5200,999,650] as const};expect(bakeryNarrowCheckoutComparison({...r,gaps:r.gaps.map(x=>x===g?wrong:x)},wrong,d.project,'original-layout','level_ground')).toEqual(hold);
   const wrongIds={...g,backlogIds:['BL-006']};expect(bakeryNarrowCheckoutComparison({...r,gaps:r.gaps.map(x=>x===g?wrongIds:x)},wrongIds,d.project,'original-layout','level_ground')).toEqual(hold);
   const otherGap=r.gaps.find(g=>g.key!=='counter')!;expect(bakeryNarrowCheckoutComparison(r,otherGap,d.project,'original-layout','level_ground')).toBeNull();
   const edited=structuredClone(d);edited.fixtures[0].x+=.01;expect(planningReferenceStatus(edited)).toBe('edited-layout');
  }
 });
 it('old six checkout and non-bakery origins unchanged, candidate source only',()=>{
  const source=JSON.parse(other).scenes.find((s:BusinessSampleManifest)=>s.id==='cafe-compact')!,d=docFor(source),r=d.project.planningReference!,g=r.gaps.find(g=>g.key==='counter')!;
  expect(bakeryNarrowCheckoutComparison(r,g,d.project,'original-layout','level_ground')).toBeNull();
  expect(checkoutReservationComparison(r,g,d.project,'original-layout','level_ground')).toMatchObject({state:'source-arithmetic-only',scope:'cafe'});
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
  expect(BUSINESS_SAMPLE_CHOICES[26]).toMatchObject({id:'mini-super-sar-es90fu-island-trial',fixtureCount:65,gapCount:9});expect(S).toMatchObject({sku:'61-838-5-1',originalSku:'61-838-6-1',visual:'HOLD',adoption:'not-registered'});
 });
});
