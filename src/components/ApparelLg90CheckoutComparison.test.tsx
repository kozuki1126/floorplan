import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from '../lib/businessSampleDocument';
import {parseDocument} from '../lib/storage';
import {planningReferenceStatus} from '../lib/planningReservationReference';
import {apparelLg90CheckoutComparison,APPAREL_LG90_SOURCE as S} from '../lib/apparelLg90CheckoutComparison';
import {bakeryNarrowCheckoutComparison} from '../lib/bakeryNarrowCheckoutComparison';
import {checkoutReservationComparison} from '../lib/checkoutReservationComparison';
import {PlanningReservationPanel} from './PlanningReservationReference';
import {fixturesCsvBlob} from '../lib/exporters';
import {fixtureSpecificationAuditCsvBlob} from '../lib/fixtureSpecificationAudit';
import {summarizeManufacturerReferenceBudget} from '../lib/manufacturerReferenceBudget';
import {BUSINESS_SAMPLE_CHOICES} from '../lib/businessSampleLibrary';
import smalltop from '../../assets/samples/apparel-smalltop-checkout.json?raw';
import cutaway from '../../assets/samples/apparel-cutaway-checkout.json?raw';
import mixer from '../../assets/samples/bakery-mixer-line.json?raw';
import linked from '../../assets/samples/business-samples-linked.json?raw';
import sar from '../../assets/samples/mini-super-sar-es90fu-island-trial.json?raw';
const samples=[smalltop,cutaway].map(s=>JSON.parse(s) as BusinessSampleManifest);
const docFor=(s:BusinessSampleManifest)=>parseDocument(JSON.stringify(buildBusinessSampleDocument(s).document))!;
const noop=()=>{};
const panel=(d:ReturnType<typeof docFor>,key:string,status=planningReferenceStatus(d)!,level='level_ground')=>renderToStaticMarkup(<PlanningReservationPanel reference={d.project.planningReference!} status={status} project={d.project} activeLevelId={level} visible selectedKey={key} onToggle={noop} onSelect={noop}/>);
describe('LG90 600mm source-only comparison',()=>{
 it('two source originals derive zero residual but never claim fit/functional equivalence, no data writes',async()=>{
  for(const [i,s]of samples.entries()){
   const d=docFor(s),r=d.project.planningReference!,g=r.gaps.find(g=>g.key==='cash')!,before=JSON.stringify(d),csv=await fixturesCsvBlob(d).text(),spec=await fixtureSpecificationAuditCsvBlob(d).text(),budget=summarizeManufacturerReferenceBudget(d.fixtures,d.levels.map(l=>l.id));
   expect(r.origin.sourceVersion).toBe(i===0?'manifest-v1-fnv32-17ffd8cb-5887':'manifest-v1-fnv32-b35c193b-6388');
   expect(d.fixtures).toHaveLength(17);expect(r.gaps).toHaveLength(4);expect(d.zones).toHaveLength(6);expect(d.fixtures.filter(f=>f.model==='LG90-60RA')).toHaveLength(0);
   expect(apparelLg90CheckoutComparison(r,g,d.project,planningReferenceStatus(d)!,'level_ground')).toMatchObject({state:'source-arithmetic-only',gapMm:[5400,500,600,600],residualMm:[0,0],widthShortfallOfOriginal1200Mm:600,workingDeckMm:750,deckThicknessMm:28,upperEdgeMm:900,upperEdgeIsWorktop:false,workingDeckHeightDeltaMm:i===0?-150:0,upperEdgeHeightDeltaMm:i===0?-200:0,referencePriceExTaxYen:125800,visual:'HOLD',adoption:'not-registered',position:null,fulfillsDemand:false,physicalCertification:false,contributesToBudget:false,admitsFixture:false});
   const html=panel(d,'cash');for(const text of ['LG90-60RA','W600 D600 H900','作業面 H750／上端 H900（作業面ではない）','余幅0／残奥行0 mm','¥125,800','未配置・未充足／視覚HOLD・未登録','予算加算なし','幅600 mm不足','天板厚28'])expect(html).toContain(text);
   expect(html).toContain(i===0?'残るBL007切欠き要件を代替しません':'上端は第二作業面ではなく');
   expect(await fixturesCsvBlob(d).text()).toBe(csv);expect(await fixtureSpecificationAuditCsvBlob(d).text()).toBe(spec);expect(summarizeManufacturerReferenceBudget(d.fixtures,d.levels.map(l=>l.id))).toEqual(budget);expect(JSON.stringify(d)).toBe(before);
  }
 });
 it('fail closed for stale, foreign, wrong scope, wrong gap identity/rect and duplicate; no priced readout',()=>{
  for(const s of samples){
   const d=docFor(s),r=d.project.planningReference!,g=r.gaps.find(g=>g.key==='cash')!,hold={state:'hold',reason:'source-or-layout-unverified'};
   for(const [status,level]of [['edited-layout','level_ground'],['source-level-missing','level_ground'],['original-layout','other']] as const){
    expect(apparelLg90CheckoutComparison(r,g,d.project,status,level)).toEqual(hold);const html=panel(d,'cash',status,level);expect(html).toContain('原本照合HOLD');expect(html).not.toContain('¥125,800');expect(html).not.toContain('余幅0');
   }
   expect(apparelLg90CheckoutComparison({...r,origin:{...r.origin,sourceVersion:'manifest-v1-fnv32-00000000-1'}},g,d.project,'original-layout','level_ground')).toEqual(hold);
   expect(apparelLg90CheckoutComparison(r,{...g},d.project,'original-layout','level_ground')).toEqual(hold);
   expect(apparelLg90CheckoutComparison(r,g,{...d.project,id:'foreign'},'original-layout','level_ground')).toEqual(hold);
   const wrong={...g,rectMm:[5400,500,599,600] as const};expect(apparelLg90CheckoutComparison({...r,gaps:r.gaps.map(x=>x===g?wrong:x)},wrong,d.project,'original-layout','level_ground')).toEqual(hold);
   const wrongIds={...g,backlogIds:['BL-006']};expect(apparelLg90CheckoutComparison({...r,gaps:r.gaps.map(x=>x===g?wrongIds:x)},wrongIds,d.project,'original-layout','level_ground')).toEqual(hold);
   const other=r.gaps.find(x=>x.key!=='cash')!;expect(apparelLg90CheckoutComparison(r,other,d.project,'original-layout','level_ground')).toBeNull();
   const edited=structuredClone(d);edited.fixtures[0].x+=.01;expect(planningReferenceStatus(edited)).toBe('edited-layout');
  }
 });
 it('preserve old cafe, new bakery comparison and SAR tail',()=>{
  const c=docFor(JSON.parse(linked).scenes.find((s:BusinessSampleManifest)=>s.id==='cafe-compact')),cr=c.project.planningReference!,cg=cr.gaps.find(g=>g.key==='counter')!;
  expect(apparelLg90CheckoutComparison(cr,cg,c.project,'original-layout','level_ground')).toBeNull();expect(checkoutReservationComparison(cr,cg,c.project,'original-layout','level_ground')).toMatchObject({scope:'cafe'});
  const b=docFor(JSON.parse(mixer)),br=b.project.planningReference!,bg=br.gaps.find(g=>g.key==='counter')!;
  expect(apparelLg90CheckoutComparison(br,bg,b.project,'original-layout','level_ground')).toBeNull();expect(bakeryNarrowCheckoutComparison(br,bg,b.project,'original-layout','level_ground')).toMatchObject({state:'source-arithmetic-only'});
  const a=docFor(JSON.parse(sar)),ar=a.project.planningReference!;expect(a.fixtures).toHaveLength(65);expect(ar.gaps).toHaveLength(9);for(const g of ar.gaps)expect(apparelLg90CheckoutComparison(ar,g,a.project,'original-layout','level_ground')).toBeNull();
  expect(BUSINESS_SAMPLE_CHOICES.at(-1)).toMatchObject({id:'mini-super-sar-es90fu-island-trial',fixtureCount:65,gapCount:9});expect(S.visual).toBe('HOLD');
 });
});
