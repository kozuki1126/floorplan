import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from '../lib/businessSampleDocument';
import {parseDocument} from '../lib/storage';
import {planningReferenceStatus} from '../lib/planningReservationReference';
import {intracNsvd2680CheckoutComparison,INTRAC_NSVD2680_SOURCE as S} from '../lib/intracNsvd2680CheckoutComparison';
import {PlanningReservationPanel} from './PlanningReservationReference';
import {fixturesCsvBlob} from '../lib/exporters';
import {fixtureSpecificationAuditCsvBlob} from '../lib/fixtureSpecificationAudit';
import {summarizeManufacturerReferenceBudget} from '../lib/manufacturerReferenceBudget';
import {BUSINESS_SAMPLE_CHOICES} from '../lib/businessSampleLibrary';
import {findAssetPreset} from '../data/fixtureAssets';
import linked from '../../assets/samples/business-samples-linked.json?raw';
import mpr from '../../assets/samples/mini-super-mpr3-receiving-trial.json?raw';
import rcs from '../../assets/samples/mini-super-rcs612n-bagging-trial.json?raw';
import sar from '../../assets/samples/mini-super-sar-es90fu-island-trial.json?raw';
import mixer from '../../assets/samples/bakery-mixer-line.json?raw';
import smalltop from '../../assets/samples/apparel-smalltop-checkout.json?raw';
const scenes=JSON.parse(linked).scenes as BusinessSampleManifest[];
const samples=[scenes.find(s=>s.id==='mini-super')!,JSON.parse(mpr),JSON.parse(rcs),JSON.parse(sar)] as BusinessSampleManifest[];
const VERSIONS=['manifest-v1-fnv32-fd562651-16065','manifest-v1-fnv32-dc4acaab-17037','manifest-v1-fnv32-20d2fe7c-18169','manifest-v1-fnv32-990182d5-19351'];
const docFor=(s:BusinessSampleManifest)=>parseDocument(JSON.stringify(buildBusinessSampleDocument(s).document))!;
const noop=()=>{};
const panel=(d:ReturnType<typeof docFor>,key:string,status=planningReferenceStatus(d)!,level='level_ground')=>renderToStaticMarkup(<PlanningReservationPanel reference={d.project.planningReference!} status={status} project={d.project} activeLevelId={level} visible selectedKey={key} onToggle={noop} onSelect={noop}/>);
describe('NSVD 2680 R diagram complete envelope dimensional reference only',()=>{
 it('four exact original samples show shortage rather than nominal-only fit, preserve all data, pricing and source',async()=>{
  for(const [i,s]of samples.entries()){
   const d=docFor(s),r=d.project.planningReference!,g=r.gaps.find(g=>g.key==='checkout')!,before=JSON.stringify(d),csv=await fixturesCsvBlob(d).text(),spec=await fixtureSpecificationAuditCsvBlob(d).text(),budget=summarizeManufacturerReferenceBudget(d.fixtures,d.levels.map(l=>l.id));
   expect(r.origin.sourceVersion).toBe(VERSIONS[i]);expect(s.routes).toHaveLength(5);expect(d.fixtures).toHaveLength([60,61,63,65][i]);expect(r.gaps).toHaveLength(9);expect(d.zones).toHaveLength(8);
   expect(d.fixtures.some(f=>f.model?.includes('NSVD'))).toBe(false);expect(findAssetPreset('intrac-quadra-nsvd2680-r-off-reference')).toBeFalsy();
   expect(intracNsvd2680CheckoutComparison(r,g,d.project,planningReferenceStatus(d)!,'level_ground')).toMatchObject({state:'source-arithmetic-only',gapMm:[500,14000,2800,800],mainMm:[2680,575,870],drawingReferenceOccupiedMm:[2680,1150,870],mainOnlyResidualMm:[120,225],drawingResidualMm:[120,-350],drawingDepthShortageMm:350,additionalShelfDepthMm:575,modulesN_S_VMm:[1305,350,1025],actualInstalledEnvelope:null,referencePriceExTaxYen:null,visual:'HOLD',adoption:'not-registered',position:null,fulfillsDemand:false,physicalCertification:false,contributesToBudget:false,admitsFixture:false});
   const html=panel(d,'checkout');
   for(const t of ['QUADRA NSVD 2680 R','図面全体 W2680 D1150 H870','奥行350 mm不足（−350 mm）','主帯 D575／横棚 +575 mm','余幅120・残奥行225 mm','横棚を省いて適合とは判定しません','未配置・未充足／視覚HOLD・未登録','価格未確認、予算加算なし','メーカー図面'])expect(html).toContain(t);
   expect(html).toContain(S.drawing);expect(html).toContain(S.url);
   const linkTags=html.match(/<a [^>]*>/g)??[];
   for(const url of [S.url,S.drawing,S.features]){
    const matches=linkTags.filter(tag=>tag.includes('href="'+url+'"'));
    expect(matches).toHaveLength(1);
    for(const token of ['target="_blank"','rel="noreferrer"','color:var(--accent-strong)','display:inline-flex','align-items:center','min-height:44px','min-width:44px','max-width:100%','overflow-wrap:anywhere'])expect(matches[0]).toContain(token);
   }
   expect(await fixturesCsvBlob(d).text()).toBe(csv);expect(await fixtureSpecificationAuditCsvBlob(d).text()).toBe(spec);expect(summarizeManufacturerReferenceBudget(d.fixtures,d.levels.map(l=>l.id))).toEqual(budget);expect(JSON.stringify(d)).toBe(before);
  }
 });
 it('stale, wrong identity or modified source fail closed before showing candidate math',()=>{
  for(const s of samples){
   const d=docFor(s),r=d.project.planningReference!,g=r.gaps.find(g=>g.key==='checkout')!,hold={state:'hold',reason:'source-or-layout-unverified'};
   for(const [status,level]of [['edited-layout','level_ground'],['source-level-missing','level_ground'],['original-layout','other']] as const){
    expect(intracNsvd2680CheckoutComparison(r,g,d.project,status,level)).toEqual(hold);const html=panel(d,'checkout',status,level);expect(html).toContain('原本照合HOLD');expect(html).not.toContain('図面全体 W2680');expect(html).not.toContain('奥行350 mm不足');expect(html).not.toContain('価格未確認、予算加算なし');
   }
   const badRef={...r,origin:{...r.origin,sourceVersion:'manifest-v1-fnv32-00000000-1'}};
   expect(intracNsvd2680CheckoutComparison(badRef,g,{...d.project,planningReference:badRef},'original-layout','level_ground')).toEqual(hold);
   expect(intracNsvd2680CheckoutComparison(r,{...g},d.project,'original-layout','level_ground')).toEqual(hold);
   expect(intracNsvd2680CheckoutComparison(r,g,{...d.project,id:'foreign'},'original-layout','level_ground')).toEqual(hold);
   expect(intracNsvd2680CheckoutComparison({...r},g,d.project,'original-layout','level_ground')).toEqual(hold);
   for(const bad of [{...g,rectMm:[500,14000,2800,1150] as const},{...g,backlogIds:['BL-029']},{...g,label:'別製品'},{...g,sizeBasis:'実測'}]){
    const br={...r,gaps:r.gaps.map(x=>x===g?bad:x)};expect(intracNsvd2680CheckoutComparison(br,bad,{...d.project,planningReference:br},'original-layout','level_ground')).toEqual(hold);
   }
   const dup={...r,gaps:[...r.gaps.slice(0,-1),g]};expect(intracNsvd2680CheckoutComparison(dup,g,{...d.project,planningReference:dup},'original-layout','level_ground')).toEqual(hold);
   const edited=structuredClone(d);edited.fixtures[0].x+=.01;expect(planningReferenceStatus(edited)).toBe('edited-layout');
   expect(intracNsvd2680CheckoutComparison(r,r.gaps.find(x=>x.key==='bagging')!,d.project,'original-layout','level_ground')).toBeNull();
  }
 });
 it('preserve legacy cafe and recent bakery/apparel comparisons; no extra sample',()=>{
  for(const [sample,key,control]of [[scenes.find(s=>s.id==='cafe-compact')!,'counter','checkout-reservation-comparison'],[JSON.parse(mixer),'counter','bakery-narrow-checkout-comparison'],[JSON.parse(smalltop),'cash','apparel-lg90-checkout-comparison']] as const){
   const d=docFor(sample),r=d.project.planningReference!,g=r.gaps.find(g=>g.key===key)!;
   expect(intracNsvd2680CheckoutComparison(r,g,d.project,'original-layout','level_ground')).toBeNull();const h=panel(d,key);
   expect(h).toContain(control);expect(h).not.toContain('intrac-nsvd2680-checkout-comparison');
  }
  for(const s of samples){const d=docFor(s);const h=panel(d,'bagging');expect(h).not.toContain('intrac-nsvd2680-checkout-comparison');}
  expect(BUSINESS_SAMPLE_CHOICES).toHaveLength(27);expect(BUSINESS_SAMPLE_CHOICES.at(-1)).toMatchObject({id:'mini-super-sar-es90fu-island-trial',fixtureCount:65,gapCount:9});expect(S.visual).toBe('HOLD');
 });
});
