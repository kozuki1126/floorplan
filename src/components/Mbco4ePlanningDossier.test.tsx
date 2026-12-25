import {renderToStaticMarkup} from 'react-dom/server';
import {describe,it,expect} from 'vitest';
import sourceText from '../../assets/samples/business-samples-linked.json?raw';
import worklineText from '../../assets/samples/bakery-workline-width-variants.json?raw';
import treText from '../../assets/samples/bakery-tre-nb-width-trial.json?raw';
import equipmentText from '../../assets/samples/bakery-equipment-line.json?raw';
import mixerText from '../../assets/samples/bakery-mixer-line.json?raw';
import mbkText from '../../assets/samples/bakery-mbk4-stand-trial.json?raw';
import type {BusinessSampleManifest} from '../lib/businessSampleDocument';
import type {SamplePlanningGap,SamplePlanningReferenceV1} from '../types';
import {buildBusinessSampleDocument} from '../lib/businessSampleDocument';
import {mbco4ePlanningReference} from '../lib/mbco4ePlanningReference';
import {fixtureSupportPlane} from '../lib/fixturePlacement';
import {findAssetPreset} from '../data/fixtureAssets';
import {builtinAssetForPreset} from '../lib/builtinAssets';
import {fixturesCsvBlob} from '../lib/exporters';
import {summarizeManufacturerReferenceBudget} from '../lib/manufacturerReferenceBudget';
import {PlanningReservationPanel,PlanningReservationOverlay} from './PlanningReservationReference';
const samples=[(JSON.parse(sourceText).scenes as BusinessSampleManifest[]).find(x=>x.id==='bakery')!,...([worklineText,treText,equipmentText,mixerText,mbkText].map(x=>JSON.parse(x) as BusinessSampleManifest))];
const noop=()=>{};
describe('MBCO-4E unplaced planning dossier, no equipment admission',()=>{
 it('six original bakery rows remain unplaced; compare closed fixed projection versus separate maintenance/door source arithmetic',async()=>{
  expect(samples).toHaveLength(6);
  for(const sample of samples){
   const {document,diagnostics}=buildBusinessSampleDocument(sample),r=document.project.planningReference!;
   const before=JSON.stringify(document),beforeCsv=await fixturesCsvBlob(document).text(),beforeBudget=summarizeManufacturerReferenceBudget(document.fixtures,document.levels.map(x=>x.id));
   const oven=r.gaps.find(g=>g.key==='oven')!;
   const card=mbco4ePlanningReference(r,oven)!;
   expect(card).toMatchObject({scope:'oven',originalReservationMm:[3150,250,1200,1200],staticResidualMm:[395,460],maintenanceAndDoorArithmeticMm:[1270,1300],arithmeticShortfallMm:[70,100],fulfillsDemand:false,admitsFixture:false,contributesToBudget:false});
   expect(card.source).toMatchObject({nominalMm:[770,645,610],visualFixedReferenceMm:[805,740,610],priceExTaxYen:874000,placementAdmission:'reference-only-support-unverified'});
   const props={reference:r,status:'original-layout' as const,project:document.project,activeLevelId:r.origin.sourceLevelId,selectedKey:'oven',onToggle:noop,onSelect:noop};
   const panel=renderToStaticMarkup(<PlanningReservationPanel {...props} visible/>);
   expect(panel).toContain('未配置予約（'+r.gaps.length+'）');expect(panel).toContain('W770 × D645 × H610 mm');expect(panel).toContain('W805 × D740 × H610 mm');expect(panel).toContain('余幅 395 mm／残奥行 460 mm');expect(panel).toContain('据付余裕ではありません');expect(panel).toContain('幅70／奥行100 mm不足');expect(panel).toContain('¥874,000');expect(panel).toContain('概算/予算/設備数へ加算しません');expect(panel).toContain('需要未充足');
   expect(renderToStaticMarkup(<PlanningReservationPanel {...props} visible={false}/>)).not.toContain('mbco4e-source-dossier');
   const overlay=renderToStaticMarkup(<svg><PlanningReservationOverlay display={{reference:r,status:'original-layout',selectedKey:'oven'}} project={document.project} activeLevelId={r.origin.sourceLevelId} scale={50}/></svg>);
   expect(overlay).not.toContain('mbco4e-source-dossier');expect(overlay).toContain('data-rect-mm="3150,250,1200,1200"');
   expect(document.fixtures).toHaveLength(sample.fixtures.length);expect(diagnostics.unplaced).toHaveLength(sample.gaps.length);
   expect(document.fixtures.some(f=>f.assetPresetId==='maruzen-mbco4e-fixed805740')).toBe(false);
   expect(document.assets.some(a=>a.storageKey.includes('mbco4e'))).toBe(false);
   expect(await fixturesCsvBlob(document).text()).toBe(beforeCsv);expect(beforeCsv).not.toContain(',MBCO-4E,');
   expect(summarizeManufacturerReferenceBudget(document.fixtures,document.levels.map(x=>x.id))).toEqual(beforeBudget);
   expect(JSON.stringify(document)).toBe(before);
  }
  expect(findAssetPreset('maruzen-mbco4e-fixed805740')).toBeUndefined();expect(builtinAssetForPreset('maruzen-mbco4e-fixed805740')).toBeNull();
 });
 it('three original no-coordinate assembly gaps stay unplaced; source alternatives are mutually exclusive, no support permission',()=>{
  let assemblies=0;
  for(const sample of samples){
   const {document}=buildBusinessSampleDocument(sample),r=document.project.planningReference!;
   const before=JSON.stringify(document),g=r.gaps.find(x=>x.key==='oven-proofer-assembly');
   if(g){assemblies++;const card=mbco4ePlanningReference(r,g)!;expect(card).toMatchObject({scope:'assembly',originalReservationMm:null,staticResidualMm:null,arithmeticShortfallMm:null,admitsFixture:false,contributesToBudget:false,fulfillsDemand:false});
    expect(card.standAlternatives).toEqual([
     {model:'MBK-4',constituentHeightMm:850,constituentHeightSumMm:1460,catalogCombinationMm:[770,645,1410],unresolvedDifferenceMm:50,catalogCombinationPriceExTaxYen:957000},
     {model:'MBKH-4E',constituentHeightMm:1000,constituentHeightSumMm:1610,catalogCombinationMm:[770,645,1560],unresolvedDifferenceMm:50,catalogCombinationPriceExTaxYen:1422000}
    ]);
    const panel=renderToStaticMarkup(<PlanningReservationPanel reference={r} project={document.project} status="original-layout" activeLevelId={r.origin.sourceLevelId} visible selectedKey={g.key} onToggle={noop} onSelect={noop}/>);
    expect(panel).toContain('位置・寸法未確定（図示なし）');expect(panel).toContain('¥957,000');expect(panel).toContain('¥1,422,000');expect(panel).toContain('単体や架台との二重加算不可');expect(panel).not.toContain('mbco4e-static-residual');
   }
   for(const f of document.fixtures.filter(x=>x.model==='MBK-4'||x.model==='MBKH-4E'))expect(fixtureSupportPlane(f)).toBeNull();
   expect(JSON.stringify(document)).toBe(before);
  }
  expect(assemblies).toBe(3);
 });
 it('does not leak source facts to another SKU, spoofed gap, stale modified reservation, unsupported origin or changed assembly position',()=>{
  const r=buildBusinessSampleDocument(samples[0]).document.project.planningReference!,oven=r.gaps.find(x=>x.key==='oven')!,before=JSON.stringify(r);
  for(const mutation of [{backlogIds:['BL-045']},{key:'hood'},{rectMm:[3150,250,1200,1201]},{priority:'P1'},{backlogIds:['BL-024','BL-025']}] as Partial<SamplePlanningGap>[]){
   const edited={...oven,...mutation} as SamplePlanningGap;
   const copy={...r,gaps:r.gaps.map(g=>g===oven?edited:g)};expect(mbco4ePlanningReference(copy,edited)).toBeNull();
  }
  expect(mbco4ePlanningReference({...r,origin:{...r.origin,sampleId:'ramen-quick'}},oven)).toBeNull();
  expect(mbco4ePlanningReference(r,{...oven})).toBeNull();
  const assembly=buildBusinessSampleDocument(samples[3]).document.project.planningReference!,g=assembly.gaps.find(g=>g.key==='oven-proofer-assembly')!,placed={...g,rectMm:[3150,250,1200,1200]} as SamplePlanningGap;
  const copy={...assembly,gaps:assembly.gaps.map(x=>x===g?placed:x)} as SamplePlanningReferenceV1;expect(mbco4ePlanningReference(copy,placed)).toBeNull();
  expect(JSON.stringify(r)).toBe(before);
 });
});
