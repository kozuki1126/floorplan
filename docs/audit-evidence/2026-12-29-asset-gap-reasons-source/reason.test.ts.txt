import { describe,expect,it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import cafeRaw from '../../assets/samples/fictional-projects/cafe-original.floorplan.json?raw';
import yoruRaw from '../../assets/samples/fictional-projects/yoru-original.floorplan.json?raw';
import mugiRaw from '../../assets/samples/fictional-projects/mugi-original.floorplan.json?raw';
import { parseDocument } from '../lib/storage';
import { readPlanningAssetCause,PLANNING_ASSET_CAUSE_ROWS } from '../lib/planningAssetCauseReadoutV1';
import { PlanningAssetCauseReadout } from './PlanningAssetCauseReadout';
const cafe=parseDocument(cafeRaw)!,yoru=parseDocument(yoruRaw)!,mugi=parseDocument(mugiRaw)!;
describe('original reservation and current exact preset presence are distinct',()=>{
 it('actual cafe original counter candidates registered but not placed; actual generated pastry/filtration stay separate',()=>{
  const ref=cafe.project.planningReference!,before=JSON.stringify(cafe);
  const counter=readPlanningAssetCause(cafe,ref,'counter',ref.origin.sourceLevelId)!;
  expect(counter.rows.map(r=>[r.backlogId,r.cause,r.placementCount])).toEqual([['BL-005','registered-not-placed',0],['BL-006','registered-not-placed',0]]);
  expect(readPlanningAssetCause(cafe,ref,'pastry',ref.origin.sourceLevelId)?.rows[0]).toMatchObject({cause:'generated-unregistered-reference',placementCount:null,visualHold:true});
  expect(readPlanningAssetCause(cafe,ref,'filtration',ref.origin.sourceLevelId)?.rows[0]).toMatchObject({cause:'generated-unregistered-reference',placementCount:null,visualHold:true});
  expect(counter.requirementFulfilled).toBe(false);expect(JSON.stringify(cafe)).toBe(before);
 });
 it('actual YORU original already places exact noodle and ticket candidates while immutable original gaps remain',()=>{
  const ref=yoru.project.planningReference!,before=JSON.stringify(yoru);
  for(const [key,model] of [['noodle','MRY-CL06'],['ticket','VT-B20']]){
   const row=readPlanningAssetCause(yoru,ref,key,ref.origin.sourceLevelId)!;
   expect(row.rows[0]).toMatchObject({model,cause:'placed-records',placementCount:1,...(key==='noodle'?{visualHold:true}:{historicalOcclusion:true})});
   expect(row.display).toBe('not-observed');expect(row.requirementFulfilled).toBe(false);
   expect(ref.gaps.find(g=>g.key===key)?.state).toBe('unplaced-reference');
  }
  expect(readPlanningAssetCause(yoru,ref,'hood',ref.origin.sourceLevelId)?.rows[0].cause).toBe('generated-unregistered-reference');
  expect(JSON.stringify(yoru)).toBe(before);
 });
 it('unmatched reference, absent ledger, wrong level, source-pending and unknown remain distinct; layer is not render proof',()=>{
  const ref=cafe.project.planningReference!;
  expect(mugi.project.planningReference).toBeUndefined();
  expect(readPlanningAssetCause(mugi,ref,'counter',ref.origin.sourceLevelId)).toBeNull();
  expect(readPlanningAssetCause(cafe,ref,'counter','other')).toBeNull();
  const modified={...ref,gaps:ref.gaps.map(g=>g.key==='counter'?{...g,backlogIds:['BL-042','BL-033','BL-999']}:g)};
  const matching={...cafe,project:{...cafe.project,planningReference:modified}};
  expect(readPlanningAssetCause(cafe,modified,'counter',ref.origin.sourceLevelId)).toBeNull();
  expect(readPlanningAssetCause(matching,modified,'counter',ref.origin.sourceLevelId)?.rows.map(r=>r.cause)).toEqual(['source-pending','support-review','unconfirmed']);
  const hidden={...cafe,viewSettings:{...cafe.viewSettings,layers:{...cafe.viewSettings.layers,fixtures:false}}};
  expect(readPlanningAssetCause(hidden,ref,'counter',ref.origin.sourceLevelId)).toMatchObject({fixtureLayer:'hidden-setting',display:'not-observed'});
 });
 it('compact accessible closed details render source candidate status; no auto placement or count fulfilment',()=>{
  const ref=yoru.project.planningReference!,data=readPlanningAssetCause(yoru,ref,'noodle',ref.origin.sourceLevelId)!;
  const html=renderToStaticMarkup(<PlanningAssetCauseReadout readout={data}/>);
  expect(html).toContain('候補現況（1）');expect(html).toContain('配置記録あり');expect(html).toContain('充足未判定');expect(html).toContain('実描画・視認性未確認');
  expect(html).not.toMatch(/<details[^>]*\sopen[= >]/);expect(html).not.toMatch(/<(button|input|select)\b/);
  expect(html).toContain('min-height:44px');
  expect(Object.values(PLANNING_ASSET_CAUSE_ROWS).filter(r=>r.kind==='registered'||r.kind==='candidate').every(r=>r.kind!=='registered'&&r.kind!=='candidate'||/^[a-f0-9]{64}$/.test(r.archiveSha))).toBe(true);
 });
});
