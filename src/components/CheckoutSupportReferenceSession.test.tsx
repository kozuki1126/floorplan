import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from '../lib/storage';
import {builtinAssetForPreset} from '../lib/builtinAssets';
import {CHECKOUT_REFERENCE_V1} from '../lib/checkoutSupportPlanningRefV1';
import type {Fixture,FloorplanDocument} from '../types';
import type {inspectCheckoutSupportSnapshotV1} from '../lib/checkoutSupportSnapshotAdapterV1';
import {CheckoutSupportReferenceSession,CheckoutSupportReferenceSessionController,type CheckoutSupportSessionScope} from './CheckoutSupportReferenceSession';

const h=CHECKOUT_REFERENCE_V1.host,asset=builtinAssetForPreset(h.presetId,'near',h.revision)!;
const fixture:Fixture={id:'host-test',name:'BL005 synthetic host',kind:'counter',levelId:'level_ground',assetPresetId:h.presetId,manufacturer:'ストア・エキスプレス',model:'61-830-18-1',sourceUrl:'https://www.store-express.com/shop/g/g61-830-18-1/',shapeKey:'checkout-smalltop-open-reference',placementMode:'floor',x:2.95,y:3.45,width:1.2,depth:.6,height:1.1,rotation:0,color:'#e6e4df',fixtureTypeId:'host-type',phase:'new',locked:false};
function source():FloorplanDocument{
 const d=makeDocument({...createDefaultProject('cafe'),id:'synthetic-checkout-session'},[],[{...fixture}],[],{fixtureTypes:[{id:'host-type',name:fixture.name,manufacturer:fixture.manufacturer,model:fixture.model,width:1.2,depth:.6,height:1.1,assetModelId:asset.id,frontClearance:.9,sideClearance:.1,utilities:[]}],assets:[{...asset}]});
 const parsed=parseDocument(JSON.stringify(d));if(!parsed)throw Error('synthetic parser');return parsed;
}
function setup(){
 const document=source(),owner={},present={},presentRef={current:present},replacementRef={current:0},levelGenerationRef={current:0},modeGenerationRef={current:0};
 const scope:CheckoutSupportSessionScope={document,owner,present,presentRef,replacementEpoch:0,replacementRef,levelGeneration:0,levelGenerationRef,modeGeneration:0,modeGenerationRef,activeLevelId:'level_ground',hostId:fixture.id,modeToken:'editing:false:false'};
 return {scope,presentRef,replacementRef,levelGenerationRef,modeGenerationRef};
}
type Result=Awaited<ReturnType<typeof inspectCheckoutSupportSnapshotV1>>;
const no={nativeAdmission:false,supportAdmission:false,fixtureCreated:false,physicalAdmission:false,rendererAdmission:false,videoAdmission:false} as const;
function response(role:'staff-main-exposed'|'customer-small-top'='staff-main-exposed'):Result{
 const g={role,planeLocalMm:[-577.8,-300,577.8,100] as [number,number,number,number],planeWorldMm:[],deviceWorldMm:[],baseFlMm:900,topFlMm:1319,levelElevationMm:0,absoluteBaseMm:900,absoluteTopMm:1319,marginsMm:{left:398.3,right:398.3,front:60,rear:60},boundaryContact:false,deviceScreenDirectionPlan:{x:0,y:-1}};
 return {...no,state:'reference-result',source:{kind:'current-in-memory-export-format-snapshot-not-import-original',label:'現在図面スナップショット（未保存）',canonicalSha256:'a'.repeat(64),rawNativeSha256:'b'.repeat(64),byteLength:100},fixtureId:fixture.id,levelId:'level_ground',role,poseLocalMm:{centerX:0,centerY:-100,rotationDeg:0},inspection:{...no,collision:'not-assessed',load:'unknown',installation:'unknown',operation:'unknown',electrical:'unknown',ok:true,status:'reference-projection-contained-only',geometry:g}};
}
function deferred(){
 let resolve!:(v:Result)=>void;
 const promise=new Promise<Result>(r=>{resolve=r;});
 const run=vi.fn<typeof inspectCheckoutSupportSnapshotV1>(()=>promise);
 return {run,resolve};
}
describe('Inspector local checkout reference session ownership (no browser)',()=>{
 it('default native disclosure closed, no verify/readout or source writes on SSR',()=>{
  const {scope}=setup(),before=JSON.stringify(scope.document),ui=renderToStaticMarkup(<CheckoutSupportReferenceSession scope={scope}/>);
  expect(ui).toContain('POS参考面（実載置未対応）');expect(ui).not.toContain('参考寸法を照合');expect(ui).not.toContain('checkout-support-reference-metrics');expect(ui).not.toContain('<details open');expect(JSON.stringify(scope.document)).toBe(before);
 });
 it('explicit action only; current completed matching result; no native mutation',async()=>{
  const {scope}=setup(),d=deferred(),changed=vi.fn(),c=new CheckoutSupportReferenceSessionController(changed,d.run),before=JSON.stringify(scope.document);
  c.bind(scope);await c.verify(scope,()=>false);expect(d.run).not.toHaveBeenCalled();
  c.toggle(scope,true);expect(d.run).not.toHaveBeenCalled();expect(c.view(scope).result).toBeNull();
  const pending=c.verify(scope,()=>true);expect(d.run).toHaveBeenCalledTimes(1);expect(c.view(scope)).toMatchObject({pending:true,busy:true,result:null});
  const guard=d.run.mock.calls[0]![2];expect(guard()).toBe(true);
  d.resolve(response());await pending;
  expect(c.view(scope)).toMatchObject({pending:false,busy:false,result:{state:'reference-result',role:'staff-main-exposed',source:{label:'現在図面スナップショット（未保存）'}}});
  expect(c.view(scope).contextKey).toContain('b'.repeat(64));expect(JSON.stringify(scope.document)).toBe(before);
 });
 it.each(['role','host-clear','close','close-intent','dom-close','owner','document','same-id-replacement','present-ref','level-generation','mode-generation','mode-token','unmount'] as const)('drops deferred response immediately on %s; busy lease settles without result',async(change)=>{
  const x=setup(),s=x.scope,d=deferred(),c=new CheckoutSupportReferenceSessionController(()=>{},d.run);
  c.bind(s);c.toggle(s,true);let actualOpen=true;const pending=c.verify(s,()=>actualOpen);
  const guard=d.run.mock.calls[0]![2];let next=s;
  switch(change){
   case 'role':c.choose(s,{hostId:s.hostId,role:'customer-small-top'});break;
   case 'host-clear':c.choose(s,{hostId:'',role:'staff-main-exposed'});break;
   case 'close':c.toggle(s,false);break;
   case 'close-intent':c.noteClosingIntent(s);break;
   case 'dom-close':actualOpen=false;break;
   case 'owner':next={...s,owner:{}};c.bind(next);break;
   case 'document':next={...s,document:{...s.document}};c.bind(next);break;
   case 'same-id-replacement':x.replacementRef.current++;break;
   case 'present-ref':x.presentRef.current={};break;
   case 'level-generation':x.levelGenerationRef.current++;break;
   case 'mode-generation':x.modeGenerationRef.current++;break;
   case 'mode-token':next={...s,modeToken:'viewing:false:false'};c.bind(next);break;
   case 'unmount':c.dispose();break;
  }
  expect(guard()).toBe(false);expect(c.view(next).result).toBeNull();
  await c.verify(next,()=>true);expect(d.run).toHaveBeenCalledTimes(1);
  d.resolve(response());await pending;expect(c.view(next)).toMatchObject({busy:false,result:null});
 });
 it('completed receipt never resurrects after local close/reopen or owner Undo/Redo roundtrip',async()=>{
  const {scope:s}=setup(),d=deferred(),c=new CheckoutSupportReferenceSessionController(()=>{},d.run);
  c.bind(s);c.toggle(s,true);const pending=c.verify(s,()=>true);d.resolve(response());await pending;expect(c.view(s).result).not.toBeNull();
  c.noteClosingIntent(s);expect(c.view(s).result).toBeNull();c.toggle(s,false);c.toggle(s,true);expect(c.view(s).result).toBeNull();
  const next={...s,owner:{}};c.bind(next);c.bind(s);c.toggle(s,true);expect(c.view(s).result).toBeNull();
 });
 it('wrong assigned model denies explicit invocation and keeps concise reason',async()=>{
  const {scope:s}=setup();s.document.fixtureTypes[0]!.assetModelId='other';
  const d=deferred(),c=new CheckoutSupportReferenceSessionController(()=>{},d.run);
  c.bind(s);c.toggle(s,true);await c.verify(s,()=>true);expect(d.run).not.toHaveBeenCalled();expect(c.view(s)).toMatchObject({result:null,notice:'登録GLBの割当未確認'});
 });
 it('malformed resolved source/selection cannot enter panel',async()=>{
  const {scope:s}=setup(),d=deferred(),c=new CheckoutSupportReferenceSessionController(()=>{},d.run);
  c.bind(s);c.toggle(s,true);const pending=c.verify(s,()=>true);const v=response();if(v.state!=='reference-result')throw Error('fixture');
  d.resolve({...v,fixtureId:'foreign'});await pending;expect(c.view(s)).toMatchObject({result:null,notice:'参考結果の原本未確認'});
 });
});
