import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import type {FloorplanDocument,Fixture,AssetModel,FixtureTypeDefinition} from '../types';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {deriveWalkthroughSourceLinkV1} from './walkthroughPlanV1';
import {fixtureSupportPlane} from './fixturePlacement';
import {inspectKzOptionalShelfPlanningV1,parseKzOptionalShelfPlanningRequestV1,KZ_OPTIONAL_SHELF_SOURCE_V1 as S,type KzOptionalShelfPlanningRequestV1 as Request} from './kzOptionalShelfPlanningV1';

const token=S.hostPresetId+'-0.1.0-near-'+S.hostNearSha256.slice(0,12),aid='builtin-'+token;
const sha=(b:Uint8Array)=>createHash('sha256').update(b).digest('hex');
const read=(p:string)=>new Uint8Array(readFileSync(p));
const encode=(o:unknown)=>new TextEncoder().encode(JSON.stringify(o));
const type:FixtureTypeDefinition={id:'type-black-board',name:'synthetic registered black board',model:S.hostSku,manufacturer:'ストア・エキスプレス',width:1.226,depth:.876,height:1.2,frontClearance:.9,sideClearance:.1,utilities:[],assetModelId:aid};
const asset:AssetModel={id:aid,storageKey:'builtin:'+token,name:'exact registered near',mimeType:'model/gltf-binary',byteLength:S.hostNearBytes,updatedAt:'2026-12-23T00:00:00.000Z'};
const host=(id:string,x:number):Fixture=>({id,name:'synthetic exact source host',model:S.hostSku,manufacturer:'ストア・エキスプレス',sourceUrl:S.hostSourceUrl,assetPresetId:S.hostPresetId,fixtureTypeId:type.id,shapeKey:'gondola-double-board-empty-static',levelId:'level_ground',kind:'shelf',phase:'new',placementMode:'floor',locked:false,color:'#303438',width:1.226,depth:.876,height:1.2,x,y:3.175,rotation:90});
function document():FloorplanDocument{return makeDocument({...createDefaultProject('convenience'),id:'synthetic-kz-shelf-reference',frontage:10.8,depth:9.6},[],[host('west',3.025),host('east',6.175)],[],{fixtureTypes:[{...type}],assets:[{...asset}]});}
async function input(d:FloorplanDocument=document()){
 const rawNative=encode(d),link=await deriveWalkthroughSourceLinkV1(d);expect(link).not.toBeNull();
 const r:Request={app:'floorplan-kz-optional-shelf-planning-reference',version:1,source:{projectId:d.project.id,documentVersion:4,profile:'native-v4-scene-no-view-time-sha256-v1',canonicalSha256:link!.sha256,rawNativeSha256:sha(rawNative)},shelfSku:S.shelfSku,hosts:[{fixtureId:'west',levelId:'level_ground',pose:{xMm:3025,yMm:3175,rotationDeg:90,widthMm:1226,depthMm:876,heightMm:1200},front:{count:2,topFlMm:null},rear:{count:2,topFlMm:null}},{fixtureId:'east',levelId:'level_ground',pose:{xMm:6175,yMm:3175,rotationDeg:90,widthMm:1226,depthMm:876,heightMm:1200},front:{count:2,topFlMm:null},rear:{count:2,topFlMm:null}}],route:{axis:'x',stationMm:3613,planningTargetWidthMm:1550},state:'planning-reference-only'};
 return {d,r,bytes:{rawNative,hostNear:read('src/assets/builtin/storeexpress-61-535-29-1-black-board-double-v0.1.0-near.glb'),shelfNear:read('src/lib/__fixtures__/kz-61-27-12-6-unmounted-near.glb')}};
}
const inspect=(i:Awaited<ReturnType<typeof input>>)=>inspectKzOptionalShelfPlanningV1(JSON.stringify(i.r),i.d,i.bytes);
const forbidden={mount:'HOLD_UNVERIFIED_INTERFACE',actualInstallEnvelopeMm:null,actualRouteClearanceMm:null,actualShelfCount:null,actualStockCount:null,actualLoad:null,quantityCommitted:0,budgetEffectYen:0,fixtureCreated:false,nativeAdmission:false,supportAdmission:false,physicalAdmission:false,rendererAdmission:false,videoAdmission:false,packageAdmission:false,fulfillsDemand:false,contributesToBudget:false,topFlMm:null};

