import {describe,expect,it} from 'vitest';
import type {Fixture,FloorplanDocument,Point} from '../types';
import {loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {planningGeometryKey} from './planningReservationReference';
import {fixtureSupportPlane} from './fixturePlacement';
import {UDS211W10_REFERENCE,UDS_BAKERY_ORIGINS,openUdsReferenceSession,evaluateUdsReference,udsReferenceGeometry,diagnoseUdsReferenceCollision} from './uds211w10TabletopReference';

async function load(id:string):Promise<FloorplanDocument>{
 let doc:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{doc=parseDocument(raw);return !!doc;})).toBe(true);
 if(!doc)throw Error('sample not loaded');return doc;
}
function session(doc:FloorplanDocument){
 const r=openUdsReferenceSession(doc,'level_ground');
 expect(r.state).toBe('ready-for-explicit-selection');
 if(r.state!=='ready-for-explicit-selection')throw Error('original session missing');
 return r.session;
}
const center={uMm:900,vMm:300,rotationDeg:0};
const box=(x:number,y:number,w:number,d:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
describe('BL039 exact original bakery source only; no normal fixture admission',()=>{
 it.each(Object.keys(UDS_BAKERY_ORIGINS))('verified %s, explicit host/pose, model and upper source FL, immutable output',async id=>{
  const doc=await load(id),before=JSON.stringify(doc),s=session(doc);
  expect(s.eligibleHostId).toBe('fixture-'+id+'-prep2');
  expect(s.sourceVersion).toBe(UDS_BAKERY_ORIGINS[id as keyof typeof UDS_BAKERY_ORIGINS].version);
  const host=doc.fixtures.find(f=>f.id===s.eligibleHostId)!;
  expect(fixtureSupportPlane(host)).toMatchObject({x:5.9,y:6.5,width:1.8,depth:.6,height:.85,rotation:0,strict:false});
  const input={selectedHostId:s.eligibleHostId,pose:center,acknowledgedReferenceOnly:false};
  expect(evaluateUdsReference(doc,'level_ground',s,{...input,selectedHostId:null})).toEqual({state:'hold',reason:'host-not-selected'});
  expect(evaluateUdsReference(doc,'level_ground',s,{...input,pose:null})).toEqual({state:'hold',reason:'invalid-pose'});
  const r=evaluateUdsReference(doc,'level_ground',s,input);
  expect(r.state).toBe('reference-only');if(r.state!=='reference-only')throw Error('geometry missing');
  expect(r.geometry.worldCenterMm).toEqual({x:6800,y:6800});
  expect(r.geometry.worldCornersMm).toEqual(box(6676,6665,248,270));
  expect(r.geometry.marginsMm).toEqual([776,776,165,165]);
  expect(r.geometry.bottomFlMm).toBe(850);expect(r.geometry.modelTopFlMm).toBe(1018);expect(r.geometry.sourceUpperTopFlMm).toBe(1025);
  expect(r.modelConflicts).toEqual([]);expect(r.sourceUpperOnlyConflicts).toEqual([]);expect(r.unknowns).toEqual([]);
  expect(r.diagnostics).toBe('no-positive-overlap-in-authored-envelope');expect(r.mayRecordReference).toBe(false);
  const ack=evaluateUdsReference(doc,'level_ground',s,{...input,acknowledgedReferenceOnly:true});
  expect(ack).toMatchObject({state:'reference-only',mayRecordReference:true,physicalSupportVerified:false,loadsVerified:false,measurementVerified:false,hygieneVerified:false,installationVerified:false,fulfillsDemand:false,contributesToBudget:false,admitsFixture:false});
  expect(ack).not.toHaveProperty('fixture');expect(ack).not.toHaveProperty('price');expect(ack).not.toHaveProperty('supportFixtureId');
  const gap=doc.project.planningReference!.gaps.find(g=>g.key==='scale');
  expect(gap).toMatchObject({state:'unplaced-reference',backlogIds:['BL-039']});expect(gap).not.toHaveProperty('rectMm');
  expect(JSON.stringify(doc)).toBe(before);
 });
 it('preserves separate source dimensions/registered static pose, unknown actual occupied and price',()=>{
  expect(UDS211W10_REFERENCE).toMatchObject({sku:'UDS-211W-10',registeredMm:[248,270,168],sourceHeightRangeMm:[168,175],sourceTrayMm:[230,230],sourceCapacityKg:10,sourceDisplayStepG:10,sourceMassKg:3.9,sourceActualOccupiedMm:null,sourcePriceExTaxYen:null});
 });
 it('strict 0.1mm and 0.1 degree: edge zero, negative 0.1, arbitrary angle, no clamping',()=>{
  expect(udsReferenceGeometry({uMm:124,vMm:135,rotationDeg:0})?.marginsMm).toEqual([0,1552,0,330]);
  expect(udsReferenceGeometry({uMm:123.9,vMm:135,rotationDeg:0})?.marginsMm[0]).toBeCloseTo(-.1,8);
  expect(udsReferenceGeometry({uMm:124,vMm:134.9,rotationDeg:0})?.marginsMm[2]).toBeCloseTo(-.1,8);
  const quarter=udsReferenceGeometry({uMm:135,vMm:124,rotationDeg:90})!;
  expect(quarter.marginsMm[0]).toBe(0);expect(quarter.marginsMm[2]).toBe(0);
  const angle=37.1,rad=angle*Math.PI/180,rotated=udsReferenceGeometry({...center,rotationDeg:angle})!;
  expect(rotated.marginsMm[0]).toBeCloseTo(900-(248*Math.cos(rad)+270*Math.sin(rad))/2,8);
  expect(rotated.marginsMm[2]).toBeCloseTo(300-(248*Math.sin(rad)+270*Math.cos(rad))/2,8);
  for(const pose of [{...center,uMm:900.01},{...center,vMm:NaN},{...center,uMm:Infinity},{...center,uMm:120000.1},{...center,rotationDeg:360},{...center,rotationDeg:-.1},{...center,rotationDeg:.01}])expect(udsReferenceGeometry(pose)).toBeNull();
 });
 it('model and source upper height collision distinct, positive XY/FL, touching and unknown states',()=>{
  const g=udsReferenceGeometry(center)!;
  const p=(id:string,x:number,flMm:readonly [number,number]|null,levelId='level_ground')=>({id,levelId,polygonMm:box(x,6700,100,100),flMm});
  expect(diagnoseUdsReferenceCollision(g,[
   p('model',6700,[1000,1030]),p('upper-only',6700,[1020,1040]),p('exact-model-top',6700,[1018,1025]),
   p('touch-below',6700,[0,850]),p('exact-source-top',6700,[1025,1050]),p('above',6700,[1050,1100]),
   p('plan-touch',6576,[900,1000]),p('tiny-positive',6576.1,[900,1000]),
   p('unknown-fl',6700,null),p('far-unknown',7000,null),p('other-level',6700,[900,1000],'level_upper'),
   {id:'bad-poly',levelId:'level_ground',polygonMm:null,flMm:null},
  ],'level_ground')).toEqual({modelConflicts:['model','tiny-positive'],sourceUpperOnlyConflicts:['exact-model-top','upper-only'],unknowns:['bad-poly','unknown-fl']});
  expect(diagnoseUdsReferenceCollision(g,[p('dup',6700,[0,850]),p('dup',6700,[0,850]),{id:'degenerate',levelId:'level_ground',polygonMm:box(6700,6700,0,1),flMm:[900,1000]}],'level_ground').unknowns).toEqual(['degenerate','dup']);
 });
 it('strict overhang negative 0.1 cannot record even acknowledged',async()=>{
  const doc=await load('bakery'),s=session(doc);
  const result=evaluateUdsReference(doc,'level_ground',s,{selectedHostId:s.eligibleHostId,pose:{uMm:123.9,vMm:135,rotationDeg:0},acknowledgedReferenceOnly:true});
  expect(result).toMatchObject({state:'reference-only',diagnostics:'outside-deck',mayRecordReference:false});
 });
 it('rejects edits/wrong host/other sample/level/forged baseline/type/asset/gap/source',async()=>{
  const fresh=await load('bakery'),s=session(fresh),input={selectedHostId:s.eligibleHostId,pose:center,acknowledgedReferenceOnly:true};
  expect(evaluateUdsReference(await load('bakery-mixer-line'),'level_ground',s,input)).toEqual({state:'hold',reason:'stale-session'});
  expect(evaluateUdsReference(fresh,'level_upper',s,input)).toEqual({state:'hold',reason:'stale-session'});
  expect(evaluateUdsReference(fresh,'level_ground',s,{...input,selectedHostId:'fixture-bakery-prep'})).toEqual({state:'hold',reason:'host-not-selected'});
  const patches:Partial<Fixture>[]=[{x:5.9001},{width:1.8001},{height:.8},{rotation:.1},{assetPresetId:'tanico-tre-wt150nb'},{model:'TRE-WT-180'},{manufacturer:'other'},{placementMode:'surface'},{supportFixtureId:'fake'},{phase:'demolish'},{adjustment:{kind:'custom-dimension',referencePresetId:'tanico-tre-wt180nb',reason:'edited'}}];
  for(const patch of patches){
   const edited=structuredClone(fresh);Object.assign(edited.fixtures.find(f=>f.id===s.eligibleHostId)!,patch);
   expect(evaluateUdsReference(edited,'level_ground',s,input)).toEqual({state:'hold',reason:'stale-session'});
  }
  const forged=structuredClone(fresh);forged.fixtures[0].x+=.1;
  forged.project.planningReference={...forged.project.planningReference!,baselineLayoutKey:planningGeometryKey(forged)};
  expect(openUdsReferenceSession(forged,'level_ground')).toMatchObject({state:'hold'});
  expect(evaluateUdsReference(forged,'level_ground',s,input)).toEqual({state:'hold',reason:'stale-session'});
  const duplicate=structuredClone(fresh);duplicate.fixtures.push({...duplicate.fixtures[0]});
  const badType=structuredClone(fresh);badType.fixtureTypes.find(t=>t.id===fresh.fixtures.find(f=>f.id===s.eligibleHostId)!.fixtureTypeId)!.assetModelId='fake';
  const badAsset=structuredClone(fresh);
  const hostType=fresh.fixtureTypes.find(t=>t.id===fresh.fixtures.find(f=>f.id===s.eligibleHostId)!.fixtureTypeId)!;
  badAsset.assets.find(a=>a.id===hostType.assetModelId)!.storageKey='indexeddb:external';
  const badGap=structuredClone(fresh);badGap.project.planningReference={...badGap.project.planningReference!,gaps:badGap.project.planningReference!.gaps.map(g=>g.key==='scale'?{...g,rectMm:[1,1,248,270] as const}:g)};
  const badVersion=structuredClone(fresh);badVersion.project.planningReference={...badVersion.project.planningReference!,origin:{...badVersion.project.planningReference!.origin,sourceVersion:'manifest-v1-fnv32-00000000-1'}};
  for(const doc of [duplicate,badType,badAsset,badGap,badVersion])expect(evaluateUdsReference(doc,'level_ground',s,input)).toEqual({state:'hold',reason:'stale-session'});
  const changedCost=structuredClone(fresh);changedCost.fixtures[0].unitCostYen=999;
  expect(evaluateUdsReference(changedCost,'level_ground',s,input)).toEqual({state:'hold',reason:'stale-session'});
  expect(openUdsReferenceSession(await load('ramen-quick'),'level_ground')).toMatchObject({state:'hold'});
 });
});
