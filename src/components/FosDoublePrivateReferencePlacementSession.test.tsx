import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import {makeDocument} from '../lib/storage';
import {createDefaultProject} from '../data/templates';
import {floorPointTicksFromNumeric} from '../lib/floorPointPlacementIntentV1';
import type {FosReferenceScope} from '../lib/fosDoublePrivateReferencePlacementIntentV1';
import {FosDoublePrivateReferencePlacementSession,FosDoublePrivateReferencePlacementSessionController} from './FosDoublePrivateReferencePlacementSession';
const original=()=>Uint8Array.from(readFileSync(new URL('../lib/__fixtures__/fos-double-9999-8181rk1512-unadopted-near.glb',import.meta.url)));
const setup=()=>{
 const document=makeDocument(createDefaultProject('retail'),[],[],[]);let scope:FosReferenceScope={document,owner:{},present:{},replacementEpoch:1,levelGeneration:1,modeGeneration:1,levelId:'level_ground',enabled:true,readOnly:false};
 const read=()=>scope;const load=vi.fn(async()=>original());const c=new FosDoublePrivateReferencePlacementSessionController(()=>{});
 c.bind(scope,read,load);
 return{document,c,read,load,get scope(){return scope},change:(s:FosReferenceScope)=>{scope=s;c.bind(s,read,load);}};
};
describe('isolated app-facing private FOS reference selection/plan session (no native writes)',()=>{
 it('default private disclosure explicitly closed, disabled route absent, no source loader or ordinary placement',()=>{
  const x=setup(),before=JSON.stringify(x.document),s=x.scope;const ui=renderToStaticMarkup(<FosDoublePrivateReferencePlacementSession scope={s} readScope={x.read} loadSource={x.load}/>);
  expect(ui).toContain('FOS 両面 W120（隔離参考）');expect(ui).not.toContain('<details open');expect(ui).not.toContain('原本を照合（参考）');expect(x.load).not.toHaveBeenCalled();
  const disabled=renderToStaticMarkup(<FosDoublePrivateReferencePlacementSession scope={{...s,enabled:false}} readScope={x.read} loadSource={x.load}/>);expect(disabled).toBe('');
  expect(JSON.stringify(x.document)).toBe(before);
 });
 it('selects actual archive only on explicit action, verifies raw, exposes copy for isolated viewer, chooses exact plan point/rotate/ack without commit',async()=>{
  const x=setup(),s=x.scope,c=x.c,before=JSON.stringify(x.document);
  await c.selectSource(s,()=>true);expect(x.load).not.toHaveBeenCalled();
  c.toggle(s,true);expect(c.view(s).canSelect).toBe(true);expect(c.view(s).sourceVerified).toBe(false);
  const p=c.selectSource(s,()=>true);expect(c.view(s)).toMatchObject({pending:true,busy:true,sourceVerified:false});await p;
  expect(x.load).toHaveBeenCalledTimes(1);expect(c.view(s)).toMatchObject({sourceVerified:true,pending:false,busy:false,preview:null});
  expect(new Uint8Array(c.viewerBytes(s)!)).toEqual(original());const b=c.viewerBytes(s)!;new Uint8Array(b).fill(0);expect(new Uint8Array(c.viewerBytes(s)!)).toEqual(original());
  c.choosePlanPoint(s,floorPointTicksFromNumeric(22601,25002)!);expect(c.view(s).preview).toMatchObject({cornerDeciMm:[16601,20602],rotation:0,dimensionsMm:[1200,880,1500],nativeCommitted:false,stockEffect:0,budgetEffectYen:0});
  c.rotate(s);expect(c.view(s)).toMatchObject({rotation:90,preview:{cornerDeciMm:[16601,20602],rotation:90}});
  c.acknowledge(s);expect(c.view(s)).toMatchObject({acknowledged:true,notice:'参考候補を確認しました（正本へ未配置）',preview:{nativeCommitted:false}});
  c.toggle(s,false);expect(c.view(s)).toMatchObject({sourceVerified:false,preview:null,acknowledged:false});expect(c.viewerBytes(s)).toBeNull();expect(JSON.stringify(x.document)).toBe(before);
 });
 it('numeric draft invalidation and stale/close/owner changes drop preview and source acknowledgement',async()=>{
  const x=setup(),s=x.scope,c=x.c; c.toggle(s,true);await c.selectSource(s,()=>true);
  c.setNumeric(s,'x','2260.1');c.setNumeric(s,'y','2500.2');c.previewNumeric(s);expect(c.view(s).preview?.cornerDeciMm).toEqual([16601,20602]);
  c.acknowledge(s);c.setNumeric(s,'x','2260.15');expect(c.view(s)).toMatchObject({preview:null,acknowledged:false,canPreview:false});
  c.previewNumeric(s);expect(c.view(s).notice).toContain('中心座標未確認');c.choosePlanPoint(s,floorPointTicksFromNumeric(22601,25002)!);
  const q={...s,owner:{},replacementEpoch:2};x.change(q);expect(c.view(q)).toMatchObject({open:false,sourceVerified:false,preview:null});expect(c.viewerBytes(q)).toBeNull();
  x.change(s);c.toggle(s,true);expect(c.view(s)).toMatchObject({sourceVerified:false,preview:null,acknowledged:false});
 });
 it('source loader pending does not duplicate; stale cancellation and close/reopen cannot resurrect actual byte result',async()=>{
  const x=setup(),s=x.scope,c=x.c;let release!:(value:Uint8Array)=>void;const load=vi.fn(()=>new Promise<Uint8Array>(r=>{release=r;}));
  c.bind(s,x.read,load);c.toggle(s,true);const first=c.selectSource(s,()=>true);await c.selectSource(s,()=>true);expect(load).toHaveBeenCalledTimes(1);
  c.noteClosingIntent(s);c.toggle(s,false);c.toggle(s,true);expect(c.view(s)).toMatchObject({sourceVerified:false,busy:true});
  release(original());await first;expect(c.view(s)).toMatchObject({sourceVerified:false,busy:false,preview:null});
 });
 it('actual source failure yields a HOLD, no viewer or plan candidate, and read-only/disabled route fails closed',async()=>{
  const x=setup(),s=x.scope,c=x.c;const bad=original();bad[bad.length-1]^=1;c.bind(s,x.read,async()=>bad);c.toggle(s,true);await c.selectSource(s,()=>true);
  expect(c.view(s)).toMatchObject({sourceVerified:false,preview:null,notice:'GLB原本一致を確認できません'});expect(c.viewerBytes(s)).toBeNull();
  c.choosePlanPoint(s,floorPointTicksFromNumeric(22601,25002)!);expect(c.view(s).preview).toBeNull();
  const before=JSON.stringify(x.document);const ro={...s,readOnly:true};x.change(ro);c.toggle(ro,true);expect(c.view(ro).open).toBe(false);expect(JSON.stringify(x.document)).toBe(before);
 });
});
