import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {parseDocument,makeDocument} from './storage';
import {captureCanonicalDocument} from './a3RecoveryCanonicalSource';
import {createHash} from 'node:crypto';
import {prepareContinuationScheduleReferenceZipV2} from './continuationScheduleReferenceZipV2';
import {captureHibikiContinuationReferenceNativeSourceV2,hibikiContinuationReferenceDesignWithoutUpdatedAtV2,inspectHibikiContinuationReferenceEligibilityV2,createHibikiContinuationReferenceActionControllerV2,sameHibikiContinuationReferenceOwnershipV2,type HibikiContinuationReferenceScopeV2,type HibikiContinuationReferenceNativeSourceV2} from './hibikiContinuationReferenceSessionV2';
const RAW=readFileSync('assets/samples/fictional-projects/hibiki-original.floorplan.json','utf8');
const native=()=>{const d=parseDocument(RAW);if(!d)throw Error('source');return d};
const live=()=>{const d=native();return makeDocument(d.project,d.zones,d.fixtures,d.obstacles,{levels:d.levels,verticalConnections:d.verticalConnections,walls:d.walls,openings:d.openings,ceilings:d.ceilings,fixtureTypes:d.fixtureTypes,materials:d.materials,assets:d.assets,underlays:d.underlays,viewSettings:d.viewSettings})};
const auth=(epoch=1)=>{const s=captureHibikiContinuationReferenceNativeSourceV2(native(),'confirmed-import',epoch,RAW);if(!s)throw Error('auth hold');return s};
const scope=(source:HibikiContinuationReferenceNativeSourceV2|null=auth()):HibikiContinuationReferenceScopeV2=>({source,liveDocument:live(),owner:{},presentOwner:{},replacementEpoch:1,levelId:'level_ground',levelGeneration:1,modeGeneration:1,interactionMode:'editing',viewMode:'plan',scopeAllowed:true,startAllowed:true});
describe('private HIBIKI authentic native provenance/session contract',()=>{
 it('actual imported original and real App makeDocument current state compare excluding only updatedAt; exact ordinary and source revision remain original',async()=>{
  const d=native(),source=auth(),s=scope(source);
  expect(source.revision).toBe('2026-12-27T09:00:00.000Z');
  expect(s.liveDocument.updatedAt).not.toBe(source.revision);
  expect(hibikiContinuationReferenceDesignWithoutUpdatedAtV2(captureCanonicalDocument(d)!)).toBe(hibikiContinuationReferenceDesignWithoutUpdatedAtV2(captureCanonicalDocument(s.liveDocument)!));
  const q=await inspectHibikiContinuationReferenceEligibilityV2(s);
  expect(q).toMatchObject({ok:true,sourceCanonicalSHA256:'4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c',ordinaryHold:'製図表の収容不可：ゾーン表の続き図面が必要です（出力保留）',expectedArchiveSHA256:'555ae7f236df1ddbe1cdda1806076badce754add8a592093fd953ae695df1fef'});
  expect(source.native.updatedAt).toBe(d.updatedAt);
  expect(captureHibikiContinuationReferenceNativeSourceV2(d,'initial-restoration',0)?.revision).toBe(d.updatedAt);
  expect(captureHibikiContinuationReferenceNativeSourceV2(d,'confirmed-snapshot-restore',2)?.origin).toBe('confirmed-snapshot-restore');
  expect(captureHibikiContinuationReferenceNativeSourceV2(d,'confirmed-import',1)).toBeNull();
  expect(captureHibikiContinuationReferenceNativeSourceV2(d,'confirmed-import',1,'{}')).toBeNull();
  const different=native();different.updatedAt='2026-12-28T00:00:00.000Z';
  expect(captureHibikiContinuationReferenceNativeSourceV2(different,'confirmed-import',2,JSON.stringify(different))).toBeNull();
 },30000);
 it('edit and view-settings changes disable, exact undo restores eligibility; no source authorizations after replacement or unknown provenance',async()=>{
  const source=auth(),s=scope(source);
  const edit=structuredClone(s.liveDocument);edit.fixtures[0]!.x+=.001;
  expect(await inspectHibikiContinuationReferenceEligibilityV2({...s,liveDocument:edit,owner:{},presentOwner:{}})).toMatchObject({ok:false});
  const view=structuredClone(s.liveDocument);view.viewSettings.showGrid=!view.viewSettings.showGrid;
  expect(await inspectHibikiContinuationReferenceEligibilityV2({...s,liveDocument:view})).toMatchObject({ok:false});
  expect(await inspectHibikiContinuationReferenceEligibilityV2({...s,liveDocument:live(),owner:{},presentOwner:{}})).toMatchObject({ok:true});
  expect(await inspectHibikiContinuationReferenceEligibilityV2({...s,source:null})).toMatchObject({ok:false});
  expect(await inspectHibikiContinuationReferenceEligibilityV2({...s,replacementEpoch:2})).toMatchObject({ok:false});
  expect(await inspectHibikiContinuationReferenceEligibilityV2({...s,levelId:'other'})).toMatchObject({ok:false});
  expect(await inspectHibikiContinuationReferenceEligibilityV2({...s,viewMode:'three'})).toMatchObject({ok:false});
  source.native.project.name+='tamper';expect(await inspectHibikiContinuationReferenceEligibilityV2(s)).toMatchObject({ok:false});
 },30000);
 it('only one consent/lease even same tick, stale owner during consent and cancellation never save',async()=>{
  let s=scope(),res!: (ok:boolean)=>void,called!:()=>void;
  const consentEntered=new Promise<void>(v=>called=v),consent=new Promise<boolean>(v=>res=v);
  const confirm=vi.fn(()=>{called();return consent}),save=vi.fn();
  const c=createHibikiContinuationReferenceActionControllerV2({enabled:true,readScope:()=>s,stillLive:()=>true,confirm,save});
  const first=c.request();expect(c.isPending()).toBe(true);expect(await c.request()).toMatchObject({state:'busy'});await consentEntered;
  expect(confirm).toHaveBeenCalledTimes(1);
  s={...s,owner:{},presentOwner:{}};res(true);
  expect(await first).toMatchObject({state:'hold'});expect(save).not.toHaveBeenCalled();expect(c.isPending()).toBe(false);
  const cancel=createHibikiContinuationReferenceActionControllerV2({enabled:true,readScope:()=>s,stillLive:()=>true,confirm:async()=>false,save});
  expect(await cancel.request()).toMatchObject({state:'cancelled'});expect(save).not.toHaveBeenCalled();
 },30000);
 it('owner/epoch/level/mode/view/scope changes invalidate; duplicate prepare cannot unlock, read-only viewing may export exact one full-width reference ZIP',async()=>{
  let s=scope();
  for(const patch of [{owner:{}},{presentOwner:{}},{replacementEpoch:2},{levelId:'other'},{levelGeneration:2},{modeGeneration:2},{interactionMode:'viewing' as const},{viewMode:'three'},{scopeAllowed:false}])expect(sameHibikiContinuationReferenceOwnershipV2(s,{...s,...patch})).toBe(false);
  const save=vi.fn(),confirm=vi.fn(async()=>true);
  const blocked=createHibikiContinuationReferenceActionControllerV2({enabled:false,readScope:()=>{throw Error('must not read off')},stillLive:()=>true,confirm,save});
  expect(await blocked.request()).toMatchObject({state:'hold'});expect(confirm).not.toHaveBeenCalled();
  s={...scope(),interactionMode:'viewing'};
  const before=captureCanonicalDocument(s.liveDocument),srcBefore=captureCanonicalDocument(s.source!.native);
  const c=createHibikiContinuationReferenceActionControllerV2({enabled:true,readScope:()=>s,stillLive:()=>true,confirm,save});
  expect(await c.request()).toMatchObject({state:'saved'});expect(confirm).toHaveBeenCalledTimes(1);expect(save).toHaveBeenCalledTimes(1);
  const [blob,filename]=save.mock.calls[0]!;expect(filename).toBe('A-01-全幅続き表のみ-参考.zip');
  expect(blob.type).toBe('application/zip');expect(blob.size).toBe(89453);expect(createHash('sha256').update(Buffer.from(await blob.arrayBuffer())).digest('hex')).toBe('555ae7f236df1ddbe1cdda1806076badce754add8a592093fd953ae695df1fef');
  expect(captureCanonicalDocument(s.liveDocument)).toEqual(before);expect(captureCanonicalDocument(s.source!.native)).toEqual(srcBefore);
 },30000);
 it('inflight invalidation after consent cannot deliver and cannot unlock a pending producer',async()=>{
  let s=scope(),entered!:()=>void,release!:(x:any)=>void;
  const seen=new Promise<void>(r=>entered=r),producer=new Promise<any>(r=>release=r);
  const save=vi.fn(),prepare=vi.fn(async()=>{entered();return producer});
  const c=createHibikiContinuationReferenceActionControllerV2({enabled:true,readScope:()=>s,stillLive:()=>true,confirm:async()=>true,save,prepare});
  const p=c.request();await seen;c.invalidate();expect(c.isPending()).toBe(true);
  expect(await c.request()).toMatchObject({state:'busy'});s={...s,modeGeneration:2,interactionMode:'viewing'};
  release({ok:false,issue:'producer hold'});expect(await p).toMatchObject({state:'hold'});expect(c.isPending()).toBe(false);expect(save).not.toHaveBeenCalled();
 },30000);
 it('tampered member proof or final archive bytes cannot reach save',async()=>{
  const s=scope(),save=vi.fn(),confirm=vi.fn(async()=>true);
  const q=await prepareContinuationScheduleReferenceZipV2(s.source!.native,'level_ground',true);if(!q.ok)throw Error(q.issue);
  const altered=structuredClone(q);altered.archive[100]^=1;
  const badProof=structuredClone(q);badProof.memberProofs[0].crc32='00000000';
  for(const result of [altered,badProof]){
   const c=createHibikiContinuationReferenceActionControllerV2({enabled:true,readScope:()=>s,stillLive:()=>true,confirm,save,prepare:async()=>result});
   expect(await c.request()).toMatchObject({state:'hold'});
  }
  expect(save).not.toHaveBeenCalled();
 },30000);

});
