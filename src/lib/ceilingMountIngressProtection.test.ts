import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDefaultProject } from '../data/templates';
import { createFixture } from '../data/fixtures';
import type { Fixture, FloorplanDocument, Snapshot } from '../types';
import { hasUnsupportedCeilingMountDocument, hasUnsupportedCeilingMountSnapshots, rawContainsUnsupportedCeilingMount } from './ceilingMountIngressProtection';
import { createInitialDocument, hasAnyProtectedCeilingMountRecord, loadAutosave, loadSnapshots, makeDocument, parseDocument, readProtectedCeilingMountRecovery, saveAutosave, saveSnapshots } from './storage';

const A='floorplan.autosave.v4', AL='floorplan.autosave.v3', S='floorplan.snapshots.v4', SL='floorplan.snapshots.v3';
function ordinary():FloorplanDocument{return makeDocument(createDefaultProject('retail'),[],[createFixture('shelf',1,1)],[]);}
function protectedDoc(d:FloorplanDocument=ordinary(),value:unknown=null){
 return {...d,fixtures:[{...d.fixtures[0],ceilingMountV1:value},...d.fixtures.slice(1)]};
}
function snap(d:FloorplanDocument=ordinary(),id='s'):Snapshot{return {id,label:id,savedAt:d.updatedAt,document:d};}
function storage(initial:Record<string,string>={}){
 const values=new Map(Object.entries(initial));
 const getItem=vi.fn((key:string)=>values.get(key)??null);
 const setItem=vi.fn((key:string,value:string)=>{values.set(key,value);});
 vi.stubGlobal('localStorage',{getItem,setItem});return {values,getItem,setItem};
}
afterEach(()=>vi.unstubAllGlobals());
describe('unsupported ceiling mount ingress and protected persistence, no schema admission',()=>{
 it('normal native ingress unchanged, only direct fixture declaration protected',()=>{
  const d=ordinary(),raw=JSON.stringify(d);expect(parseDocument(raw)).not.toBeNull();
  expect(hasUnsupportedCeilingMountDocument({...d,project:{...d.project,notes:'ceilingMountV1'}})).toBe(false);
  expect(hasUnsupportedCeilingMountDocument({...d,assets:[{metadata:{ceilingMountV1:null}}]})).toBe(false);
  for(const value of [null,{},false,0,{schemaVersion:99}])expect(parseDocument(JSON.stringify(protectedDoc(d,value)))).toBeNull();
  for(const version of [1,2,3,4,9])expect(parseDocument(JSON.stringify({...protectedDoc(d),version}))).toBeNull();
  expect(parseDocument(JSON.stringify({document:protectedDoc(d)}))).toBeNull();
  expect(rawContainsUnsupportedCeilingMount('{"fixtures":[{"ceilingMount\\u00561":null}]}','autosave')).toBe(true);
  expect(hasUnsupportedCeilingMountDocument({document:d,fixtures:[{ceilingMountV1:null}]})).toBe(true);
  expect(rawContainsUnsupportedCeilingMount('{"fixtures":[','autosave')).toBe(false);
 });
 it('direct makeDocument guard before normalization prevents phantom body',()=>{
  const f={...createFixture('shelf',1,1),ceilingMountV1:undefined} as Fixture;
  expect(()=>makeDocument(createDefaultProject('retail'),[],[f],[])).toThrow(/吊下げ配置情報/);
 });
 it('primary protected autosave wins, no legacy fallback/migration, default save blocked exact raw',()=>{
  const p=JSON.stringify(protectedDoc(),null,2)+'\n',legacy=JSON.stringify(ordinary());
  const {values,setItem}=storage({[A]:p,[AL]:legacy});expect(loadAutosave()).toBeNull();
  expect(readProtectedCeilingMountRecovery()).toEqual([{kind:'autosave',key:A,raw:p}]);
  expect(saveAutosave(createInitialDocument())).toEqual({ok:false,reason:'protected-recovery'});
  expect(values.get(A)).toBe(p);expect(values.get(AL)).toBe(legacy);expect(setItem).not.toHaveBeenCalled();
 });
 it('legacy protected selected after ordinary invalid primary, no migration or write',()=>{
  const p=JSON.stringify({document:protectedDoc()},null,2),bad='bad-json';
  const {values,setItem}=storage({[A]:bad,[AL]:p});expect(loadAutosave()).toBeNull();
  expect(readProtectedCeilingMountRecovery()).toEqual([{kind:'autosave',key:AL,raw:p}]);
  expect(saveAutosave(ordinary())).toEqual({ok:false,reason:'protected-recovery'});
  expect(values.get(A)).toBe(bad);expect(values.get(AL)).toBe(p);expect(setItem).not.toHaveBeenCalled();
 });
 it('ordinary current authoritative over lower protected legacy, preserve it and allow current save',()=>{
  const d=ordinary(),p=JSON.stringify(protectedDoc());const {values,setItem}=storage({[A]:JSON.stringify(d),[AL]:p});
  expect(loadAutosave()?.project.id).toBe(d.project.id);expect(readProtectedCeilingMountRecovery()).toEqual([]);expect(hasAnyProtectedCeilingMountRecord()).toBe(true);
  expect(saveAutosave(ordinary())).toEqual({ok:true});expect(values.get(AL)).toBe(p);expect(setItem).toHaveBeenCalledTimes(1);
 });
 it('ordinary malformed primary still migrates readable ordinary legacy per existing semantics',()=>{
  const d=ordinary(),raw=JSON.stringify(d);const {values,setItem}=storage({[A]:'bad-json',[AL]:raw});
  expect(loadAutosave()?.project.id).toBe(d.project.id);expect(setItem).toHaveBeenCalledTimes(1);expect(values.get(AL)).toBe(raw);
 });
 it('snapshot mixed collection protected whole, document/data wrapper siblings protected',()=>{
  const d=ordinary(),p=protectedDoc(d);
  expect(hasUnsupportedCeilingMountSnapshots([{document:d,data:p}])).toBe(true);
  const raw=JSON.stringify([{...snap(d),id:'ordinary'},{id:'unsupported',data:p}],null,2)+'\n';
  const {values,setItem}=storage({[S]:raw,[SL]:JSON.stringify([snap(d)])});
  expect(loadSnapshots()).toEqual([]);expect(readProtectedCeilingMountRecovery()).toEqual([{kind:'snapshots',key:S,raw}]);
  expect(saveSnapshots([snap(d)])).toEqual({ok:false,reason:'protected-recovery'});expect(values.get(S)).toBe(raw);expect(setItem).not.toHaveBeenCalled();
 });
 it('protected lower fallback snapshot selected without migration; ordinary empty current remains authoritative',()=>{
  const raw=JSON.stringify([{document:protectedDoc()}]);let q=storage({[SL]:raw});
  expect(loadSnapshots()).toEqual([]);expect(readProtectedCeilingMountRecovery()).toEqual([{kind:'snapshots',key:SL,raw}]);expect(saveSnapshots([])).toEqual({ok:false,reason:'protected-recovery'});expect(q.setItem).not.toHaveBeenCalled();expect(q.values.get(SL)).toBe(raw);
  q=storage({[S]:'[]',[SL]:raw});expect(loadSnapshots()).toEqual([]);expect(readProtectedCeilingMountRecovery()).toEqual([]);expect(saveSnapshots([snap()]).ok).toBe(true);expect(q.values.get(SL)).toBe(raw);
 });
 it('rejects outgoing unsupported declarations before truncation or normalization',()=>{
  const {setItem}=storage();const d=ordinary(),p=protectedDoc(d) as unknown as FloorplanDocument;
  expect(saveAutosave(p)).toEqual({ok:false,reason:'protected-recovery'});
  const xs=Array.from({length:21},(_,i)=>snap(i===20?p:d,String(i)));
  expect(saveSnapshots(xs)).toEqual({ok:false,reason:'protected-recovery'});expect(setItem).not.toHaveBeenCalled();
 });
 it('fresh pre-write guard detects protected data from a later tab/storage mutation',()=>{
  const {values,setItem}=storage();expect(readProtectedCeilingMountRecovery()).toEqual([]);const raw=JSON.stringify(protectedDoc());
  values.set(A,raw);expect(saveAutosave(ordinary())).toEqual({ok:false,reason:'protected-recovery'});expect(values.get(A)).toBe(raw);expect(setItem).not.toHaveBeenCalled();
 });
 it('quota fallback does not overwrite protected collection introduced before retry',()=>{
  const raw=JSON.stringify([{document:protectedDoc()}]);const {values,setItem}=storage();
  setItem.mockImplementationOnce(()=>{values.set(S,raw);throw Object.assign(new Error('quota'),{name:'QuotaExceededError'});});
  expect(saveSnapshots([snap()])).toEqual({ok:false,reason:'protected-recovery'});expect(setItem).toHaveBeenCalledTimes(1);expect(values.get(S)).toBe(raw);
 });
 it('storage unreadable denies write while normal fallback for initial load remains',()=>{
  const setItem=vi.fn();vi.stubGlobal('localStorage',{getItem:()=>{throw Object.assign(new Error('read blocked'),{name:'SecurityError'});},setItem});
  expect(loadAutosave()).toBeNull();expect(loadSnapshots()).toEqual([]);expect(createInitialDocument().app).toBe('floorplan');
  expect(saveAutosave(ordinary())).toEqual({ok:false,reason:'unavailable'});expect(saveSnapshots([])).toEqual({ok:false,reason:'unavailable'});expect(setItem).not.toHaveBeenCalled();
 });
 it('both collections independently protected, exact strings not serialized again',()=>{
  const a=JSON.stringify(protectedDoc(),null,3)+'\n',b=JSON.stringify([{document:protectedDoc()}],null,1)+' ';
  const {values,setItem}=storage({[A]:a,[S]:b});
  expect(readProtectedCeilingMountRecovery()).toEqual([{kind:'autosave',key:A,raw:a},{kind:'snapshots',key:S,raw:b}]);expect(values.get(A)).toBe(a);expect(values.get(S)).toBe(b);expect(setItem).not.toHaveBeenCalled();
 });
});
