import {afterEach,describe,expect,it,vi} from 'vitest';
import {createHash} from 'node:crypto';
import type {Fixture,FloorplanDocument} from '../types';
import {createDefaultProject} from '../data/templates';
import {builtinAssetForPreset} from './builtinAssets';
import {makeDocument,parseDocument} from './storage';
import {jsonBlob,fixturesCsvBlob} from './exporters';
import {fixtureSupportPlane} from './fixturePlacement';
import {CHECKOUT_REFERENCE_V1} from './checkoutSupportPlanningRefV1';
import {admitCheckoutSupportSnapshotV1,inspectCheckoutSupportSnapshotV1} from './checkoutSupportSnapshotAdapterV1';

const h=CHECKOUT_REFERENCE_V1.host,asset=builtinAssetForPreset(h.presetId,'near',h.revision)!;
const host:Fixture={id:'host-test',name:'BL005 synthetic host',kind:'counter',levelId:'level_ground',assetPresetId:h.presetId,manufacturer:'ストア・エキスプレス',model:'61-830-18-1',sourceUrl:'https://www.store-express.com/shop/g/g61-830-18-1/',shapeKey:'checkout-smalltop-open-reference',placementMode:'floor',x:2.95,y:3.45,width:1.2,depth:.6,height:1.1,rotation:0,color:'#e6e4df',fixtureTypeId:'host-type',phase:'new',locked:false};
function source():FloorplanDocument{
 const raw=makeDocument({...createDefaultProject('cafe'),id:'synthetic-checkout-snapshot'},[],[{...host}],[],{fixtureTypes:[{id:'host-type',name:host.name,manufacturer:host.manufacturer,model:host.model,width:1.2,depth:.6,height:1.1,assetModelId:asset.id,frontClearance:.9,sideClearance:.1,utilities:[]}],assets:[{...asset}]});
 const parsed=parseDocument(JSON.stringify(raw));if(!parsed)throw Error('synthetic native parser source');return parsed;
}
const req=(role:'staff-main-exposed'|'customer-small-top'='staff-main-exposed')=>({activeLevelId:'level_ground',selectedFixtureIds:['host-test'],role});
const realFetch=globalThis.fetch.bind(globalThis);
function onlyDataFetch(){return vi.spyOn(globalThis,'fetch').mockImplementation(async(input,init)=>{
 if(typeof input!=='string'||!input.startsWith('data:'))throw Error('unexpected network I/O');
 return realFetch(input,init);
});}
const no={nativeAdmission:false,supportAdmission:false,fixtureCreated:false,physicalAdmission:false,rendererAdmission:false,videoAdmission:false};
afterEach(()=>vi.restoreAllMocks());
describe('current in-memory snapshot POS reference adapter; no native writes or remote URLs',()=>{
 it('strict assignment pure admission loads no bytes, exact selected host and registered unplaced device',()=>{
  const io=onlyDataFetch(),d=source(),before=JSON.stringify(d);
  expect(admitCheckoutSupportSnapshotV1(d,req())).toMatchObject({...no,ok:true,host:{fixtureId:'host-test',levelId:'level_ground',pose:{xMm:2950,yMm:3450,rotationDeg:0,widthMm:1200,depthMm:600,heightMm:1100}},hostStorageKey:asset.storageKey,deviceStorageKey:'builtin:toshibatec-qt300-15-white-max419-0.1.1-near-d3bf40ddd50f'});
  expect(io).not.toHaveBeenCalled();expect(JSON.stringify(d)).toBe(before);expect(fixtureSupportPlane(d.fixtures[0]!)).toBeNull();
 });
 it('actual registered two GLBs and exact catalog raw strings; current snapshot equals real JSON export-format bytes; both roles no design mutation',async()=>{
  const io=onlyDataFetch(),d=source(),before=JSON.stringify(d),raw=await jsonBlob(d).text(),csv=await fixturesCsvBlob(d).text();
  for(const role of ['staff-main-exposed','customer-small-top'] as const){
   const r=await inspectCheckoutSupportSnapshotV1(d,req(role),()=>true);
   expect(r).toMatchObject({...no,state:'reference-result',source:{kind:'current-in-memory-export-format-snapshot-not-import-original',label:'現在図面スナップショット（未保存）',rawNativeSha256:createHash('sha256').update(raw).digest('hex'),byteLength:new TextEncoder().encode(raw).length},fixtureId:'host-test',levelId:'level_ground',role,poseLocalMm:{centerX:0,centerY:role==='staff-main-exposed'?-100:200,rotationDeg:0}});
   if(r.state!=='reference-result')throw Error('current native snapshot not admitted: '+r.issue);
   if(role==='staff-main-exposed'){
    expect(r.inspection).toMatchObject({...no,ok:true,geometry:{baseFlMm:900,topFlMm:1319,marginsMm:{front:60,rear:60}}});
    expect(r.inspection.geometry?.marginsMm.left).toBeCloseTo(398.3,9);expect(r.inspection.geometry?.marginsMm.right).toBeCloseTo(398.3,9);
   }else expect(r.inspection).toMatchObject({...no,ok:false,issue:'overhang',geometry:{baseFlMm:1100,topFlMm:1519,marginsMm:{front:-40,rear:-40}}});
  }
  expect(io).toHaveBeenCalledTimes(4);expect(io.mock.calls.every(([url])=>typeof url==='string'&&url.startsWith('data:'))).toBe(true);
  expect(JSON.stringify(d)).toBe(before);expect(await jsonBlob(d).text()).toBe(raw);expect(await fixturesCsvBlob(d).text()).toBe(csv);expect(d.fixtures).toHaveLength(1);expect(d.assets).toHaveLength(1);
 });
 it.each(['no-host','wrong-level','multiple-selection','duplicate-fixture','duplicate-level','missing-type','duplicate-type','wrong-type-asset','wrong-type-model','wrong-type-width','missing-asset','duplicate-asset','duplicate-storage','wrong-storage','wrong-size','wrong-mime','edited-pose','edited-width','wrong-url','native-child','demolish'] as const)('fail closed without fetch or source write: %s',async(mode)=>{
  const io=onlyDataFetch(),d=source(),q=req(),f=d.fixtures[0]!,t=d.fixtureTypes[0]!,a=d.assets[0]!;
  switch(mode){
   case 'no-host':q.selectedFixtureIds=[];break;
   case 'wrong-level':q.activeLevelId='foreign';break;
   case 'multiple-selection':q.selectedFixtureIds.push('other');break;
   case 'duplicate-fixture':d.fixtures.push({...f});break;
   case 'duplicate-level':d.levels.push({...d.levels[0]!});break;
   case 'missing-type':f.fixtureTypeId=undefined;break;
   case 'duplicate-type':d.fixtureTypes.push({...t});break;
   case 'wrong-type-asset':t.assetModelId=builtinAssetForPreset(CHECKOUT_REFERENCE_V1.device.presetId,'near',CHECKOUT_REFERENCE_V1.device.revision)!.id;break;
   case 'wrong-type-model':t.model='other';break;
   case 'wrong-type-width':t.width=1.1999;break;
   case 'missing-asset':d.assets=[];break;
   case 'duplicate-asset':d.assets.push({...a});break;
   case 'duplicate-storage':d.assets.push({...a,id:'other'});break;
   case 'wrong-storage':a.storageKey='network';break;
   case 'wrong-size':a.byteLength--;break;
   case 'wrong-mime':a.mimeType='image/png';break;
   case 'edited-pose':f.x=2.95001;break;
   case 'edited-width':f.width=1.1999;break;
   case 'wrong-url':f.sourceUrl='https://example.invalid/';break;
   case 'native-child':d.fixtures.push({...f,id:'child',supportFixtureId:f.id});break;
   case 'demolish':f.phase='demolish';break;
  }
  const before=JSON.stringify(d);
  expect(admitCheckoutSupportSnapshotV1(d,q)).toMatchObject({...no,ok:false});
  expect(await inspectCheckoutSupportSnapshotV1(d,q,()=>true)).toMatchObject({...no,state:'hold'});
  expect(io).not.toHaveBeenCalled();expect(JSON.stringify(d)).toBe(before);
 });
 it('native parser would discard unsupported top-level field; current snapshot mismatch stops before assets',async()=>{
  const io=onlyDataFetch(),d=source();Object.assign(d,{forgedNativeExtra:'not part of parsed document'});const before=JSON.stringify(d);
  expect(admitCheckoutSupportSnapshotV1(d,req()).ok).toBe(true);
  expect(await inspectCheckoutSupportSnapshotV1(d,req(),()=>true)).toMatchObject({...no,state:'hold',issue:'snapshot-parser-mismatch'});
  expect(io).not.toHaveBeenCalled();expect(JSON.stringify(d)).toBe(before);
 });
 it('stale ownership preflight no loading; denied guard never produces reference',async()=>{
  const io=onlyDataFetch();expect(await inspectCheckoutSupportSnapshotV1(source(),req(),()=>false)).toMatchObject({...no,state:'hold',issue:'stale-source'});expect(io).not.toHaveBeenCalled();
 });
 it('same-owner mutation during delayed builtin data read yields stale; one active lease, no other read',async()=>{
  const d=source(),q=req();let release!:()=>void,started!:()=>void;
  const gate=new Promise<void>(r=>{release=r;}),entered=new Promise<void>(r=>{started=r;});
  const io=vi.spyOn(globalThis,'fetch').mockImplementation(async(input,init)=>{
   if(typeof input!=='string'||!input.startsWith('data:'))throw Error('unexpected network I/O');
   started();await gate;return realFetch(input,init);
  });
  const pending=inspectCheckoutSupportSnapshotV1(d,q,()=>true);await entered;
  expect(await inspectCheckoutSupportSnapshotV1(source(),req(),()=>true)).toMatchObject({...no,state:'hold',issue:'busy'});
  d.fixtures[0]!.x+=.001;release();expect(await pending).toMatchObject({...no,state:'hold',issue:'stale-source'});
  expect(io).toHaveBeenCalledTimes(1);
 });
 it('guard closes/replacement during first read; no stale metrics or second asset',async()=>{
  const d=source(),q=req();let valid=true;
  const io=vi.spyOn(globalThis,'fetch').mockImplementation(async(input,init)=>{
   if(typeof input!=='string'||!input.startsWith('data:'))throw Error('unexpected network I/O');
   valid=false;return realFetch(input,init);
  });
  expect(await inspectCheckoutSupportSnapshotV1(d,q,()=>valid)).toMatchObject({...no,state:'hold',issue:'stale-source'});
  expect(io).toHaveBeenCalledTimes(1);
 });
});
