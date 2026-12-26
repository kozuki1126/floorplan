import {describe,it,expect} from 'vitest';
import type {FloorplanDocument,Point} from '../types';
import {loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {NKB_WIDTH_ORIGINS} from './nkbWidthReservationComparison';
import {NKB_TRIAL_ORIGINAL_LODS,NKB_TRIAL_ROTATIONS,nkbTrialGeometryRelation,inspectNkbTrialBlockers,nkb120PlacementTrial,recheckNkb120PlacementTrial,type NkbTrialRequest} from './nkb120PlacementTrial';

async function load(id:string):Promise<FloorplanDocument>{
 let doc:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{doc=parseDocument(raw);return doc!==null;})).toBe(true);
 if(!doc)throw Error('sample failed');
 return doc;
}
const request=(gapKey='bread1',rotationDeg=0):NkbTrialRequest=>({gapKey,rotationDeg,activeLevelId:'level_ground',readOnly:false});
const rect=(x:number,y:number,w:number,d:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
const rotate=(p:Point[],cx:number,cy:number,deg:number)=>p.map(q=>({x:cx+(q.x-cx)*Math.cos(deg*Math.PI/180)-(q.y-cy)*Math.sin(deg*Math.PI/180),y:cy+(q.x-cx)*Math.sin(deg*Math.PI/180)+(q.y-cy)*Math.cos(deg*Math.PI/180)}));
const clone=(d:FloorplanDocument)=>JSON.parse(JSON.stringify(d)) as FloorplanDocument;
describe('NKB existing registered geometry preview only — 14 original frames × cardinal rotations',()=>{
 it.each(Object.keys(NKB_WIDTH_ORIGINS))('%s exact preview and negative rotated bounds',async id=>{
  const d=await load(id),before=JSON.stringify(d),r=d.project.planningReference!;
  const old=d.fixtures.filter(f=>f.model==='NKB-120');
  expect(old).toHaveLength(id==='bakery-nkb120-display-trial'?2:0);
  for(const [i,gap]of ['bread1','bread2'].entries()){
   for(const rot of NKB_TRIAL_ROTATIONS){
    const result=nkb120PlacementTrial(d,request(gap,rot));
    if(!result.candidate)throw Error(id+' '+gap+' '+rot+' '+(result.state==='hold'?result.reason:'missing'));
    expect(result.candidate).toMatchObject({model:'NKB-120',nominalMm:[1200,600,1500],modeledFixedMm:[1200,600,1500],centerMm:[1050,6825+i*2200],unrotatedOriginMm:[450,6525+i*2200],rotationDeg:rot,gapKey:gap,levelId:'level_ground',quantityPreview:1,quantityCommitted:0,manufacturerPriceYen:null,fulfillsDemand:false,admitsFixture:false,contributesToBudget:false,physicalCertification:false,actualOperationalEnvelope:null});
    expect(result.candidate.frontNormal).toEqual(rot===0?[0,-1]:rot===90?[1,0]:rot===180?[0,1]:[-1,0]);
    expect(result.candidate.residualMm).toEqual(rot%180===0?[200,50]:[800,-550]);
    expect(result.candidate.projectedBoundsMm).toEqual(rot%180===0?[450,6525+i*2200,1200,600]:[750,6225+i*2200,600,1200]);
    if(rot%180===0){
     if(result.state!=='preview-only')throw Error(id+' '+gap+' '+rot+' '+result.reason);
     expect(result.inspection.blocked).toEqual([]);
     // Exact built-in route IDs and distances; four source manifests have the additional route3.
     const hasThird=['bakery-workline-width-variants','bakery-equipment-line','bakery-mixer-line','bakery-mbk4-stand-trial'].includes(id);
     const routeOracle=[['route:route1',3775+i*2200],['route:route2',850],...(hasThird?[['route:route3',1425+i*2200]]:[])] as const;
     const actualRoutes=result.inspection.checks.filter(x=>x.kind==='route');
     expect(actualRoutes.map(x=>x.id)).toEqual(routeOracle.map(x=>x[0]));
     actualRoutes.forEach((route,j)=>{expect(route.relation).toBe('separated');expect(route.blocked).toBe(false);expect(route.distanceMm).toBeCloseTo(Number(routeOracle[j]![1]),6);});
     expect(Math.min(...actualRoutes.map(x=>x.distanceMm!))).toBeCloseTo(850,6);
     expect(Math.min(...result.inspection.checks.filter(x=>x.kind==='fixture').map(x=>x.distanceMm!))).toBeGreaterThanOrEqual(725-1e-6);
     expect(result.actualRequiredClearanceMm).toBeNull();
     expect(recheckNkb120PlacementTrial(d,request(gap,rot),result).state).toBe('preview-only');
    }else expect(result).toMatchObject({state:'hold',reason:'outside-or-touching-reservation'});
   }
  }
  expect(r.gaps.filter(g=>g.backlogIds.includes('BL-028')).map(g=>g.state)).toEqual(['unplaced-reference','unplaced-reference']);
  expect(d.fixtures.filter(f=>f.model==='NKB-120')).toEqual(old);
  expect(JSON.stringify(d)).toBe(before);
 });
 it('Near/Far runtime identity and unadmitted Mid original are separate',()=>{
  expect(NKB_TRIAL_ORIGINAL_LODS.map(x=>[x.lod,x.triangles,x.bytes,x.runtime])).toEqual([['near',1132,63396,true],['mid',864,50460,false],['far',488,32452,true]]);
 });
 it('rejects readonly, unknown rotations, unrelated gap, level, invalid separation and source',async()=>{
  const d=await load('bakery');
  for(const r of [{...request(),readOnly:true},{...request(),activeLevelId:'other'},{...request(),gapKey:'oven'},{...request(),rotationDeg:30},{...request(),rotationDeg:NaN},{...request(),minimumPlanSeparationMm:-1},{...request(),minimumPlanSeparationMm:NaN}])expect(nkb120PlacementTrial(d,r).state).toBe('hold');
  const other=await load('convenience');expect(nkb120PlacementTrial(other,request()).state).toBe('hold');
 });
 it('stale fingerprint includes price, lock, asset identity, source, timestamp, selected gap and angle',async()=>{
  const d=await load('bakery-nkb120-display-trial'),a=nkb120PlacementTrial(d,request()),before=JSON.stringify(d);
  expect(a.state).toBe('preview-only');
  for(const r of [request('bread2'),request('bread1',180),{...request(),readOnly:true},{...request(),minimumPlanSeparationMm:2}])expect(recheckNkb120PlacementTrial(d,r,a)).toEqual({state:'hold',reason:'stale-preview-reselect'});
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
  for(const mutate of mutations){const q=clone(d);mutate(q);expect(recheckNkb120PlacementTrial(q,request(),a)).toEqual({state:'hold',reason:'stale-preview-reselect'});}
  expect(JSON.stringify(d)).toBe(before);
 });
 it('rejects forged original scope, duplicate IDs and wrong native identity',async()=>{
  const d=await load('bakery-nkb120-display-trial');
  const duplicate=clone(d);duplicate.fixtures.push(duplicate.fixtures[0]!);expect(nkb120PlacementTrial(duplicate,request()).state).toBe('hold');
  const fake=clone(d);fake.project.planningReference={...fake.project.planningReference!,origin:{...fake.project.planningReference!.origin,sourceVersion:'manifest-v1-fnv32-00000000-1234'}};expect(nkb120PlacementTrial(fake,request()).state).toBe('hold');
  const asset=clone(d);const old=asset.fixtures.find(f=>f.model==='NKB-120')!,t=asset.fixtureTypes.find(f=>f.id===old.fixtureTypeId)!;asset.assets.find(a=>a.id===t.assetModelId)!.byteLength+=1;expect(nkb120PlacementTrial(asset,request()).state).toBe('hold');
  const model=clone(d);model.fixtures.find(f=>f.model==='NKB-120')!.model='NKB-90';expect(nkb120PlacementTrial(model,request()).state).toBe('hold');
  const clearance=nkb120PlacementTrial(d,{...request(),minimumPlanSeparationMm:10_000});expect(clearance).toMatchObject({state:'hold',reason:'interference-touch-or-separation'});
 });
});
describe('exact non-touch convex geometry, broad-phase not verdict',()=>{
 const a=rect(0,0,1,1);
 it('tiny overlap is not hidden, touch distinct, tiny separation retained',()=>{
  expect(nkbTrialGeometryRelation(a,rect(1-0.000001,0,1,1))).toMatchObject({relation:'overlapping',distanceMm:0});
  expect(nkbTrialGeometryRelation(a,rect(1,0,1,1))).toMatchObject({relation:'touching',distanceMm:0});
  const near=nkbTrialGeometryRelation(a,rect(1+0.000001,0,1,1));expect(near.relation).toBe('separated');expect(near.distanceMm).toBeCloseTo(.001,9);
 });
 it('rotated bounding overlap does not imply collision',()=>{
  const p=rotate(rect(.86,.86,1,1),1.36,1.36,45);
  const s=nkbTrialGeometryRelation(a,p);expect(s.broadPhase).toBe(true);expect(s.relation).toBe('separated');expect(s.distanceMm).toBeGreaterThan(0);
 });
 it('invalid and non-convex polygons fail closed; per-blocker distance and explicit separation',()=>{
  const bad=[{x:0,y:0},{x:1,y:1},{x:0,y:1},{x:1,y:0}];expect(nkbTrialGeometryRelation(a,bad).relation).toBe('invalid');
  const concave=[{x:0,y:0},{x:2,y:0},{x:1,y:.2},{x:2,y:2},{x:0,y:2}];expect(nkbTrialGeometryRelation(a,concave).relation).toBe('invalid');
  const b={id:'wall:w',kind:'wall' as const,polygon:rect(1.05,0,1,1)};
  expect(inspectNkbTrialBlockers(a,[b],40)?.blocked).toEqual([]);
  expect(inspectNkbTrialBlockers(a,[b],60)?.blocked).toHaveLength(1);
  expect(inspectNkbTrialBlockers(a,[b,b],0)).toBeNull();
  expect(inspectNkbTrialBlockers(a,[{...b,polygon:bad}],0)?.blocked).toHaveLength(1);
  expect(inspectNkbTrialBlockers(a,[{...b,polygon:rect(1,0,1,1)}],0)?.blocked).toHaveLength(1);
 });
});
