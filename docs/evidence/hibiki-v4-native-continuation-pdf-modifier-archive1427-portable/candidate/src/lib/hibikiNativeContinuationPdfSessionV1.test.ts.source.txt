import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {parseDocument,makeDocument} from './storage';
import {captureHibikiContinuationReferenceNativeSourceV2,type HibikiContinuationReferenceScopeV2} from './hibikiContinuationReferenceSessionV2';
import * as linkedEvidence from './hibikiLinkedPrimaryReferenceV3';
import {createHibikiNativeContinuationPdfActionControllerV1} from './hibikiNativeContinuationPdfSessionV1';
const raw=readFileSync('assets/samples/fictional-projects/hibiki-original.floorplan.json','utf8');
function scope():HibikiContinuationReferenceScopeV2{const d=parseDocument(raw);if(!d)throw Error('source');const source=captureHibikiContinuationReferenceNativeSourceV2(d,'confirmed-import',1,raw);if(!source)throw Error('capture');const liveDocument=makeDocument(d.project,d.zones,d.fixtures,d.obstacles,{levels:d.levels,verticalConnections:d.verticalConnections,walls:d.walls,openings:d.openings,ceilings:d.ceilings,fixtureTypes:d.fixtureTypes,materials:d.materials,assets:d.assets,underlays:d.underlays,viewSettings:d.viewSettings});return {source,liveDocument,owner:{},presentOwner:{},replacementEpoch:1,levelId:'level_ground',levelGeneration:1,modeGeneration:1,interactionMode:'viewing',viewMode:'plan',scopeAllowed:true,startAllowed:true};}
const runtime=()=>({observer:vi.fn(()=>({ok:false as const,issue:'not actual transformed renderer'})),renderer:vi.fn(()=>'<svg/>')});
describe('complete reference controller shares exact native source and fail-closed consent lease',()=>{
 it('off or stale source never prompts, viewer can decline before private observer',async()=>{
  let s=scope();const save=vi.fn(),confirm=vi.fn(async()=>false),rt=runtime();
  const off=createHibikiNativeContinuationPdfActionControllerV1({enabled:false,readScope:()=>s,stillLive:()=>true,runtime:rt,loadFont:vi.fn(async()=>new ArrayBuffer(0)),confirm,save});expect(await off.request()).toMatchObject({state:'hold'});
  const c=createHibikiNativeContinuationPdfActionControllerV1({enabled:true,readScope:()=>s,stillLive:()=>true,runtime:rt,loadFont:vi.fn(async()=>new ArrayBuffer(0)),confirm,save});
  expect(await c.request()).toMatchObject({state:'cancelled'});expect(confirm).toHaveBeenCalledTimes(1);expect(confirm.mock.calls[0]).toBeDefined();expect(rt.observer).not.toHaveBeenCalled();expect(save).not.toHaveBeenCalled();
  s={...s,replacementEpoch:2};expect(await c.request()).toMatchObject({state:'hold'});expect(confirm).toHaveBeenCalledTimes(1);
 });
 it('duplicate request same tick, stale owner during consent never saves',async()=>{
  let s=scope(),release!:(b:boolean)=>void,entered!:()=>void;const seen=new Promise<void>(r=>entered=r),answer=new Promise<boolean>(r=>release=r);
  const confirm=vi.fn(()=>{entered();return answer}),save=vi.fn(),rt=runtime();
  const c=createHibikiNativeContinuationPdfActionControllerV1({enabled:true,readScope:()=>s,stillLive:()=>true,runtime:rt,loadFont:vi.fn(async()=>new ArrayBuffer(0)),confirm,save});
  const p=c.request();expect(c.isPending()).toBe(true);expect(await c.request()).toMatchObject({state:'busy'});await seen;s={...s,owner:{},presentOwner:{}};release(true);expect(await p).toMatchObject({state:'hold'});expect(confirm).toHaveBeenCalledTimes(1);expect(rt.observer).not.toHaveBeenCalled();expect(save).not.toHaveBeenCalled();
 });
 it('accepted exact owner but unavailable or wrong fresh observer refuses without archive; edit+undo and mode gates',async()=>{
  let s=scope();const save=vi.fn(),confirm=vi.fn(async()=>true),rt=runtime();
  const c=createHibikiNativeContinuationPdfActionControllerV1({enabled:true,readScope:()=>s,stillLive:()=>true,runtime:rt,loadFont:vi.fn(async()=>new ArrayBuffer(0)),confirm,save});
  const edit=structuredClone(s.liveDocument);edit.fixtures[0]!.x+=.001;const old=s;s={...s,liveDocument:edit};expect(await c.request()).toMatchObject({state:'hold'});expect(confirm).not.toHaveBeenCalled();
  s={...old,viewMode:'three'};expect(await c.request()).toMatchObject({state:'hold'});s=old;expect(await c.request()).toMatchObject({state:'hold'});expect(confirm).toHaveBeenCalledTimes(1);expect(rt.observer).toHaveBeenCalledTimes(1);expect(rt.renderer).not.toHaveBeenCalled();expect(save).not.toHaveBeenCalled();
 });
 it('unit synthetic verified-evidence boundary: font abort lease and stale owner suppress save',async()=>{
  let s=scope(),release!:(b:ArrayBuffer)=>void,entered!:(signal:AbortSignal)=>void;
  const observed=new Promise<AbortSignal>(r=>entered=r),answer=new Promise<ArrayBuffer>(r=>release=r);
  // Unit-only seam: fresh authenticated evidence is independently exercised by
  // the actual transformed renderer/archive gates. No archived VM file is
  // required merely to prove this controller's cancellation and ownership.
  const observer=vi.fn(()=>({ok:false as const,issue:'unit-only observer'})),renderer=vi.fn(()=>'<svg/>');
  const derive=vi.spyOn(linkedEvidence,'deriveHibikiLinkedPrimaryFreshEvidenceV3').mockResolvedValueOnce({ok:true,evidence:{originalPrefix:'synthetic-unit-prefix',correctedPrefix:'synthetic-unit-corrected',observationJson:'{}'},primaryReferenceRendered:false,drawingSetComplete:false});
  const loadFont=vi.fn((signal:AbortSignal)=>{entered(signal);return answer;});const confirm=vi.fn(async()=>true),save=vi.fn();
  const c=createHibikiNativeContinuationPdfActionControllerV1({enabled:true,readScope:()=>s,stillLive:()=>true,runtime:{observer,renderer},loadFont,confirm,save});
  try{
   expect(loadFont).not.toHaveBeenCalled();const work=c.request();
   const signal=await Promise.race([observed,work.then(()=>{throw Error('unit font lease was not reached');})]);
   expect(derive).toHaveBeenCalledTimes(1);expect(confirm).toHaveBeenCalledTimes(1);expect(signal.aborted).toBe(false);expect(await c.request()).toMatchObject({state:'busy'});
   s={...s,owner:{},presentOwner:{}};c.invalidate();expect(signal.aborted).toBe(true);release(new ArrayBuffer(0));expect(await work).toMatchObject({state:'hold'});expect(save).not.toHaveBeenCalled();expect(renderer).not.toHaveBeenCalled();
  }finally{derive.mockRestore();}

 });

});
