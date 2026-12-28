import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import type {FloorplanDocument,Fixture} from '../types';
import {deriveWalkthroughSourceLinkV1} from './walkthroughPlanV1';
import {fixtureSupportPlane,isValidFixtureSupport} from './fixturePlacement';
import {CHECKOUT_REFERENCE_V1,inspectCheckoutSupportPlanningRefV1,parseCheckoutSupportPlanningRefV1,type CheckoutPlanningSourceBytesV1,type CheckoutSupportPlanningRefV1} from './checkoutSupportPlanningRefV1';

const read=(path:string)=>new Uint8Array(readFileSync(path));
const sha=(b:Uint8Array)=>createHash('sha256').update(b).digest('hex');
const encode=(x:unknown)=>new TextEncoder().encode(JSON.stringify(x));
const host:Fixture={id:'host-test',name:'BL005 synthetic host',kind:'counter',levelId:'level_ground',assetPresetId:CHECKOUT_REFERENCE_V1.host.presetId,manufacturer:'ストア・エキスプレス',model:'61-830-18-1',sourceUrl:'https://www.store-express.com/shop/g/g61-830-18-1/',shapeKey:'checkout-smalltop-open-reference',placementMode:'floor',x:2.95,y:3.45,width:1.2,depth:.6,height:1.1,rotation:0,color:'#e6e4df',phase:'new',locked:false};
const assets=()=>{
 const base='src/assets/builtin/';
 return {hostNear:read(base+'storeexpress-61-830-18-1-white-smalltop-open-h1100-v0.1.0-near.glb'),deviceNear:read(base+'toshibatec-qt300-15-white-max419-v0.1.1-near.glb'),hostCatalog:read('assets/catalog/storeexpress-61-830-18-1-white-smalltop-open-h1100.json'),deviceCatalog:read('assets/catalog/toshibatec-qt300-15-white-max419.json')};
};
const document=(h=host):FloorplanDocument=>{const d=makeDocument({...createDefaultProject('cafe'),id:'synthetic-checkout-reference'},[],[{...host}],[]);return {...d,fixtures:[{...h}]};};
async function inputs(d:FloorplanDocument=document(),h:Fixture=d.fixtures[0]!){
 const rawNative=encode(d),link=await deriveWalkthroughSourceLinkV1(d);expect(link).not.toBeNull();
 const bytes:CheckoutPlanningSourceBytesV1={rawNative,...assets()};
 const reference:CheckoutSupportPlanningRefV1={app:'floorplan-checkout-support-planning-reference',version:1,source:{projectId:d.project.id,documentVersion:4,profile:'native-v4-scene-no-view-time-sha256-v1',canonicalSha256:link!.sha256,rawNativeSha256:sha(rawNative)},host:{...CHECKOUT_REFERENCE_V1.host,fixtureId:h.id,levelId:h.levelId,pose:{xMm:2950,yMm:3450,rotationDeg:h.rotation,widthMm:1200,depthMm:600,heightMm:1100}},role:'staff-main-exposed',device:{...CHECKOUT_REFERENCE_V1.device,envelopeMm:[359,280,419]},poseLocalMm:{centerX:0,centerY:-100,rotationDeg:0},state:'planning-reference-only',limits:{load:'unknown',installation:'unknown',operation:'unknown',electrical:'unknown'}};
 return {reference,d,bytes};
}
const inspect=({reference,d,bytes}:Awaited<ReturnType<typeof inputs>>)=>inspectCheckoutSupportPlanningRefV1(JSON.stringify(reference),d,bytes);
const no={nativeAdmission:false,supportAdmission:false,fixtureCreated:false,physicalAdmission:false,rendererAdmission:false,videoAdmission:false,collision:'not-assessed',load:'unknown',installation:'unknown',operation:'unknown',electrical:'unknown'};

