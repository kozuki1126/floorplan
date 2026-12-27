import {describe,expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import type {FloorplanDocument,SamplePlanningReferenceV1,SamplePlanningGap} from '../types';
import {loadBusinessSample} from '../lib/businessSampleLibrary';
import {parseDocument} from '../lib/storage';
import {planningReferenceStatus} from '../lib/planningReservationReference';
import {BK93W_SOURCE,NKB_WIDTH_ORIGINS,nkbWidthReservationComparison} from '../lib/nkbWidthReservationComparison';
import {NkbWidthReservationComparisonPanel} from './NkbWidthReservationComparisonPanel';
import {PlanningReservationPanel} from './PlanningReservationReference';
import {fixturesCsvBlob} from '../lib/exporters';
import {fixtureSpecificationAuditCsvBlob} from '../lib/fixtureSpecificationAudit';
import {summarizeManufacturerReferenceBudget} from '../lib/manufacturerReferenceBudget';
async function load(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw Error('sample failed');return result;
}
const ids=Object.keys(NKB_WIDTH_ORIGINS) as (keyof typeof NKB_WIDTH_ORIGINS)[];
const noop=()=>{};
describe('BL028 separate BK-93W existing raw reference; no new placement',()=>{
 it.each(ids)('exact two original bread contexts in %s',async id=>{
  const d=await load(id),r=d.project.planningReference!,before=JSON.stringify(d);
  const fixtures=await fixturesCsvBlob(d).text(),spec=await fixtureSpecificationAuditCsvBlob(d).text(),budget=summarizeManufacturerReferenceBudget(d.fixtures,d.levels.map(l=>l.id));
  expect(planningReferenceStatus(d)).toBe('original-layout');expect(d.fixtures).toHaveLength(NKB_WIDTH_ORIGINS[id].fixtures);
  for(const k of ['bread1','bread2']){
   const g=r.gaps.find(x=>x.key===k)!;expect(g.state).toBe('unplaced-reference');
   const x=nkbWidthReservationComparison(r,g,d.project,'original-layout','level_ground');
   if(!x||x.state!=='source-arithmetic-only')throw Error('source admission failed');
   expect(x.rows.map(v=>[v.model,v.nominalResidualMm])).toEqual([['NKB-90',[500,50]],['NKB-120',[200,50]],['NKB-150',[-100,50]]]);
   expect(x.bk93w).toEqual({source:BK93W_SOURCE,nominalResidualMm:[460,200],differenceVsNkb120Mm:[-260,-150,0],physicalFit:'not-assessed',placement:null,fulfillsDemand:false,admitsFixture:false,contributesToBudget:false});
   const html=renderToStaticMarkup(<PlanningReservationPanel reference={r} status="original-layout" project={d.project} activeLevelId="level_ground" visible selectedKey={k} onToggle={noop} onSelect={noop}/>);
   const block=html.match(/<details data-role="nkb-width-comparison"[\s\S]*?<\/details>/)?.[0];
   expect(block).toBeTruthy();expect(block!.slice(0,block!.indexOf('>'))).not.toMatch(/\sopen(?:[=\s]|$)/);
   expect(block!.match(/data-role="bk93w-source-reference"/g)).toHaveLength(1);expect(block!.match(/data-role="nkb-width-row"/g)).toHaveLength(3);expect(block!.match(/<summary/g)).toHaveLength(1);
   for(const s of ['W940 × D450 × H1500 mm','+460 / +200 mm','NKB-120：+200 / +50','開放下段・3トレー','860 × 400','40 / 90','100ピッチ mm','原寸raw合格・全外観HOLD・未登録','実棚角・高さ・車輪最大出・支持・容量・価格は未確認','収納・機能同等ではありません','要求は未充足。'])expect(block).toContain(s);
   expect(block).toContain(BK93W_SOURCE.url);expect(block).not.toMatch(/<(button|input|select|form|textarea)\b/);expect(block).not.toContain('¥');
  }
  const foreign=renderToStaticMarkup(<PlanningReservationPanel reference={r} status="original-layout" project={d.project} activeLevelId="level_ground" visible selectedKey="oven" onToggle={noop} onSelect={noop}/>);
  expect(foreign).not.toContain('bk93w-source-reference');
  expect(d.fixtures.some(f=>f.model==='BK-93W')).toBe(false);expect(await fixturesCsvBlob(d).text()).toBe(fixtures);expect(await fixtureSpecificationAuditCsvBlob(d).text()).toBe(spec);expect(summarizeManufacturerReferenceBudget(d.fixtures,d.levels.map(l=>l.id))).toEqual(budget);expect(JSON.stringify(d)).toBe(before);
 });
 it('source facts, original proof pins and unknowns are distinct',()=>{
  expect(BK93W_SOURCE).toMatchObject({model:'BK-93W',nominalMm:[940,450,1500],trayCount:3,trayOuterMm:[860,400],frontRearLipMm:[40,90],adjustPitchMm:100,lowerStage:'open',casters:true,sourcePrice:null,rawStatus:'raw-geometry-pass-only',visualStatus:'whole-visual-hold',registration:'not-registered',rawNearSha256:'4b7f6dbf5a80da7450261576f10200faf09da2dbcb6a8c0efe64f546e170d433',rawArchiveGit:'2ebdc092ed795981a734d494da8b9b36f9ded531',visualReviewGit:'bf6d2534b6e4e84b9e91dfc7988f85ee95a2f4a2'});
  expect([BK93W_SOURCE.actualTrayAngle,BK93W_SOURCE.actualTrayLevelsMm,BK93W_SOURCE.actualCasterSweep,BK93W_SOURCE.actualOccupiedEnvelope,BK93W_SOURCE.actualCapacity,BK93W_SOURCE.actualLoad,BK93W_SOURCE.actualInstallation]).toEqual(Array(7).fill(null));
  expect(Object.isFrozen(BK93W_SOURCE)).toBe(true);
 });
 it('rejects modified source, stale, wrong level, and duplicates without dormant BK93W readout',async()=>{
  const d=await load('bakery'),r=d.project.planningReference!,g=r.gaps.find(x=>x.key==='bread1')!;
  const hold=(rr:SamplePlanningReferenceV1,gg:SamplePlanningGap,status:'original-layout'|'edited-layout'|'source-level-missing'='original-layout',level='level_ground')=>{
   const result=nkbWidthReservationComparison(rr,gg,{...d.project,planningReference:rr},status,level);
   expect(result).toEqual({state:'hold',reason:'source-or-layout-unverified'});
   if(!result)throw Error('missing HOLD');expect(renderToStaticMarkup(<NkbWidthReservationComparisonPanel readout={result}/>)).not.toContain('BK-93W');
  };
  hold(r,g,'edited-layout');hold(r,g,'source-level-missing');hold(r,g,'original-layout','other');
  hold({...r,origin:{...r.origin,sourceVersion:'manifest-v1-fnv32-00000000-0'}},g);
  const changed={...g,rectMm:[350,6500,1401,650]as const};hold({...r,gaps:r.gaps.map(x=>x===g?changed:x)},changed);
  hold({...r,gaps:r.gaps.map(x=>x.key==='bread2'?g:x)},g);
 });
 it.each(['ramen-quick','mini-super','convenience'])('no non-bakery BK93W comparison %s',async id=>{
  const d=await load(id),r=d.project.planningReference!;
  for(const g of r.gaps)expect(nkbWidthReservationComparison(r,g,d.project,'original-layout','level_ground')).toBeNull();
 });
});