describe('KZ optional black W120 shelf catalog planning only; synthetic native, exact actual raw test assets',()=>{
 it('explicit counts and opposite faces, nominal station and worst residual, mount always HOLD',async()=>{
  const i=await input(),prior=JSON.stringify(i.d),req=JSON.stringify(i.r),raw=sha(i.bytes.rawNative),r=await inspect(i);
  expect(r).toMatchObject({...forbidden,ok:true,state:'catalog-arithmetic-mount-hold-only',arithmetic:{selectedKitCount:8,requestedPlateCount:8,requestedBracketCount:16,grossPlateAreaMm2:3884760,catalogReferenceSumExTaxYen:23040,nominalBareWidthMm:2274,conditionalWorstWidthMm:2260,conditionalStationWidthMm:2260,conditionalWorstResidualMm:710,conditionalStationResidualMm:710,modelBracketInterference:{volumeMm3PerBracket:2362.1,volumeMm3PerPair:4724.2,actualMountDatum:null},sides:[{fixtureId:'west',facing:'front',selectedFacingCount:2,conditionalDepthMm:890,conditionalStationOverhangMm:7},{fixtureId:'east',facing:'rear',selectedFacingCount:2,conditionalDepthMm:890,conditionalStationOverhangMm:7}]}});
  expect(JSON.stringify(i.d)).toBe(prior);expect(JSON.stringify(i.r)).toBe(req);expect(sha(i.bytes.rawNative)).toBe(raw);expect(i.d.fixtures.every(f=>fixtureSupportPlane(f)===null&&f.supportFixtureId===undefined)).toBe(true);
 });
 it('non-facing requests do not narrow aisle and no per-level accumulation',async()=>{
  const i=await input();i.r.hosts[0].front.count=0;i.r.hosts[1].rear.count=0;i.r.hosts[0].rear.count=12;
  expect(await inspect(i)).toMatchObject({ok:true,...forbidden,arithmetic:{selectedKitCount:14,conditionalWorstWidthMm:2274,conditionalStationWidthMm:2274,sides:[{conditionalDepthMm:883},{conditionalDepthMm:883}]}});
 });
 it('station in body end but outside plate projection distinguishes conservative worst and exact station arithmetic',async()=>{
  const i=await input();i.r.route.stationMm=3010;
  expect(await inspect(i)).toMatchObject({ok:true,...forbidden,arithmetic:{conditionalWorstWidthMm:2260,conditionalStationWidthMm:2274,conditionalWorstResidualMm:710,conditionalStationResidualMm:724,sides:[{stationInPlateProjection:false},{stationInPlateProjection:false}]}});
  i.r.route.stationMm=2999;expect(await inspect(i)).toMatchObject({ok:false,issue:'invalid-route',...forbidden});
 });
 it('negative residual remains disclosed rather than placed or auto fixed',async()=>{
  const i=await input();i.r.route.planningTargetWidthMm=2300;
  expect(await inspect(i)).toMatchObject({ok:true,...forbidden,arithmetic:{conditionalWorstResidualMm:-40,conditionalStationResidualMm:-40}});
 });
 it('host order is not a facing assertion; same geometry yields same sorted sides',async()=>{
  const i=await input();const a=await inspect(i);i.r.hosts.reverse();expect(await inspect(i)).toEqual(a);
 });
 it('opposite orientation recomputes source-facing selection rather than assuming same face',async()=>{
  const d=document();d.fixtures[1]!.rotation=270;const i=await input(d);i.r.hosts[1].pose.rotationDeg=270;i.r.hosts[1].front.count=0;
  expect(await inspect(i)).toMatchObject({ok:true,arithmetic:{conditionalWorstWidthMm:2267,sides:[{facing:'front',selectedFacingCount:2},{facing:'front',selectedFacingCount:0}]}});
 });
 it('90 degree versus 0 degree host axis or non-overlap station rejected',async()=>{
  const i=await input();i.r.route.axis='y';expect(await inspect(i)).toMatchObject({ok:false,issue:'invalid-route',...forbidden});
 });
 it.each([{model:'61-26-5-1'},{width:.926},{width:1.2},{width:1.226001},{assetPresetId:'storeexpress-61-26-5-1-white-board-single'},{manufacturer:'other'},{placementMode:'surface'},{supportFixtureId:'other'},{hostWallId:'wall'},{phase:'demolish'},{fixtureTypeId:'unknown'},{sourceUrl:'other'}] as Partial<Fixture>[])('rejects wrong/edited host even with refreshed source pin %j',async(change)=>{
  const d=document();d.fixtures[0]={...d.fixtures[0]!,...change};const i=await input(d);expect(await inspect(i)).toMatchObject({ok:false,issue:'invalid-host',...forbidden});
 });
 it('rejects type asset replacement, duplicate host and existing native support child',async()=>{
  const mismatch=document();mismatch.fixtureTypes[0]!.width=1.2;expect(await inspect(await input(mismatch))).toMatchObject({ok:false,issue:'invalid-host'});
  const d=document();d.fixtureTypes[0]!.assetModelId='wrong';expect(await inspect(await input(d))).toMatchObject({ok:false,issue:'invalid-host'});
  const f=document();f.fixtures.push({...f.fixtures[0]!,id:'child',supportFixtureId:'west'});expect(await inspect(await input(f))).toMatchObject({ok:false,issue:'invalid-host'});
  const du=document();du.fixtures.push({...du.fixtures[0]!});expect(await inspect(await input(du))).toMatchObject({ok:false,issue:'invalid-host'});
 });
 it('raw bytes verified; hash-only missing/tampered shelf or host cannot yield arithmetic',async()=>{
  const i=await input();i.bytes.shelfNear[0]!^=1;expect(await inspect(i)).toMatchObject({ok:false,issue:'asset-mismatch',...forbidden});
  const j=await input();j.bytes.hostNear[0]!^=1;expect(await inspect(j)).toMatchObject({ok:false,issue:'asset-mismatch',...forbidden});
  const k=await input();k.bytes.shelfNear=new Uint8Array();expect(await inspect(k)).toMatchObject({ok:false,issue:'missing-evidence',...forbidden});
 });
 it('stale source and async live mutation fail closed; view/time profile remains intentionally excluded',async()=>{
  const i=await input();i.d.updatedAt='2099-01-01T00:00:00Z';i.d.viewSettings={...i.d.viewSettings,exposure:2};expect(await inspect(i)).toMatchObject({ok:true});
  i.d.fixtures[0]!.x+=.001;expect(await inspect(i)).toMatchObject({ok:false,issue:'stale-source'});
  const j=await input(),p=inspect(j);j.d.fixtures[0]!.x+=.001;expect(await p).toMatchObject({ok:false,issue:'stale-source'});
 });
 it('rejects explicit missing count/station, FL, scale, unsupported angle, wrong SKU and forged mount',async()=>{
  const {r}=await input();
  const edits=[{...r,shelfSku:'61-27-11-6'},{...r,route:{axis:'x',planningTargetWidthMm:1550}},{...r,hosts:[{...r.hosts[0],front:{topFlMm:null}},r.hosts[1]]},{...r,hosts:[{...r.hosts[0],front:{count:2,topFlMm:600}},r.hosts[1]]},{...r,hosts:[{...r.hosts[0],front:{count:13,topFlMm:null}},r.hosts[1]]},{...r,hosts:[{...r.hosts[0],front:{count:-1,topFlMm:null}},r.hosts[1]]},{...r,hosts:[{...r.hosts[0],front:{count:1.5,topFlMm:null}},r.hosts[1]]},{...r,hosts:[{...r.hosts[0],pose:{...r.hosts[0].pose,rotationDeg:45}},r.hosts[1]]},{...r,hosts:[r.hosts[0],r.hosts[0]]},{...r,hosts:r.hosts.map(h=>({...h,front:{count:0,topFlMm:null},rear:{count:0,topFlMm:null}}))},{...r,angleDeg:15},{...r,scale:.5},{...r,mount:'approved'}];
  for(const e of edits)expect(parseKzOptionalShelfPlanningRequestV1(JSON.stringify(e))).toBeNull();
 });
});
