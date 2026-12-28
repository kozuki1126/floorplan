import {afterEach,describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import type {FloorplanDocument,Fixture} from '../types';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from '../lib/storage';
import {builtinAssetForPreset} from '../lib/builtinAssets';
import {jsonBlob,fixturesCsvBlob} from '../lib/exporters';
import {fixtureSupportPlane} from '../lib/fixturePlacement';
import {KZ_OPTIONAL_SHELF_SOURCE_V1 as S} from '../lib/kzOptionalShelfPlanningV1';
import {inspectKzShelfSnapshotV1,kzShelfSnapshotHostChoicesV1,type KzShelfSnapshotSelection,type KzShelfSnapshotOutput} from '../lib/kzOptionalShelfSnapshotAdapterV1';
import {KzOptionalShelfReferenceSession,KzShelfReferenceSessionController,type KzShelfSessionScope} from './KzOptionalShelfReferenceSession';

const a=builtinAssetForPreset(S.hostPresetId,'near','0.1.0')!;
const fixture=(id:string,x:number):Fixture=>({id,name:'synthetic black W120',kind:'shelf',levelId:'level_ground',assetPresetId:S.hostPresetId,manufacturer:'ストア・エキスプレス',model:S.hostSku,sourceUrl:S.hostSourceUrl,shapeKey:'gondola-double-board-empty-static',placementMode:'floor',x,y:3.175,width:1.226,depth:.876,height:1.2,rotation:90,color:'#303438',fixtureTypeId:'type-kz',phase:'new',locked:false});
function doc():FloorplanDocument{
 const d=makeDocument({...createDefaultProject('convenience'),id:'synthetic-kz-ui',frontage:10.8,depth:9.6},[],[fixture('west',3.025),fixture('east',6.175)],[],{fixtureTypes:[{id:'type-kz',name:'black board',manufacturer:'ストア・エキスプレス',model:S.hostSku,width:1.226,depth:.876,height:1.2,frontClearance:.9,sideClearance:.1,utilities:[],assetModelId:a.id}],assets:[{...a}]});
 const p=parseDocument(JSON.stringify(d));if(!p)throw Error('synthetic parser');return p;
}
const bytes=()=>new Uint8Array(readFileSync('src/lib/__fixtures__/kz-61-27-12-6-unmounted-near.glb'));
const file=()=>new Blob([bytes()],{type:'model/gltf-binary'});
const req=():KzShelfSnapshotSelection=>({activeLevelId:'level_ground',hostIds:['west','east'],counts:[[2,0],[0,2]],axis:'x',stationMm:3613,planningTargetWidthMm:1550});
const realFetch=globalThis.fetch.bind(globalThis);
function onlyDataFetch(){return vi.spyOn(globalThis,'fetch').mockImplementation(async(input,init)=>{if(typeof input!=='string'||!input.startsWith('data:'))throw Error('unexpected network');return realFetch(input,init);});}
afterEach(()=>vi.restoreAllMocks());
function setup(){
 const document=doc(),owner={},present={},presentRef={current:present},replacementRef={current:0},levelGenerationRef={current:0},modeGenerationRef={current:0};
 const scope:KzShelfSessionScope={document,owner,present,presentRef,replacementEpoch:0,replacementRef,levelGeneration:0,levelGenerationRef,modeGeneration:0,modeGenerationRef,activeLevelId:'level_ground',hostId:'west',modeToken:'editing:false:false'};
 return {scope,presentRef,replacementRef,levelGenerationRef,modeGenerationRef};
}
function fill(c:KzShelfReferenceSessionController,s:KzShelfSessionScope,b:Blob=file()){
 c.toggle(s,true);for(const [k,v]of Object.entries({other:'east',frontA:'2',rearA:'0',frontB:'0',rearB:'2',station:'3613',target:'1550'}))c.change(s,k as Parameters<typeof c.change>[1],v);c.chooseFile(s,b);
}
function deferred(){let resolve!:(x:KzShelfSnapshotOutput)=>void;const p=new Promise<KzShelfSnapshotOutput>(r=>{resolve=r;});return{run:vi.fn<typeof inspectKzShelfSnapshotV1>(()=>p),resolve};}
const hold:KzShelfSnapshotOutput={state:'hold',issue:'asset-mismatch',nativeAdmission:false,supportAdmission:false,fixtureCreated:false,physicalAdmission:false,rendererAdmission:false,videoAdmission:false,packageAdmission:false};

describe('KZ optional shelf snapshot adapter: actual local raw evidence, no source edits',()=>{
 it('pure same-level exact registered choices; source immutable, no I/O',()=>{
  const io=onlyDataFetch(),d=doc(),before=JSON.stringify(d);
  expect(kzShelfSnapshotHostChoicesV1(d,'level_ground','west')).toMatchObject({anchor:{fixtureId:'west',pose:{xMm:3025,yMm:3175,rotationDeg:90}},axis:'x',others:[{id:'east',label:'X 6175 / Y 3175 mm'}]});
  expect(io).not.toHaveBeenCalled();expect(JSON.stringify(d)).toBe(before);
 });
 it('only explicit local Blob and builtin host data URL; raw/canonical snapshot, arithmetic HOLD, exports unchanged',async()=>{
  const io=onlyDataFetch(),d=doc(),before=JSON.stringify(d),raw=await jsonBlob(d).text(),csv=await fixturesCsvBlob(d).text();
  const q=await inspectKzShelfSnapshotV1(d,req(),file(),()=>true);
  expect(q).toMatchObject({state:'reference-result',source:{kind:'current-in-memory-export-format-snapshot-not-import-original',rawNativeSha256:createHash('sha256').update(raw).digest('hex')},inspection:{ok:true,state:'catalog-arithmetic-mount-hold-only',mount:'HOLD_UNVERIFIED_INTERFACE',nativeAdmission:false,supportAdmission:false,quantityCommitted:0,budgetEffectYen:0,arithmetic:{selectedKitCount:4,conditionalWorstWidthMm:2260,conditionalWorstResidualMm:710}}});
  expect(io).toHaveBeenCalledTimes(1);expect(JSON.stringify(d)).toBe(before);expect(await jsonBlob(d).text()).toBe(raw);expect(await fixturesCsvBlob(d).text()).toBe(csv);expect(d.fixtures).toHaveLength(2);expect(d.assets).toHaveLength(1);expect(d.fixtures.every(f=>fixtureSupportPlane(f)===null)).toBe(true);
 });
 it('missing file or wrong length denied before host fetch; correct length wrong raw hash does not publish arithmetic',async()=>{
  const io=onlyDataFetch(),d=doc();
  expect(await inspectKzShelfSnapshotV1(d,req(),null,()=>true)).toMatchObject({state:'hold',issue:'missing-shelf-file'});
  expect(await inspectKzShelfSnapshotV1(d,req(),new Blob([new Uint8Array(1)]),()=>true)).toMatchObject({state:'hold',issue:'missing-shelf-file'});
  expect(io).not.toHaveBeenCalled();const b=bytes();b[0]!^=1;
  expect(await inspectKzShelfSnapshotV1(d,req(),new Blob([b]),()=>true)).toMatchObject({state:'hold',issue:'asset-mismatch'});expect(io).toHaveBeenCalledTimes(1);
 });
 it.each(['wrong-level','wrong-width','wrong-type','wrong-sha-key','other-angle','duplicate-host','zero-request','stale-guard'] as const)('invalid evidence or selection before I/O: %s',async(mode)=>{
  const io=onlyDataFetch(),d=doc(),q=req();let current=true;
  switch(mode){case 'wrong-level':q.activeLevelId='other';break;case 'wrong-width':d.fixtures[1]!.width=1.2;break;case 'wrong-type':d.fixtureTypes[0]!.assetModelId='other';break;case 'wrong-sha-key':d.assets[0]!.storageKey='foreign';break;case 'other-angle':d.fixtures[1]!.rotation=0;break;case 'duplicate-host':q.hostIds=['west','west'];break;case 'zero-request':q.counts=[[0,0],[0,0]];break;case 'stale-guard':current=false;break;}
  expect(await inspectKzShelfSnapshotV1(d,q,file(),()=>current)).toMatchObject({state:'hold'});expect(io).not.toHaveBeenCalled();
 });
 it('actual pending file read remains leased and invalidated on source/owner change',async()=>{
  const d=doc();let release!:()=>void,started!:()=>void,ok=true;
  const begin=new Promise<void>(r=>{started=r;}),gate=new Promise<void>(r=>{release=r;});
  class Slow extends Blob{override async arrayBuffer(){started();await gate;return super.arrayBuffer();}}
  const io=onlyDataFetch(),pending=inspectKzShelfSnapshotV1(d,req(),new Slow([bytes()]),()=>ok);await begin;
  expect(await inspectKzShelfSnapshotV1(doc(),req(),file(),()=>true)).toMatchObject({state:'hold',issue:'busy'});
  ok=false;release();expect(await pending).toMatchObject({state:'hold',issue:'stale-source'});expect(io).toHaveBeenCalledTimes(1);
 });
});
describe('selected KZ reference session local-only disclosure and stale result ownership',()=>{
 it('collapsed initial SSR, no automatic shelf evidence or editable count/price',()=>{
  const {scope}=setup(),before=JSON.stringify(scope.document),html=renderToStaticMarkup(<KzOptionalShelfReferenceSession scope={scope}/>);
  expect(html).toContain('KZ 追加棚（取付未確認）');expect(html).not.toContain('type="file"');expect(html).not.toContain('参考寸法を照合');expect(html).not.toContain('kz-optional-shelf-reference-result');expect(JSON.stringify(scope.document)).toBe(before);
 });
 it('explicit all counts, station, target, second host and local file required; no automatic invocation',async()=>{
  const {scope:s}=setup(),d=deferred(),c=new KzShelfReferenceSessionController(()=>{},d.run);c.bind(s);c.toggle(s,true);await c.verify(s,()=>true);expect(d.run).not.toHaveBeenCalled();
  fill(c,s);c.change(s,'rearA','');expect(c.view(s).canVerify).toBe(false);await c.verify(s,()=>true);expect(d.run).not.toHaveBeenCalled();
  c.change(s,'rearA','0');expect(c.view(s).canVerify).toBe(true);const p=c.verify(s,()=>true);expect(d.run).toHaveBeenCalledTimes(1);expect(c.view(s).pending).toBe(true);d.resolve(hold);await p;expect(c.view(s)).toMatchObject({result:null,notice:'資料GLB原本不一致',busy:false});
 });
 it('actual explicit controller verification yields arithmetic only, selection edit removes completed result',async()=>{
  const io=onlyDataFetch(),{scope:s}=setup(),c=new KzShelfReferenceSessionController(()=>{});c.bind(s);fill(c,s);expect(c.view(s).result).toBeNull();await c.verify(s,()=>true);expect(c.view(s).result).toMatchObject({state:'reference-result',inspection:{mount:'HOLD_UNVERIFIED_INTERFACE',arithmetic:{selectedKitCount:4}}});expect(io).toHaveBeenCalledTimes(1);c.change(s,'frontA','3');expect(c.view(s).result).toBeNull();
 });
 it.each(['count','station','other','file','close','close-intent','dom-close','owner','document','replacement','present','level','mode','unmount'] as const)('drops in-flight result on %s; no duplicate execution',async(mode)=>{
  const x=setup(),s=x.scope,d=deferred(),c=new KzShelfReferenceSessionController(()=>{},d.run);c.bind(s);fill(c,s);let open=true;const p=c.verify(s,()=>open);let next=s;
  switch(mode){case 'count':c.change(s,'frontA','3');break;case 'station':c.change(s,'station','3614');break;case 'other':c.change(s,'other','');break;case 'file':c.chooseFile(s,file());break;case 'close':c.toggle(s,false);break;case 'close-intent':c.noteClosingIntent(s);break;case 'dom-close':open=false;break;case 'owner':next={...s,owner:{}};c.bind(next);break;case 'document':next={...s,document:{...s.document}};c.bind(next);break;case 'replacement':x.replacementRef.current++;break;case 'present':x.presentRef.current={};break;case 'level':x.levelGenerationRef.current++;break;case 'mode':x.modeGenerationRef.current++;break;case 'unmount':c.dispose();break;}
  expect(d.run.mock.calls[0]![3]()).toBe(false);expect(c.view(next).result).toBeNull();await c.verify(next,()=>true);expect(d.run).toHaveBeenCalledTimes(1);d.resolve(hold);await p;expect(c.view(next)).toMatchObject({result:null,notice:null,busy:false});
 });
});
