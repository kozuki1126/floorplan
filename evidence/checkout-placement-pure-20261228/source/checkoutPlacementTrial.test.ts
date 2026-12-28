import {describe,it,expect} from 'vitest';
import type {FloorplanDocument} from '../types';
import {loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {CHECKOUT_TRIAL_SAMPLE_IDS,CHECKOUT_TRIAL_ROTATIONS,CHECKOUT_TRIAL_ORIGINAL_LODS,checkoutPlacementTrial,recheckCheckoutPlacementTrial,type CheckoutTrialRequest} from './checkoutPlacementTrial';
async function load(id:string):Promise<FloorplanDocument>{
 let doc:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{doc=parseDocument(raw);return doc!==null;})).toBe(true);
 if(!doc)throw Error('sample failed');return doc;
}
const req=(rotationDeg=0):CheckoutTrialRequest=>({gapKey:'cash',rotationDeg,activeLevelId:'level_ground',readOnly:false});
const clone=(d:FloorplanDocument)=>JSON.parse(JSON.stringify(d)) as FloorplanDocument;
describe('checkout existing registered white smalltop preview only exact 4 original CVS cash frames',()=>{
 it.each(CHECKOUT_TRIAL_SAMPLE_IDS)('%s explicit 4 cardinal angles and exact all source routes',async id=>{
  const d=await load(id),before=JSON.stringify(d),ref=d.project.planningReference!,existing=d.fixtures.filter(f=>f.model==='61-830-18-1');
  const oldPos=d.fixtures.filter(f=>f.assetPresetId==='teraoka-webspeeza-sl-s');
  expect(oldPos).toHaveLength(1);
  for(const rot of CHECKOUT_TRIAL_ROTATIONS){
   const r=checkoutPlacementTrial(d,req(rot));
   if(!r.candidate)throw Error(id+' '+rot+' '+(r.state==='hold'?r.reason:'missing'));
   expect(r.candidate).toMatchObject({presetId:'storeexpress-61-830-18-1-white-smalltop-open-h1100',model:'61-830-18-1',nominalMm:[1200,600,1100],modeledFixedMm:[1200,600,1100],centerMm:[1150,8075],unrotatedOriginMm:[550,7775],gapKey:'cash',rotationDeg:rot,levelId:'level_ground',staffTopMm:900,customerTopMm:1100,supportAllowed:false,quantityPreview:1,quantityCommitted:0,manufacturerPriceReferenceExTaxYen:93000,manufacturerPriceObservedJst:'2026-12-25',userUnitCostYen:null,actualOperationalEnvelope:null,fulfillsDemand:false,admitsFixture:false,contributesToBudget:false,physicalCertification:false});
   expect(r.candidate.residualMm).toEqual(rot%180===0?[500,50]:[1100,-550]);
   expect(r.candidate.projectedBoundsMm).toEqual(rot%180===0?[550,7775,1200,600]:[850,7475,600,1200]);
   expect(r.candidate.staffSideNormal).toEqual(rot===0?[0,-1]:rot===90?[1,0]:rot===180?[0,1]:[-1,0]);
   expect(r.candidate.customerSideNormal).toEqual(rot===0?[0,1]:rot===90?[-1,0]:rot===180?[0,-1]:[1,0]);
   if(rot%180===0){
    if(r.state!=='preview-only')throw Error(id+' '+rot+' '+r.reason);
    expect(r.inspection.blocked).toEqual([]);expect(r.actualRequiredClearanceMm).toBeNull();
    const routes=r.inspection.checks.filter(x=>x.kind==='route');
    const oracle=[['route:route1',Math.hypot(1550,5375)],['route:route2',2625],['route:route3',Math.hypot(5000,1575)],['route:route4',Math.hypot(450,325)]] as const;
    expect(routes.map(x=>x.id)).toEqual(oracle.map(x=>x[0]));
    routes.forEach((x,i)=>{expect(x.relation).toBe('separated');expect(x.blocked).toBe(false);expect(x.distanceMm).toBeCloseTo(oracle[i]![1],6);});
    const fixtureDistances=r.inspection.checks.filter(x=>x.kind==='fixture').map(x=>x.distanceMm!);
    expect(Math.min(...fixtureDistances)).toBeCloseTo(525,6);
    expect(r.inspection.checks.find(x=>x.id==='fixture:'+oldPos[0]!.id)?.distanceMm).toBeCloseTo(525,6);
    expect(recheckCheckoutPlacementTrial(d,req(rot),r).state).toBe('preview-only');
   }else expect(r).toMatchObject({state:'hold',reason:'outside-or-touching-reservation'});
  }
  expect(ref.gaps.filter(g=>g.key==='cash').map(g=>g.state)).toEqual(['unplaced-reference']);
  expect(d.fixtures.filter(f=>f.model==='61-830-18-1')).toEqual(existing);
  expect(d.fixtures.filter(f=>f.assetPresetId==='teraoka-webspeeza-sl-s')).toEqual(oldPos);
  expect(JSON.stringify(d)).toBe(before);
 });
 it('source native Near/Far and unadmitted original Mid are separate',()=>{
  expect(CHECKOUT_TRIAL_ORIGINAL_LODS.map(x=>[x.lod,x.triangles,x.bytes,x.runtime])).toEqual([['near',1832,85952,true],['mid',1104,55372,false],['far',416,24744,true]]);
 });
 it('rejects non-source, readonly, invalid separation, invalid angles, other keys and levels',async()=>{
  const d=await load('convenience');
  for(const r of [{...req(),readOnly:true},{...req(),activeLevelId:'other'},{...req(),gapKey:'freezer'},{...req(),rotationDeg:30},{...req(),rotationDeg:NaN},{...req(),minimumPlanSeparationMm:-1},{...req(),minimumPlanSeparationMm:NaN}])expect(checkoutPlacementTrial(d,r).state).toBe('hold');
  for(const id of ['cafe-compact','bakery','mini-super','apparel','ramen-quick'])expect(checkoutPlacementTrial(await load(id),req()).state).toBe('hold');
 });
 it('recheck fails stale request, exact document metadata, price, locks, asset, geometry and identity',async()=>{
  const d=await load('convenience-open-chilled-trial'),a=checkoutPlacementTrial(d,req()),before=JSON.stringify(d);
  expect(a.state).toBe('preview-only');
  for(const r of [req(180),{...req(),readOnly:true},{...req(),gapKey:'freezer'},{...req(),minimumPlanSeparationMm:2}])expect(recheckCheckoutPlacementTrial(d,r,a)).toEqual({state:'hold',reason:'stale-preview-reselect'});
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
  for(const mutate of mutations){const q=clone(d);mutate(q);expect(recheckCheckoutPlacementTrial(q,req(),a)).toEqual({state:'hold',reason:'stale-preview-reselect'});}
  expect(JSON.stringify(d)).toBe(before);
 });
 it('rejects forged source, duplicate IDs, edited original, removed original POS and no-clearance',async()=>{
  const d=await load('convenience'),dup=clone(d);dup.fixtures.push(dup.fixtures[0]!);expect(checkoutPlacementTrial(dup,req()).state).toBe('hold');
  const fake=clone(d);fake.project.planningReference={...fake.project.planningReference!,origin:{...fake.project.planningReference!.origin,sourceVersion:'manifest-v1-fnv32-00000000-1234'}};expect(checkoutPlacementTrial(fake,req()).state).toBe('hold');
  const edited=clone(d);edited.fixtures[0]!.x+=.001;expect(checkoutPlacementTrial(edited,req()).state).toBe('hold');
  const removed=clone(d);removed.fixtures=removed.fixtures.filter(x=>x.assetPresetId!=='teraoka-webspeeza-sl-s');expect(checkoutPlacementTrial(removed,req()).state).toBe('hold');
  const model=clone(d);model.fixtures.find(f=>f.assetPresetId==='teraoka-webspeeza-sl-s')!.model='wrong';expect(checkoutPlacementTrial(model,req()).state).toBe('hold');
  expect(checkoutPlacementTrial(d,{...req(),minimumPlanSeparationMm:10000})).toMatchObject({state:'hold',reason:'interference-touch-or-separation'});
 });
});
