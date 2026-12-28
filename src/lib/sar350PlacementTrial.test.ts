import {describe,it,expect} from 'vitest';
import type {FloorplanDocument} from '../types';
import {loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {SAR350_TRIAL_SAMPLE_IDS,SAR350_TRIAL_ROTATIONS,SAR350_TRIAL_ORIGINAL_LODS,sar350PlacementTrial,recheckSar350PlacementTrial,type Sar350TrialRequest} from './sar350PlacementTrial';
async function load(id:string):Promise<FloorplanDocument>{
 let doc:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{doc=parseDocument(raw);return doc!==null;})).toBe(true);
 if(!doc)throw Error('sample failed');return doc;
}
const req=(rotationDeg=180):Sar350TrialRequest=>({gapKey:'chilled',rotationDeg,activeLevelId:'level_ground',readOnly:false});
const clone=(d:FloorplanDocument)=>JSON.parse(JSON.stringify(d)) as FloorplanDocument;
describe('existing native SAR-350TVC single-case preview only, exact five chilled source runs',()=>{
 it.each(SAR350_TRIAL_SAMPLE_IDS)('%s four angles / source route1 facing / exact no-touch blockers',async id=>{
  const d=await load(id),before=JSON.stringify(d),r=d.project.planningReference!,cvs=id==='convenience';
  const existing=d.fixtures.filter(f=>f.assetPresetId==='panasonic-sar350tvc-open-three-shelf-glass-sides');
  const center=cvs?[7500,675]:[9150,4525],origin=cvs?[7055,375]:[8705,4225];
  for(const rot of SAR350_TRIAL_ROTATIONS){
   const a=sar350PlacementTrial(d,req(rot));
   if(!a.candidate)throw Error(id+' '+rot+' '+(a.state==='hold'?a.reason:'missing'));
   expect(a.candidate).toMatchObject({presetId:'panasonic-sar350tvc-open-three-shelf-glass-sides',model:'SAR-350TVC',nominalMm:[890,600,1500],modeledFixedMm:[890,600,1500],centerMm:center,unrotatedOriginMm:origin,rotationDeg:rot,gapKey:'chilled',levelId:'level_ground',sourceRouteSideNormal:[0,1],frontFacesSourceRoute:rot===180,shelfCount:3,supportAllowed:false,coolingVerified:false,actualInstallationEnvelopeMm:null,actualTemperatureRequirementC:null,actualCapacityRequirementL:null,actualPowerRequirementW:null,manufacturerPriceReferenceExTaxYen:1373000,manufacturerPriceObservedJst:'2026-12-26',userUnitCostYen:null,actualOperationalEnvelope:null,quantityPreview:1,quantityCommitted:0,fulfillsDemand:false,admitsFixture:false,contributesToBudget:false,physicalCertification:false});
   expect(a.candidate.frontNormal).toEqual(rot===0?[0,-1]:rot===90?[1,0]:rot===180?[0,1]:[-1,0]);
   expect(a.candidate.residualMm).toEqual(rot%180===0?(cvs?[7510,250]:[7610,350]):(cvs?[7800,-40]:[7900,60]));
   expect(a.candidate.projectedBoundsMm).toEqual(rot%180===0?(cvs?[7055,375,890,600]:[8705,4225,890,600]):(cvs?[7200,230,600,890]:[8850,4080,600,890]));
   if(rot===180){
    if(a.state!=='preview-only')throw Error(id+' '+rot+' '+a.reason);
    expect(a.inspection.blocked).toEqual([]);expect(a.actualRequiredClearanceMm).toBeNull();
    const routes=a.inspection.checks.filter(x=>x.kind==='route');
    const oracle=cvs?[['route:route1',175],['route:route2',Math.hypot(1405,1475)],['route:route3',1475],['route:route4',5275]]:[['route:route1',275],['route:route2',Math.hypot(1605,1275)],['route:route3',1275],['route:route4',Math.hypot(1855,1275)],['route:route5',7275]];
    expect(routes.map(x=>x.id)).toEqual(oracle.map(x=>x[0]));routes.forEach((x,i)=>{expect(x.relation).toBe('separated');expect(x.blocked).toBe(false);expect(x.distanceMm).toBeCloseTo(Number(oracle[i]![1]),6);});
    const distances=a.inspection.checks.filter(x=>x.kind==='fixture').map(x=>x.distanceMm!);
    expect(Math.min(...distances)).toBeCloseTo(cvs?1559.2466129512675:1454.7336525976154,6);
    expect(recheckSar350PlacementTrial(d,req(),a).state).toBe('preview-only');
   }else expect(a).toMatchObject({state:'hold',reason:cvs&&rot%180===90?'outside-or-touching-reservation':'source-run-front-orientation'});
  }
  expect(r.gaps.filter(g=>g.key==='chilled').map(g=>g.state)).toEqual(['unplaced-reference']);
  expect(d.fixtures.filter(f=>f.assetPresetId==='panasonic-sar350tvc-open-three-shelf-glass-sides')).toEqual(existing);
  expect(JSON.stringify(d)).toBe(before);
 });
 it('keeps original near/far runtime identities and raw MID manifest distinct; no renderer expansion',()=>{
  expect(SAR350_TRIAL_ORIGINAL_LODS.map(x=>[x.lod,x.triangles,x.bytes,x.runtime])).toEqual([['near',1242,66852,true],['mid',890,50984,false],['far',494,31132,true]]);
 });
 it('rejects derived nine-SAR alternative with no chilled gap and deli island source; no automatic fulfillment',async()=>{
  const d=await load('convenience-open-chilled-trial'),before=JSON.stringify(d);
  expect(d.fixtures.filter(f=>f.assetPresetId==='panasonic-sar350tvc-open-three-shelf-glass-sides')).toHaveLength(9);
  expect(d.project.planningReference?.gaps.some(x=>x.key==='chilled')).toBe(false);expect(sar350PlacementTrial(d,req()).state).toBe('hold');
  expect(JSON.stringify(d)).toBe(before);
  const mini=await load('mini-super');expect(sar350PlacementTrial(mini,{...req(),gapKey:'deli'}).state).toBe('hold');
 });
 it('rejects unrelated/readonly/unknown rotation/invalid separation/level',async()=>{
  const d=await load('convenience');
  for(const r of [{...req(),readOnly:true},{...req(),activeLevelId:'other'},{...req(),gapKey:'freezer'},{...req(),rotationDeg:30},{...req(),rotationDeg:NaN},{...req(),minimumPlanSeparationMm:-1},{...req(),minimumPlanSeparationMm:NaN}])expect(sar350PlacementTrial(d,r).state).toBe('hold');
  for(const id of ['cafe-compact','bakery','apparel','ramen-quick'])expect(sar350PlacementTrial(await load(id),req()).state).toBe('hold');
 });
 it('exact same source and full document recheck rejects stale price, geometry, lock, timestamp and request',async()=>{
  const d=await load('mini-super-mpr3-receiving-trial'),p=sar350PlacementTrial(d,req()),before=JSON.stringify(d);
  expect(p.state).toBe('preview-only');
  for(const r of [req(0),{...req(),readOnly:true},{...req(),gapKey:'deli'},{...req(),minimumPlanSeparationMm:2}])expect(recheckSar350PlacementTrial(d,r,p)).toEqual({state:'hold',reason:'stale-preview-reselect'});
  const mutations=[
   (q:FloorplanDocument)=>{q.updatedAt='2000-01-01T00:00:00.000Z';},
   (q:FloorplanDocument)=>{q.fixtures[0]!.unitCostYen=1234;},
   (q:FloorplanDocument)=>{q.levels[0]!.locked=true;},
   (q:FloorplanDocument)=>{q.assets[0]!.byteLength+=1;},
   (q:FloorplanDocument)=>{q.fixtureTypes[0]!.unitCostYen=1234;},
   (q:FloorplanDocument)=>{q.fixtures[0]!.x+=.001;},
   (q:FloorplanDocument)=>{q.fixtures[0]!.manufacturer='wrong';},
   (q:FloorplanDocument)=>{q.fixtures[0]!.width=NaN;},
  ];
  for(const mutate of mutations){const q=clone(d);mutate(q);expect(recheckSar350PlacementTrial(q,req(),p)).toEqual({state:'hold',reason:'stale-preview-reselect'});}
  expect(JSON.stringify(d)).toBe(before);
 });
 it('forged origin, duplicate identity, changed current fixture, wrong model and clearance request fail closed',async()=>{
  const d=await load('mini-super'),duplicate=clone(d);duplicate.fixtures.push(duplicate.fixtures[0]!);expect(sar350PlacementTrial(duplicate,req()).state).toBe('hold');
  const fake=clone(d);fake.project.planningReference={...fake.project.planningReference!,origin:{...fake.project.planningReference!.origin,sourceVersion:'manifest-v1-fnv32-00000000-1234'}};expect(sar350PlacementTrial(fake,req()).state).toBe('hold');
  const modified=clone(d);modified.fixtures[0]!.x+=.001;expect(sar350PlacementTrial(modified,req()).state).toBe('hold');
  const wrong=clone(d);wrong.fixtures[0]!.assetPresetId='panasonic-sar450tvc-unknown';expect(sar350PlacementTrial(wrong,req()).state).toBe('hold');
  expect(sar350PlacementTrial(d,{...req(),minimumPlanSeparationMm:10000})).toMatchObject({state:'hold',reason:'interference-touch-or-separation'});
 });
});
