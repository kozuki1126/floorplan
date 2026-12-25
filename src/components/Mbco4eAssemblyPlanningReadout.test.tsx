import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from '../lib/businessSampleDocument';
import {parseDocument} from '../lib/storage';
import {mbco4ePlanningReference} from '../lib/mbco4ePlanningReference';
import {mbco4eAssemblyPlanningReadout} from '../lib/mbco4eAssemblyPlanningReadout';
import {planningReferenceStatus} from '../lib/planningReservationReference';
import {PlanningReservationPanel} from './PlanningReservationReference';
import {fixturesCsvBlob} from '../lib/exporters';
import {fixtureSpecificationAuditCsvBlob} from '../lib/fixtureSpecificationAudit';
import {summarizeManufacturerReferenceBudget} from '../lib/manufacturerReferenceBudget';
import sourceText from '../../assets/samples/business-samples-linked.json?raw';
import worklineText from '../../assets/samples/bakery-workline-width-variants.json?raw';
import treText from '../../assets/samples/bakery-tre-nb-width-trial.json?raw';
import equipmentText from '../../assets/samples/bakery-equipment-line.json?raw';
import mixerText from '../../assets/samples/bakery-mixer-line.json?raw';
import mbkText from '../../assets/samples/bakery-mbk4-stand-trial.json?raw';
import nkbText from '../../assets/samples/bakery-nkb120-display-trial.json?raw';
const samples=[(JSON.parse(sourceText).scenes as BusinessSampleManifest[]).find(x=>x.id==='bakery')!,...([worklineText,treText,equipmentText,mixerText,mbkText,nkbText].map(x=>JSON.parse(x) as BusinessSampleManifest))];
const docFor=(sample:BusinessSampleManifest)=>parseDocument(JSON.stringify(buildBusinessSampleDocument(sample).document))!;
const noop=()=>{};
describe('source-only MBCO/MBKH readout, no position/support/admission',()=>{
 it('all seven current original bakery plans: exact source intervals, closing reserve is different, all normal exports unchanged',async()=>{
  for(const sample of samples){
   const d=docFor(sample),r=d.project.planningReference!,oven=r.gaps.find(g=>g.key==='oven')!,before=JSON.stringify(d),csv=await fixturesCsvBlob(d).text(),spec=await fixtureSpecificationAuditCsvBlob(d).text(),budget=summarizeManufacturerReferenceBudget(d.fixtures,d.levels.map(x=>x.id));
   expect(planningReferenceStatus(d)).toBe('original-layout');
   const original=mbco4ePlanningReference(r,oven)!;expect(original.staticResidualMm).toEqual([395,460]);expect(original.arithmeticShortfallMm).toEqual([70,100]);
   const m=mbco4eAssemblyPlanningReadout(r,oven,d.project,'original-layout','level_ground')!;
   expect(m).toMatchObject({state:'source-arithmetic-only',scope:'oven',nominalOriginXIntervalMm:[3350,3280],nominalRearYIntervalMm:[400,300],negativeSpanMm:[70,100],prooferDoorDrawingMm:520,hypotheticalCoincidentDepthMm:1315,hypotheticalDepthShortfallMm:115,physicalCertification:false,fulfillsDemand:false,admitsFixture:false,contributesToBudget:false,assemblyCoordinate:null});
   const html=renderToStaticMarkup(<PlanningReservationPanel reference={r} status="original-layout" project={d.project} activeLevelId="level_ground" visible selectedKey="oven" onToggle={noop} onSelect={noop}/>);
   for(const t of ['逆転 70 mm','逆転 100 mm','前方開扉 520 mm','算術 D1315／奥行115 mm不足','据付は未確認','消防法適合は未確認','余幅 395 mm／残奥行 460 mm'])expect(html).toContain(t);
   expect(r.gaps.length).toBe(sample.gaps.length);expect(d.fixtures.length).toBe(sample.fixtures.length);expect(await fixturesCsvBlob(d).text()).toBe(csv);expect(await fixtureSpecificationAuditCsvBlob(d).text()).toBe(spec);expect(summarizeManufacturerReferenceBudget(d.fixtures,d.levels.map(x=>x.id))).toEqual(budget);expect(JSON.stringify(d)).toBe(before);
  }
 });
 it('three unplaced assembly rows have no coordinates; source lower instances separate and alternatives unchanged',()=>{
  let n=0;
  for(const sample of samples){
   const d=docFor(sample),r=d.project.planningReference!,g=r.gaps.find(x=>x.key==='oven-proofer-assembly');if(!g)continue;n++;
   expect(g.rectMm).toBeUndefined();expect(mbco4eAssemblyPlanningReadout(r,g,d.project,'original-layout','level_ground')).toMatchObject({state:'source-arithmetic-only',scope:'assembly',assemblyCoordinate:null,lowerReferences:sample.id==='bakery-mbk4-stand-trial'?[{model:'MBKH-4E',rectMm:[4500,250,770,680]},{model:'MBK-4',rectMm:[4565,3000,770,645]}]:[{model:'MBKH-4E',rectMm:[4500,250,770,680]}]});
   const html=renderToStaticMarkup(<PlanningReservationPanel reference={r} status="original-layout" project={d.project} activeLevelId="level_ground" visible selectedKey={g.key} onToggle={noop} onSelect={noop}/>);
   for(const t of ['組合せ予約は位置・寸法未確定','別の焼成オーブン予約に対する資料算術','X4500 Y250 W770 D680 mm','現機材SKU・支持適合未照合','¥957,000','¥1,422,000','二重加算不可','需要未充足'])expect(html).toContain(t);
  }
  expect(n).toBe(3);
 });
 it('NKB verified seventh exact origin only; modified stale/foreign floor/wrong source fail closed without interval values',()=>{
  const d=docFor(samples.at(-1)!),r=d.project.planningReference!,g=r.gaps.find(g=>g.key==='oven')!;
  expect(r.origin.sourceVersion).toBe('manifest-v1-fnv32-08f85599-6026');expect(d.fixtures).toHaveLength(11);expect(r.gaps).toHaveLength(8);
  expect(mbco4ePlanningReference(r,g)).not.toBeNull();
  const old={...r,origin:{...r.origin,sourceVersion:'manifest-v1-fnv32-00000000-1'}};expect(mbco4ePlanningReference(old,g)).toBeNull();
  for(const [status,level]of [['edited-layout','level_ground'],['source-level-missing','level_ground'],['original-layout','other']] as const){
   expect(mbco4eAssemblyPlanningReadout(r,g,d.project,status,level)).toEqual({state:'hold',reason:'source-or-layout-unverified'});
   const html=renderToStaticMarkup(<PlanningReservationPanel reference={r} status={status} project={d.project} activeLevelId={level} visible selectedKey="oven" onToggle={noop} onSelect={noop}/>);
   expect(html).toContain('現図面との原本照合HOLD');expect(html).not.toContain('逆転 70 mm');expect(html).not.toContain('算術 D1315');
  }
  const edited=structuredClone(d);edited.fixtures[0].x+=.01;expect(planningReferenceStatus(edited)).toBe('edited-layout');
  expect(mbco4eAssemblyPlanningReadout(r,g,edited.project,planningReferenceStatus(edited)!,'level_ground')).toEqual({state:'hold',reason:'source-or-layout-unverified'});
 });
});
