import { describe, expect, it } from 'vitest';
import type { FloorplanDocument, Point } from '../types';
import { loadBusinessSample } from './businessSampleLibrary';
import { parseDocument } from './storage';
import { NOODLE_RAMEN_SOURCE_VERSIONS } from './noodlePlanningComparison';
import { SWD15A_REFERENCE, openSwdReferenceSession, evaluateSwdReference, swdReferenceGeometry, diagnoseSwdReferenceCollision } from './swd15aTabletopReference';
async function load(id:string):Promise<FloorplanDocument>{
 let doc:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{doc=parseDocument(raw);return !!doc;})).toBe(true);
 if(!doc)throw Error('sample not loaded');return doc;
}
function session(doc:FloorplanDocument){
 const r=openSwdReferenceSession(doc,'level_ground');
 expect(r.state).toBe('ready-for-explicit-selection');
 if(r.state!=='ready-for-explicit-selection')throw Error('original session missing');
 return r.session;
}
const center={uMm:900,vMm:300,rotationDeg:0};
const box=(x:number,y:number,w:number,d:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
describe('SWD15A reference-only tabletop geometric experiment, no asset admission',()=>{
 it.each(Object.keys(NOODLE_RAMEN_SOURCE_VERSIONS))('exact source %s: explicit selected host and position, no writes',async id=>{
  const doc=await load(id),before=JSON.stringify(doc),s=session(doc);
  expect(s.eligibleHostId).toBe('fixture-'+id+'-prep');
  const host=doc.fixtures.find(f=>f.id===s.eligibleHostId)!;
  expect([host.assetPresetId,host.x,host.y,host.width,host.depth,host.height,host.rotation]).toEqual(['tanico-tre-wt180nb',2.55,.25,1.8,.6,.85,0]);
  const input={selectedHostId:s.eligibleHostId,pose:center,acknowledgedReferenceOnly:false};
  expect(evaluateSwdReference(doc,'level_ground',s,{...input,selectedHostId:null})).toEqual({state:'hold',reason:'host-not-selected'});
  expect(evaluateSwdReference(doc,'level_ground',s,{...input,pose:null})).toEqual({state:'hold',reason:'invalid-pose'});
  const r=evaluateSwdReference(doc,'level_ground',s,input);
  expect(r.state).toBe('reference-only');if(r.state!=='reference-only')throw Error('geometry missing');
  expect(r.geometry.worldCenterMm).toEqual({x:3450,y:550});
  expect(r.geometry.worldCornersMm).toEqual(box(3260.5,361,379,378));
  expect(r.geometry.marginsMm).toEqual([710.5,710.5,111,111]);
  expect(r.geometry.bottomFlMm).toBe(850);expect(r.geometry.topFlMm).toEqual({nominal:1400,projectedCad:1409,conservative:1410});
  expect(r.conflicts).toEqual([]);expect(r.unknowns).toEqual([]);
  expect(r.diagnostics).toBe('no-positive-overlap-in-authored-envelope');
  expect(r.mayRecordReference).toBe(false);
  const ack=evaluateSwdReference(doc,'level_ground',s,{...input,acknowledgedReferenceOnly:true});
  expect(ack).toMatchObject({state:'reference-only',mayRecordReference:true,physicalSupportVerified:false,loadsVerified:false,thermalAndUtilityVerified:false,installationVerified:false,fulfillsDemand:false,contributesToBudget:false,admitsFixture:false});
  expect(ack).not.toHaveProperty('fixture');expect(ack).not.toHaveProperty('price');expect(ack).not.toHaveProperty('supportFixtureId');
  expect(doc.project.planningReference!.gaps.find(g=>g.key==='soup')).toMatchObject({state:'unplaced-reference',backlogIds:['BL-036']});
  expect(doc.project.planningReference!.gaps.find(g=>g.key==='soup')).not.toHaveProperty('rectMm');
  expect(JSON.stringify(doc)).toBe(before);
 });
 it('separates source dimensions, preserved projected envelope and conservative box, with physical uncertainty',()=>{
  expect(SWD15A_REFERENCE).toMatchObject({effectiveLitres:14,dispenseMethod:'manual-lever',catalogue:'https://cd.n-sen.com/catalog.pdf#page=17',nominalMm:[330,355,550],projectedCadMm:[378.98,377.5,559],conservativeBoxMm:[379,378,560],actualMaximumVerified:false,exactPhotoAndManualVerified:false,physicalSupportVerified:false,installationVerified:false});
 });
 it('strict 0.1mm and 0.1deg: exact edge, negative 0.1, rotated box, no rounding or clamping',()=>{
  expect(swdReferenceGeometry({uMm:189.5,vMm:189,rotationDeg:0})?.marginsMm).toEqual([0,1421,0,222]);
  expect(swdReferenceGeometry({uMm:189.4,vMm:189,rotationDeg:0})?.marginsMm[0]).toBeCloseTo(-.1,8);
  const g=swdReferenceGeometry({...center,rotationDeg:90})!;
  expect(g.marginsMm[0]).toBeCloseTo(711,8);expect(g.marginsMm[2]).toBeCloseTo(110.5,8);
  const oblique=swdReferenceGeometry({...center,rotationDeg:30.1})!;
  expect(oblique.marginsMm[0]).toBeCloseTo(900-(379*Math.cos(30.1*Math.PI/180)+378*Math.sin(30.1*Math.PI/180))/2,8);
  for(const pose of [{...center,uMm:900.01},{...center,vMm:NaN},{...center,rotationDeg:360},{...center,rotationDeg:-.1},{...center,rotationDeg:.01}])expect(swdReferenceGeometry(pose)).toBeNull();
 });
 it('separates positive plan and FL overlap, exact plane contact, unknown FL and malformed geometry',()=>{
  const g=swdReferenceGeometry(center)!;
  const p=(id:string,x:number,flMm:readonly [number,number]|null,levelId='level_ground')=>({id,levelId,polygonMm:box(x,380,100,100),flMm});
  expect(diagnoseSwdReferenceCollision(g,[
   p('known-conflict',3300,[1000,1100]),
   p('touch-below',3300,[0,850]),p('touch-above',3300,[1410,1450]),
   p('above',3300,[1500,1700]),p('unknown',3300,null),
   p('plan-contact',3160.5,[1000,1200]),p('tiny-positive',3160.6,[1000,1200]),
   p('other-level',3300,[1000,1200],'level_upper'),
   p('unknown-far',3700,null),{id:'geometry-unknown',levelId:'level_ground',polygonMm:null,flMm:null},
  ],'level_ground')).toEqual({conflicts:['known-conflict','tiny-positive'],unknowns:['geometry-unknown','unknown']});
 });
 it('outside deck cannot record even on acknowledgment, no clamp',async()=>{
  const doc=await load('ramen-quick'),s=session(doc),r=evaluateSwdReference(doc,'level_ground',s,{selectedHostId:s.eligibleHostId,pose:{uMm:189.4,vMm:189,rotationDeg:0},acknowledgedReferenceOnly:true});
  expect(r).toMatchObject({state:'reference-only',diagnostics:'outside-deck',mayRecordReference:false});
  if(r.state==='reference-only')expect(r.geometry.marginsMm[0]).toBeCloseTo(-.1,8);
 });
 it('rejects stale sample, wrong active level, wrong explicit host, geometry or identity edited',async()=>{
  const fresh=await load('ramen-quick'),s=session(fresh),input={selectedHostId:s.eligibleHostId,pose:center,acknowledgedReferenceOnly:true};
  const other=await load('ramen-fryer-extension');
  expect(evaluateSwdReference(other,'level_ground',s,input)).toEqual({state:'hold',reason:'stale-session'});
  expect(evaluateSwdReference(fresh,'level_upper',s,input)).toEqual({state:'hold',reason:'stale-session'});
  expect(evaluateSwdReference(fresh,'level_ground',s,{...input,selectedHostId:'fixture-other-prep'})).toEqual({state:'hold',reason:'host-not-selected'});
  for(const patch of [{x:2.551},{height:.8},{rotation:90},{assetPresetId:'tanico-tre-wt150nb'},{model:'TRE-WT-180'},{placementMode:'surface' as const},{supportFixtureId:'fake'},{phase:'demolish' as const}]){
   const edited=structuredClone(fresh);Object.assign(edited.fixtures.find(f=>f.id===s.eligibleHostId)!,patch);
   expect(evaluateSwdReference(edited,'level_ground',s,input)).toEqual({state:'hold',reason:'stale-session'});
  }
  const forged=structuredClone(fresh);forged.fixtures.push({...forged.fixtures.find(f=>f.id===s.eligibleHostId)!});
  expect(evaluateSwdReference(forged,'level_ground',s,input)).toEqual({state:'hold',reason:'stale-session'});
  const changedCost=structuredClone(fresh);changedCost.fixtures[0].unitCostYen=999;
  expect(evaluateSwdReference(changedCost,'level_ground',s,input)).toEqual({state:'hold',reason:'stale-session'});
  expect(openSwdReferenceSession(await load('bakery-mixer-line'),'level_ground')).toEqual({state:'hold',reason:'source-or-layout-unverified'});
 });
});
