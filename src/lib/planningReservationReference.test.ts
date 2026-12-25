import {describe,it,expect} from 'vitest';
import apparelText from '../../assets/samples/apparel-smalltop-checkout.json?raw';
import ramenText from '../../assets/samples/ramen-fryer-extension.json?raw';
import bs13Text from '../../assets/samples/ramen-bs096-width-trial.json?raw';
import sar14Text from '../../assets/samples/convenience-open-chilled-trial.json?raw';
import kz15Text from '../../assets/samples/convenience-board-gondola-trial.json?raw';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {buildPlanSvg} from './planSvg';
import {dxfBlob,fixturesCsvBlob,zonesCsvBlob} from './exporters';
import {equipmentScheduleEntries} from './equipmentSchedule';
import {analyzeDesign} from './analysis';
import {createSamplePlanningReference,drawablePlanningGap,planningGapRect,planningGeometryKey,planningReferenceStatus,sanitizePlanningReference} from './planningReservationReference';
const apparel=JSON.parse(apparelText) as BusinessSampleManifest;
const ramen=JSON.parse(ramenText) as BusinessSampleManifest;
const build=(sample:BusinessSampleManifest)=>{const x=buildBusinessSampleDocument(sample);expect(x.diagnostics.issues).toEqual([]);return x.document;};
const imported=(sample:BusinessSampleManifest)=>parseDocument(JSON.stringify(build(sample)))!;
describe('immutable unplaced planning sample references',()=>{
 it('copies original BL007 residual, without introducing an entity or claiming a product size',()=>{
  const d=imported(apparel),r=d.project.planningReference!;
  expect(d.fixtures).toHaveLength(17);expect(d.zones).toHaveLength(6);expect(r.gaps).toHaveLength(4);
  const g=r.gaps.find(x=>x.backlogIds.includes('BL-007'))!;
  expect(g.rectMm).toEqual([5400,500,600,600]);expect(planningGapRect(g)).toEqual({x:5.4,y:.5,width:.6,depth:.6});
  expect(g.state).toBe('unplaced-reference');expect(g.sizeBasis).toContain('元仮予約1800×600の原寸配置後残余600×600');expect(g.sizeBasis).toContain('製品寸法ではない');
  expect(g.reason).toContain('未確認');expect(g).not.toHaveProperty('assetPresetId');expect(g).not.toHaveProperty('manufacturer');expect(g).not.toHaveProperty('price');
  expect(drawablePlanningGap(g,r,d.project,'level_ground','original-layout')).toBe(true);
  expect(r.gaps.filter(x=>!x.rectMm)).toHaveLength(2);expect(planningReferenceStatus(d)).toBe('original-layout');
 });
 it('copies BL022 provisional extent and explicit unregistered MREY reference; no inferred soup/hood rects',()=>{
  const d=imported(ramen),r=d.project.planningReference!;
  expect(d.fixtures).toHaveLength(22);expect(r.gaps).toHaveLength(5);
  const noodle=r.gaps.find(x=>x.backlogIds.includes('BL-022'))!;
  expect(noodle.rectMm).toEqual([1550,250,900,650]);expect(noodle.candidateReference).toEqual({label:'MREY参考・未登録',state:'unregistered-reference'});
  expect(d.fixtures.some(x=>x.assetPresetId?.includes('mrey'))).toBe(false);
  expect(r.gaps.filter(x=>!x.rectMm).flatMap(x=>x.backlogIds)).toEqual(['BL-036','BL-026']);
  expect(planningReferenceStatus(d)).toBe('original-layout');
 });
 it('round trips exact stored source, and ignores names/prices/view/order but detects submillimeter geometry, support and Undo',()=>{
  const d=imported(apparel),r=d.project.planningReference!;
  const modified=structuredClone(d);modified.project.name='改名';modified.project.budgetYen+=101;modified.fixtures.reverse();modified.fixtures[0]!.name='名称のみ';modified.fixtures[0]!.unitCostYen=123;modified.updatedAt=new Date().toISOString();
  expect(planningGeometryKey(modified)).toBe(planningGeometryKey(d));expect(planningReferenceStatus(modified)).toBe('original-layout');
  const before=structuredClone(modified);modified.fixtures[0]!.x+=.0001;expect(planningReferenceStatus(modified)).toBe('edited-layout');
  expect(modified.project.planningReference).toEqual(r);expect(planningReferenceStatus(before)).toBe('original-layout');
  modified.fixtures[0]!.rotation=37.125;expect(planningReferenceStatus(modified)).toBe('edited-layout');
  const again=parseDocument(JSON.stringify(modified))!;expect(again.project.planningReference).toEqual(r);expect(planningReferenceStatus(again)).toBe('edited-layout');
  const support=structuredClone(d);support.fixtures[0]!.placementMode='surface';support.fixtures[0]!.supportFixtureId=support.fixtures[1]!.id;expect(planningReferenceStatus(support)).toBe('edited-layout');
 });
 it('does not draw on another level or out-of-current shell; deleted source level is not silently reassigned',()=>{
  const d=imported(apparel),r=d.project.planningReference!,g=r.gaps[0]!;
  expect(drawablePlanningGap(g,r,d.project,'another-level','original-layout')).toBe(false);
  expect(drawablePlanningGap(g,r,{...d.project,frontage:3,depth:3,footprint:undefined,shellPolygon:undefined},'level_ground','edited-layout')).toBe(false);
  const missing={...d,levels:[{...d.levels[0]!,id:'another-level'}]};expect(planningReferenceStatus(missing)).toBe('source-level-missing');
  expect(drawablePlanningGap(g,r,d.project,'level_ground','source-level-missing')).toBe(false);expect(missing.project.planningReference).toEqual(r);
 });
 it('old documents never regain metadata from ID/name or newest manifest',()=>{
  const p={...createDefaultProject('retail'),id:'business-sample-apparel-smalltop-checkout'};
  const d=makeDocument(p,[],[],[]);expect(d.project).not.toHaveProperty('planningReference');
  const parsed=parseDocument(JSON.stringify(d))!;expect(parsed.project).not.toHaveProperty('planningReference');expect(planningReferenceStatus(parsed)).toBeNull();
 });
 it('rejects each malformed optional payload atomically without mutating remaining native v4 geometry',()=>{
  const d=imported(apparel),r=d.project.planningReference!;
  const invalid:unknown[]=[
   {...r,schemaVersion:2},{...r,baselineLayoutKey:'<svg onload=bad>'},{...r,origin:{...r.origin,sourceLevelId:'unknown-origin-level'}},{...r,origin:{...r.origin,originalFootprintMm:['9000',12000]}},
   {...r,gaps:[...r.gaps,r.gaps[0]]},{...r,gaps:[{...r.gaps[0],rectMm:[5400,500,-600,600]}]},
   {...r,gaps:[{...r.gaps[0],rectMm:[5400,500,600.01,600]}]},
   {...r,gaps:[{...r.gaps[0],rectMm:[5400,500,NaN,600]}]},
   {...r,gaps:[{...r.gaps[0],rectMm:[5400,500,'600',600]}]},
   {...r,gaps:[{...r.gaps[0],rectMm:[5400,500,120000,600]}]},
   {...r,gaps:[{...r.gaps[0],backlogIds:['javascript:foo']}]},
   {...r,gaps:[{...r.gaps[0],candidateReference:{label:'MREY',state:'registered'}}]},
  ];
  for(const bad of invalid){expect(sanitizePlanningReference(bad)).toBeUndefined();const raw={...d,project:{...d.project,planningReference:bad}};const out=parseDocument(JSON.stringify(raw))!;expect(out).toBeTruthy();expect(out.project).not.toHaveProperty('planningReference');expect(out.fixtures).toEqual(d.fixtures);expect(out.zones).toEqual(d.zones);expect(planningGeometryKey(out)).toBe(planningGeometryKey(d));}
 });
 it('ordinary drawing, CSV, equipment schedule and analysis ignore the metadata entirely',async()=>{
  const d=imported(apparel),without=structuredClone(d);delete without.project.planningReference;
  expect(buildPlanSvg(d)).toBe(buildPlanSvg(without));
  expect(await dxfBlob(d).text()).toBe(await dxfBlob(without).text());
  expect(await fixturesCsvBlob(d).text()).toBe(await fixturesCsvBlob(without).text());
  expect(await zonesCsvBlob(d).text()).toBe(await zonesCsvBlob(without).text());
  expect(equipmentScheduleEntries(d)).toEqual(equipmentScheduleEntries(without));
  expect(analyzeDesign(d)).toEqual(analyzeDesign(without));
 });
 it('BS13 keeps five unplaced requirements and separates independent sink trial spare dimensions',()=>{
  const s=JSON.parse(bs13Text) as BusinessSampleManifest,d=imported(s),r=d.project.planningReference!;
  expect(d.fixtures).toHaveLength(23);expect(r.gaps).toHaveLength(5);
  expect(r.gaps.find(g=>g.key==='noodle')?.candidateReference).toEqual({label:'MREY参考・未登録',state:'unregistered-reference'});
  expect(r.planningMemos).toHaveLength(1);const note=r.planningMemos![0]!;
  expect(note.state).toBe('layout-trial-not-fulfillment');expect(note.detail).toContain('元幅残300・奥行残0');expect(note.detail).toContain('幅残100・奥行残50');
  expect(planningReferenceStatus(d)).toBe('original-layout');
 });
 it('SAR14 and KZ15 schema-only references retain trial residuals separately, without creating new model gaps',()=>{
  for(const [raw,count]of [[sar14Text,1],[kz15Text,2]]as const){
   const s=JSON.parse(raw) as BusinessSampleManifest;
   // Deliberately schema-only: model registration for these new sources is integrated independently.
   const project={...createDefaultProject(s.storeType),id:'qa-'+s.id,frontage:s.footprintMm[0]/1000,depth:s.footprintMm[1]/1000,ceilingHeight:s.ceilingHeightMm/1000};
   const baseline=makeDocument(project,[],[],[]);
   const r=createSamplePlanningReference(s,baseline)!;
   expect(r.gaps).toHaveLength(4);expect(r.gaps.some(g=>g.backlogIds.includes('BL-008'))).toBe(false);
   expect(r.planningMemos).toHaveLength(count);const sar=r.planningMemos![0]!;
   expect(sar.detail).toContain('残幅230');expect(sar.detail).toContain('残奥行250mm');expect(sar.detail).toContain('20mm');expect(sar.state).toBe('layout-trial-not-fulfillment');
   expect(sar).not.toHaveProperty('rectMm');expect(sar).not.toHaveProperty('assetPresetId');
   if(count===2){
    const g0=r.planningMemos![1]!;expect(g0.detail).toContain('残長1448');expect(g0.detail).toContain('154／552mm');
    expect(r.gaps.find(g=>g.key==='gondola')?.backlogIds).toEqual(['BL-001','BL-002','BL-003','BL-027']);
   }
   expect(sanitizePlanningReference({...r,planningMemos:[{...sar,rectMm:[1,2,3,4]}]})).toBeUndefined();
  }
 });
 it('copies source gaps (not aliased), creates stable revision IDs, refuses non-unplaced rows',()=>{
  const sample=structuredClone(apparel),d=imported(apparel),r=createSamplePlanningReference(sample,d)!;
  expect(r.origin.sourceVersion).toBe(createSamplePlanningReference(structuredClone(sample),d)!.origin.sourceVersion);
  const changed={...sample,gaps:sample.gaps.map((g,i)=>i===0?{...g,reason:g.reason+' 修正'}:g)};
  expect(createSamplePlanningReference(changed,d)!.origin.sourceVersion).not.toBe(r.origin.sourceVersion);
  expect(createSamplePlanningReference({...sample,gaps:[{...sample.gaps[0]!,placementState:'placed'}]},d)).toBeUndefined();
  expect(r.gaps[0]!.reason).not.toContain(' 修正');
 });
});
