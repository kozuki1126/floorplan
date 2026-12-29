import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import JSZip from 'jszip';
import {parseDocument,makeDocument} from './storage';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {captureYoruHierarchyReferenceNativeSourceV1,inspectYoruHierarchyReferenceEligibilityV1,createYoruHierarchyReferenceActionControllerV1,sameYoruHierarchyReferenceOwnershipV1,type YoruHierarchyReferenceScopeV1,type YoruHierarchyReferenceNativeSourceV1} from './yoruHierarchyReferenceSessionV1';
import {YORU_HIERARCHY_MEMBER_NAMES_V1,YORU_HIERARCHY_REFERENCE_PIN_V1} from './yoruHierarchyReferenceZipV1';
const RAW=readFileSync('assets/samples/fictional-projects/yoru-original.floorplan.json','utf8');
const native=()=>{const d=parseDocument(RAW);if(!d)throw Error('native source');return d};
const live=()=>{const d=native();return makeDocument(d.project,d.zones,d.fixtures,d.obstacles,{levels:d.levels,verticalConnections:d.verticalConnections,walls:d.walls,openings:d.openings,ceilings:d.ceilings,fixtureTypes:d.fixtureTypes,materials:d.materials,assets:d.assets,underlays:d.underlays,viewSettings:d.viewSettings})};
const auth=(epoch=1)=>{const s=captureYoruHierarchyReferenceNativeSourceV1(native(),'confirmed-import',epoch,RAW);if(!s)throw Error('auth hold');return s};
const scope=(source:YoruHierarchyReferenceNativeSourceV1|null=auth()):YoruHierarchyReferenceScopeV1=>({source,liveDocument:live(),owner:{},presentOwner:{},replacementEpoch:1,levelId:'level_ground',levelGeneration:1,modeGeneration:1,interactionMode:'editing',viewMode:'plan',scopeAllowed:true,startAllowed:true});
describe('YORU private reference authentic source and export lease',()=>{
 it('authentic imported original/current editor excluding only timestamp yields exact source pins',async()=>{
  const d=native(),source=auth(),s=scope(source);
  expect(source.revision).toBe('2026-12-27T09:45:08.151Z');expect(s.liveDocument.updatedAt).not.toBe(source.revision);
  expect(await inspectYoruHierarchyReferenceEligibilityV1(s)).toMatchObject({ok:true,sourceCanonicalSHA256:'e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1',sourceOrdinarySHA256:'35ca23fe47cbb01402928b0b9150b859feb77e61ccf14fc142902a63702ee296',expectedReferenceSHA256:YORU_HIERARCHY_REFERENCE_PIN_V1});
  expect(source.native.updatedAt).toBe(d.updatedAt);
  expect(captureYoruHierarchyReferenceNativeSourceV1(d,'initial-restoration',0)?.revision).toBe(d.updatedAt);
  expect(captureYoruHierarchyReferenceNativeSourceV1(d,'confirmed-snapshot-restore',2)?.origin).toBe('confirmed-snapshot-restore');
  expect(captureYoruHierarchyReferenceNativeSourceV1(d,'confirmed-import',1)).toBeNull();expect(captureYoruHierarchyReferenceNativeSourceV1(d,'confirmed-import',1,'{}')).toBeNull();
  const changed=native();changed.updatedAt='2026-12-28T00:00:00.000Z';expect(captureYoruHierarchyReferenceNativeSourceV1(changed,'confirmed-import',2,JSON.stringify(changed))).toBeNull();
 },30000);
 it('edits, view changes, source replacement and tamper hold, exact undo is eligible',async()=>{
  const s=scope(),edit=structuredClone(s.liveDocument);edit.fixtures[0]!.x+=.001;
  expect(await inspectYoruHierarchyReferenceEligibilityV1({...s,liveDocument:edit})).toMatchObject({ok:false});
  const view=structuredClone(s.liveDocument);view.viewSettings.showGrid=!view.viewSettings.showGrid;
  expect(await inspectYoruHierarchyReferenceEligibilityV1({...s,liveDocument:view})).toMatchObject({ok:false});
  expect(await inspectYoruHierarchyReferenceEligibilityV1({...s,liveDocument:live(),owner:{},presentOwner:{}})).toMatchObject({ok:true});
  for(const patch of [{source:null},{replacementEpoch:2},{levelId:'other'},{viewMode:'three'},{scopeAllowed:false}])expect(await inspectYoruHierarchyReferenceEligibilityV1({...s,...patch})).toMatchObject({ok:false});
  s.source!.native.project.name+='tamper';expect(await inspectYoruHierarchyReferenceEligibilityV1(s)).toMatchObject({ok:false});
 },30000);
 it('only one consent, stale owner or cancel never saves',async()=>{
  let s=scope(),release!:(v:boolean)=>void,entered!:()=>void;
  const seen=new Promise<void>(r=>entered=r),consent=new Promise<boolean>(r=>release=r);
  const confirm=vi.fn(()=>{entered();return consent}),save=vi.fn();
  const c=createYoruHierarchyReferenceActionControllerV1({enabled:true,readScope:()=>s,stillLive:()=>true,confirm,save});
  const first=c.request();expect(c.isPending()).toBe(true);expect(await c.request()).toMatchObject({state:'busy'});await seen;expect(confirm).toHaveBeenCalledTimes(1);
  s={...s,owner:{},presentOwner:{}};release(true);expect(await first).toMatchObject({state:'hold'});expect(save).not.toHaveBeenCalled();
  const cancel=createYoruHierarchyReferenceActionControllerV1({enabled:true,readScope:()=>s,stillLive:()=>true,confirm:async()=>false,save});
  expect(await cancel.request()).toMatchObject({state:'cancelled'});expect(save).not.toHaveBeenCalled();
 },30000);
 it('view-only exact source can save one reference ZIP without state mutation; off cannot read scope',async()=>{
  const save=vi.fn(),confirm=vi.fn(async()=>true);
  const off=createYoruHierarchyReferenceActionControllerV1({enabled:false,readScope:()=>{throw Error('off read');},stillLive:()=>true,confirm,save});
  expect(await off.request()).toMatchObject({state:'hold'});expect(confirm).not.toHaveBeenCalled();
  const s={...scope(),interactionMode:'viewing' as const};const before=captureCanonicalDocument(s.liveDocument),sourceBefore=captureCanonicalDocument(s.source!.native);
  const c=createYoruHierarchyReferenceActionControllerV1({enabled:true,readScope:()=>s,stillLive:()=>true,confirm,save});
  expect(await c.request()).toMatchObject({state:'saved'});expect(save).toHaveBeenCalledTimes(1);expect(confirm).toHaveBeenCalledTimes(1);
  const [blob,name]=save.mock.calls[0]!;expect(name).toBe('YORU-FP-01-整理参考図.zip');
  expect(blob.type).toBe('application/zip');const z=await JSZip.loadAsync(await blob.arrayBuffer(),{checkCRC32:true});expect(Object.keys(z.files)).toEqual(YORU_HIERARCHY_MEMBER_NAMES_V1);
  expect(await recoverySha(await z.file('reference/YORU-FP-01-hierarchy-reference.svg')!.async('string'))).toBe(YORU_HIERARCHY_REFERENCE_PIN_V1);
  expect(captureCanonicalDocument(s.liveDocument)).toEqual(before);expect(captureCanonicalDocument(s.source!.native)).toEqual(sourceBefore);
 },30000);
 it('inflight invalidation retains lease and never saves; all owner/epoch/mode transitions break scope',async()=>{
  let s=scope();for(const p of [{owner:{}},{presentOwner:{}},{replacementEpoch:2},{levelGeneration:2},{modeGeneration:2},{interactionMode:'viewing' as const},{viewMode:'three'},{scopeAllowed:false}])expect(sameYoruHierarchyReferenceOwnershipV1(s,{...s,...p})).toBe(false);
  let seen!:()=>void,release!:(v:any)=>void;const entered=new Promise<void>(r=>seen=r),producer=new Promise<any>(r=>release=r);
  const save=vi.fn(),prepare=vi.fn(async()=>{seen();return producer});
  const c=createYoruHierarchyReferenceActionControllerV1({enabled:true,readScope:()=>s,stillLive:()=>true,confirm:async()=>true,save,prepare});
  const first=c.request();await entered;c.invalidate();expect(c.isPending()).toBe(true);expect(await c.request()).toMatchObject({state:'busy'});
  s={...s,modeGeneration:2,interactionMode:'viewing'};release({ok:false,issue:'producer hold'});expect(await first).toMatchObject({state:'hold'});expect(c.isPending()).toBe(false);expect(save).not.toHaveBeenCalled();
 },30000);
});
