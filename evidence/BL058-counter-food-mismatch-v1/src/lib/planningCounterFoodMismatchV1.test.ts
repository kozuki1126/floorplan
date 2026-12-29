import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {readPlanningCounterFoodMismatchV1 as read} from './planningCounterFoodMismatchV1';
import {readPlanningAssetCause} from './planningAssetCauseReadoutV1';
import {FIXTURE_ASSET_PRESETS} from '../data/fixtureAssets';
import {parseDocument} from './storage';
const paths=['business-samples.json','convenience-open-chilled-trial.json','convenience-board-gondola-trial.json','convenience-mrs060-closed-freezer-trial.json'];
function build(path:string){
 const row=JSON.parse(readFileSync('assets/samples/'+path,'utf8'));
 const s=(row.scenes?.find((x:BusinessSampleManifest)=>x.id==='convenience')??row) as BusinessSampleManifest;
 const result=buildBusinessSampleDocument(s);
 expect(result.diagnostics.issues).toEqual([]);
 return result.document;
}
describe('SC60L-3 original four native reservation metadata, supplemental read only',()=>{
 it('four actual manifest-built native documents preserve exact original records and diagnose function mismatch',()=>{
  const counts:number[]=[];
  for(const path of paths){
   const doc=build(path),ref=doc.project.planningReference!,before=JSON.stringify(doc);
   counts.push(doc.fixtures.length);
   expect(read(doc,ref,'warmer','level_ground')).toMatchObject({classification:'historical-function-mismatch-generated-unregistered',originalBacklogId:'BL-023',originalModel:'MGF-18K',candidateBacklogId:'BL-058',candidateModel:'SC60L-3',layoutStatus:'original-layout',closedStaticChassisMm:[610,456,622],actualInstalledEnvelopeMm:null,reservedRectMm:null,host:null,fit:null,placement:null,quantity:null,visual:'HOLD',requirementFulfilled:false,contributesToBudget:false,renderVisibility:'not-observed'});
   expect(ref.gaps.find(g=>g.key==='warmer')).toMatchObject({state:'unplaced-reference',backlogIds:['BL-023']});
   expect(readPlanningAssetCause(doc,ref,'warmer','level_ground')?.rows).toMatchObject([{backlogId:'BL-023',cause:'unconfirmed'}]);
   expect(JSON.stringify(doc)).toBe(before);
  }
  expect(counts).toEqual([30,39,33,34]);expect(FIXTURE_ASSET_PRESETS.some(p=>p.model==='SC60L-3')).toBe(false);
 });
 it('no extrapolation to linked mirror, later KZ, native LOCAL MART, other selected key or other level',()=>{
  const linked=build('business-samples-linked.json'),kz=build('convenience-kz-pilot.json'),doc=build(paths[0]!);
  const native=parseDocument(readFileSync('assets/samples/fictional-projects/localmart-original.floorplan.json','utf8'))!;
  expect(native.project.planningReference).toBeUndefined();
  for(const other of [linked,kz])expect(read(other,other.project.planningReference!,'warmer','level_ground')).toBeNull();
  expect(read(native,doc.project.planningReference!,'warmer','level_ground')).toBeNull();
  expect(read(doc,doc.project.planningReference!,'cash','level_ground')).toBeNull();
  expect(read(doc,doc.project.planningReference!,'warmer','other')).toBeNull();
 });
 it('altered or mismatched metadata, presence of a native candidate, or changed source version cannot create supplemental authority',()=>{
  const doc=build(paths[0]!),ref=doc.project.planningReference!;
  const altered={...ref,gaps:ref.gaps.map(g=>g.key==='warmer'?{...g,backlogIds:['BL-058']}:g)};
  expect(read(doc,altered,'warmer','level_ground')).toBeNull();
  expect(read({...doc,project:{...doc.project,planningReference:altered}},altered,'warmer','level_ground')).toBeNull();
  const changedVersion={...ref,origin:{...ref.origin,sourceVersion:'manifest-v1-fnv32-00000000-8469'}};
  expect(read({...doc,project:{...doc.project,planningReference:changedVersion}},changedVersion,'warmer','level_ground')).toBeNull();
  const withCandidate={...doc,fixtures:[...doc.fixtures,{...doc.fixtures[0]!,id:'sc60-explicit',model:'SC60L-3'}]};
  expect(read(withCandidate,ref,'warmer','level_ground')).toBeNull();
  const edited={...doc,fixtures:doc.fixtures.map((f,i)=>i===0?{...f,x:f.x+.01}:f)};
  expect(read(edited,ref,'warmer','level_ground')).toMatchObject({layoutStatus:'edited-layout',fit:null,placement:null,requirementFulfilled:false});
 });
});