describe('checkout planning-only source-bound sidecar (synthetic document, actual registered raw assets)',()=>{
 it('exact P0 arithmetic replicated synthetically; original canonical, raw and support policy unchanged',async()=>{
  const i=await inputs(),before=JSON.stringify(i.d),raw=sha(i.bytes.rawNative),snapshot=JSON.stringify(i.reference);
  const r=await inspect(i);expect(r).toMatchObject({...no,ok:true,status:'reference-projection-contained-only',geometry:{planeLocalMm:[-577.8,-300,577.8,100],baseFlMm:900,topFlMm:1319,levelElevationMm:0,absoluteBaseMm:900,absoluteTopMm:1319,boundaryContact:false,deviceWorldMm:[{x:3370.5,y:3510},{x:3729.5,y:3510},{x:3729.5,y:3790},{x:3370.5,y:3790}],deviceScreenDirectionPlan:{x:0,y:-1}}});
  if(!r.ok)throw Error('expected reference arithmetic');expect(r.geometry.marginsMm.left).toBeCloseTo(398.3,9);expect(r.geometry.marginsMm.right).toBeCloseTo(398.3,9);expect(r.geometry.marginsMm.front).toBe(60);expect(r.geometry.marginsMm.rear).toBe(60);
  expect(JSON.stringify(i.d)).toBe(before);expect(JSON.stringify(i.reference)).toBe(snapshot);expect(sha(i.bytes.rawNative)).toBe(raw);expect(fixtureSupportPlane(host)).toBeNull();
  const child:Fixture={...host,id:'child-test',kind:'register',assetPresetId:CHECKOUT_REFERENCE_V1.device.presetId,shapeKey:'pos-compact-15-integrated-printer',manufacturer:'東芝テック',model:'QT-300',placementMode:'surface',supportFixtureId:host.id,width:.359,depth:.28,height:.419,x:3.3705,y:3.51};expect(isValidFixtureSupport([host,child],child,host)).toBe(false);
 });
 it('rejects customer lip by full depth, and rejects 0.1mm overhang without correction',async()=>{
  const i=await inputs();i.reference.role='customer-small-top';i.reference.poseLocalMm.centerY=200;
  expect(await inspect(i)).toMatchObject({...no,ok:false,issue:'overhang',geometry:{baseFlMm:1100,topFlMm:1519,marginsMm:{front:-40,rear:-40}}});
  i.reference.role='staff-main-exposed';i.reference.poseLocalMm.centerY=-160;expect(await inspect(i)).toMatchObject({...no,ok:true,geometry:{boundaryContact:true,marginsMm:{front:0}}});
  i.reference.poseLocalMm.centerY=-160.1;expect(await inspect(i)).toMatchObject({...no,ok:false,issue:'overhang'});
 });
 it.each([0,90,37.125,270])('host rotation %s deg transforms only world polygon, not local margins/FL',async(rotation)=>{
  const i=await inputs(document({...host,rotation}));i.d.levels[0]!.elevation=2.9;const j=await inputs(i.d),r=await inspect(j);
  expect(r).toMatchObject({...no,ok:true,geometry:{baseFlMm:900,topFlMm:1319,absoluteBaseMm:3800,absoluteTopMm:4219}});
  if(!r.ok)throw Error('rotation');const q=r.geometry.deviceWorldMm[0]!,a=rotation*Math.PI/180;expect(q.x).toBeCloseTo(3550-179.5*Math.cos(a)+240*Math.sin(a),9);expect(q.y).toBeCloseTo(3750-179.5*Math.sin(a)-240*Math.cos(a),9);
  expect(r.geometry.marginsMm.front).toBe(60);
 });
 it('device rotation recomputes full rectangle independently; not arbitrary scale',async()=>{
  const i=await inputs();i.reference.poseLocalMm.rotationDeg=90;expect(await inspect(i)).toMatchObject({...no,ok:true,geometry:{marginsMm:{front:20.5,rear:20.5},deviceScreenDirectionPlan:{x:1,y:0}}});
  i.reference.poseLocalMm.rotationDeg=45;expect(await inspect(i)).toMatchObject({...no,ok:false,issue:'overhang'});
 });
 it('changed pose/source/owner/raw digest rejects stale; view/time excluded by explicit profile',async()=>{
  const i=await inputs();const link=i.reference.source;
  i.d.viewSettings={...i.d.viewSettings,exposure:2};i.d.updatedAt='2099-01-01T00:00:00.000Z';expect(await inspect(i)).toMatchObject({ok:true});
  i.d.fixtures[0]!.x+=.001;expect(await inspect(i)).toMatchObject({...no,ok:false,issue:'stale-source'});i.d.fixtures[0]!.x=host.x;
  i.reference.source={...link,rawNativeSha256:'0'.repeat(64)};expect(await inspect(i)).toMatchObject({...no,ok:false,issue:'stale-source'});
  i.reference.source=link;i.d.project.id='other';expect(await inspect(i)).toMatchObject({...no,ok:false,issue:'stale-source'});
 });
 it.each(['hostNear','deviceNear','hostCatalog','deviceCatalog'] as const)('rejects actual %s raw tampering',async(k)=>{
  const i=await inputs();i.bytes[k][0]!^=1;expect(await inspect(i)).toMatchObject({...no,ok:false,issue:'asset-mismatch'});
 });
 it('raw asset hash only is not sufficient; missing/oversized bytes denied',async()=>{
  const i=await inputs();i.bytes.hostNear=new Uint8Array();expect(await inspect(i)).toMatchObject({...no,ok:false,issue:'source-unconfirmed'});
 });
 it.each([{phase:'demolish'},{width:1.1999},{height:1.1001},{placementMode:'surface'},{supportFixtureId:'other'},{hostWallId:'wall'},{adjustment:{kind:'custom-dimension',reason:'reference'}},{manufacturer:'other'},{assetPresetId:'legacy'},{shapeKey:'checkout-counter'}])('rejects forged host %j even if new source digest is valid',async(change)=>{
  const i=await inputs(document({...host,...change} as Fixture));expect(await inspect(i)).toMatchObject({...no,ok:false,issue:'invalid-host'});
 });
 it('duplicate host/level, existing child and short level fail closed',async()=>{
  const d=document();d.fixtures.push({...host});expect(await inspect(await inputs(d))).toMatchObject({...no,ok:false,issue:'invalid-host'});
  const e=document();e.levels.push({...e.levels[0]!});expect(await inspect(await inputs(e))).toMatchObject({...no,ok:false,issue:'invalid-host'});
  const f=document();f.fixtures.push({...host,id:'child',supportFixtureId:host.id});expect(await inspect(await inputs(f))).toMatchObject({...no,ok:false,issue:'invalid-host'});
  const g=document();g.levels[0]!.height=1.3;expect(await inspect(await inputs(g))).toMatchObject({...no,ok:false,issue:'height-outside-level'});
 });
 it('rejects unknown, forged role/device/size/native support fields and extra evidence authority',async()=>{
  const {reference:r}=await inputs();
  for(const v of [{...r,version:2},{...r,role:'under-lip'},{...r,host:{...r.host,nearSha256:'a'.repeat(64)}},{...r,device:{...r.device,presetId:'square-s145'}},{...r,device:{...r.device,envelopeMm:[265,271,419]}},{...r,device:{...r.device,scale:0.5}},{...r,supportFixtureId:'host-test'},{...r,limits:{...r.limits,load:'approved'}},{...r,poseLocalMm:{...r.poseLocalMm,centerY:-160.01}},{...r,planeLocalMm:[-999,-999,999,999]}])expect(parseCheckoutSupportPlanningRefV1(JSON.stringify(v)).ok).toBe(false);
 });
 it('live source mutation during asynchronous hash fails closed',async()=>{
  const i=await inputs(),pending=inspect(i);i.d.fixtures[0]!.x+=.001;expect(await pending).toMatchObject({...no,ok:false,issue:'stale-source'});
 });
});
