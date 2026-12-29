import {describe,it,expect,vi}from 'vitest';
import {createHash}from 'node:crypto';
import {readFileSync}from 'node:fs';
import {renderToStaticMarkup}from 'react-dom/server';
import {GLTFLoader}from 'three/addons/loaders/GLTFLoader.js';
import type {ArchiveReadScope}from './archiveGeneratedReferenceSourceV1';
import {ArchiveGeneratedReferencePanelV3,EquipmentReferencePanelV3}from '../components/ArchiveGeneratedReferencePanelV3';
import {ArchiveReferencePanelControllerCoreV3,EQUIPMENT_PROVIDER_V3,type PrivateReferenceProviderV3}from './archiveEquipmentReferenceControllerV3';
import {ids,metadata,verifyRoleGlb,type EquipmentId,type EquipmentLease}from './archiveEquipmentReferenceV3/reference-equipment-v3.mjs';
import {readout}from './archiveEquipmentReferenceV3/panel-readout-v3.mjs';
import {verifyDecoded,disposeReferenceScene}from './archiveEquipmentReferenceV3/decoded-equipment-v3.mjs';
import {ARCHIVE_GENERATED_PRIVATE_FLAG_V1}from './archiveGeneratedPrivateBuildTransformV1';
import {ARCHIVE_GENERATED_PRIVATE_FLAG_V2,transformArchiveGeneratedPrivateAppV2}from './archiveGeneratedPrivateBuildTransformV2';
import {ARCHIVE_GENERATED_PRIVATE_FLAG_V3,ARCHIVE_GENERATED_PRIVATE_CONFLICTS_V3,EQUIPMENT_PRIVATE_TRANSPORTS_V3,resolveArchiveGeneratedPrivateBuildV3,transformArchiveGeneratedPrivateAppV3,equipmentPrivateTransportFileV3}from './archiveGeneratedPrivateBuildTransformV3';
import * as V2 from './archiveBaggingReferenceV2/reference-v2.mjs';
import {BaggingArchivePanelControllerV2}from './baggingArchivePanelControllerV2';
const sha=(b:Buffer|Uint8Array|string)=>createHash('sha256').update(b).digest('hex');
const scope=():ArchiveReadScope=>({owner:{},present:{},levelId:'level_ground',mode:'editing',enabled:true,replacementEpoch:1,levelGeneration:2,modeGeneration:3});
const bytes=(id:EquipmentId)=>{const p=EQUIPMENT_PRIVATE_TRANSPORTS_V3.find(x=>x.id===id)!;return new Uint8Array(readFileSync(new URL('../../'+p.source,import.meta.url)));};
const bagBytes=(id:V2.BaggingId)=>new Uint8Array(readFileSync(new URL('./archiveBaggingReferenceV2/transport/'+id+'.zip',import.meta.url)));
describe('private equipment V3 bounded source candidate',()=>{
 it('default inactive, literal V1+V2+V3 only; exact conflict markers and reversible App transform',()=>{
  const e={[ARCHIVE_GENERATED_PRIVATE_FLAG_V1]:'1',[ARCHIVE_GENERATED_PRIVATE_FLAG_V2]:'1'};
  expect(resolveArchiveGeneratedPrivateBuildV3({})).toBe(false);expect(resolveArchiveGeneratedPrivateBuildV3(e)).toBe(false);expect(resolveArchiveGeneratedPrivateBuildV3({...e,[ARCHIVE_GENERATED_PRIVATE_FLAG_V3]:'true'})).toBe(false);
  expect(()=>resolveArchiveGeneratedPrivateBuildV3({[ARCHIVE_GENERATED_PRIVATE_FLAG_V3]:'1'})).toThrow();expect(()=>resolveArchiveGeneratedPrivateBuildV3({[ARCHIVE_GENERATED_PRIVATE_FLAG_V1]:'1',[ARCHIVE_GENERATED_PRIVATE_FLAG_V3]:'1'})).toThrow();
  const on={...e,[ARCHIVE_GENERATED_PRIVATE_FLAG_V3]:'1'};expect(resolveArchiveGeneratedPrivateBuildV3(on)).toBe(true);
  for(const k of ARCHIVE_GENERATED_PRIVATE_CONFLICTS_V3)expect(()=>resolveArchiveGeneratedPrivateBuildV3({...on,[k]:'1'})).toThrow();
  const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8'),v2=transformArchiveGeneratedPrivateAppV2(app,sha(app)),v3=transformArchiveGeneratedPrivateAppV3(app,sha(app));expect(v3.replace("import {ArchiveGeneratedReferencePanelV3} from './components/ArchiveGeneratedReferencePanelV3';","import {ArchiveGeneratedReferencePanelV2} from './components/ArchiveGeneratedReferencePanelV2';").replace('<ArchiveGeneratedReferencePanelV3 scope=','<ArchiveGeneratedReferencePanelV2 scope=')).toBe(v2);expect(()=>transformArchiveGeneratedPrivateAppV3(app,'wrong')).toThrow();
 });
 it('exact two committed repository evidence transports, no ordinary IDs or authority',()=>{
  expect(ids).toEqual(EQUIPMENT_PRIVATE_TRANSPORTS_V3.map(x=>x.id));
  for(const id of ids){const p=EQUIPMENT_PRIVATE_TRANSPORTS_V3.find(x=>x.id===id)!,m=metadata(id)!;expect(bytes(id).length).toBe(p.bytes);expect(sha(bytes(id))).toBe(p.sha256);expect(m.transport).toEqual({bytes:p.bytes,sha256:p.sha256});expect(equipmentPrivateTransportFileV3(id)).toBe('private-archive/'+id+'.zip');expect(m.authority.nativeAssetPresetId).toBeNull();expect(m.authority.nativeAdmission).toBe(false);expect(m.authority.modelDownloadEnabled).toBe(false);}
  expect(()=>equipmentPrivateTransportFileV3('__proto__')).toThrow();expect(metadata('BL-065')).toBeNull();
 });
 it('default group retains legacy, third group closed by default, no new eager or normal actions in SSR',()=>{
  const s=scope(),load=vi.fn(async(id:EquipmentId)=>bytes(id));
  const wrapper=renderToStaticMarkup(<ArchiveGeneratedReferencePanelV3 scope={s} readScope={()=>s}/>);
  expect(wrapper).toContain('冷蔵・浄水 (2)');expect(wrapper).toContain('梱包・運搬 (2)');expect(wrapper).toContain('機器・架台 (2)');expect(wrapper).toContain('archive-generated-private-reference-panel');expect(wrapper).not.toContain('equipment-private-reference-panel-v3');
  const panel=renderToStaticMarkup(<EquipmentReferencePanelV3 scope={s} readScope={()=>s} loadSource={load}/>);expect(panel).toContain('機器・架台 モデル原本参照（2件）');expect(panel).not.toContain('M-10-USB-WHT');expect(panel).not.toContain('配置確定');expect(panel).not.toContain('購入');expect(load).not.toHaveBeenCalled();
  expect(renderToStaticMarkup(<ArchiveGeneratedReferencePanelV3 scope={{...s,enabled:false}} readScope={()=>null}/>)).toBe('');
 });
 it('controller provider injection: explicit exact selected leases, all 6 actual BIN + Three decode, readout HOLD, stale and disposal',async()=>{
  const s=scope();let now:ArchiveReadScope|null=s;const load=vi.fn(async(id:EquipmentId)=>bytes(id));const c=new ArchiveReferencePanelControllerCoreV3<EquipmentId,EquipmentLease>(vi.fn(),EQUIPMENT_PROVIDER_V3);c.bind(s,()=>now,load);expect(load).not.toHaveBeenCalled();c.toggle(s,true);expect(load).not.toHaveBeenCalled();
  for(const id of ids){await c.select(s,id,()=>true);const l=c.view(s).lease!;expect(l.metadata.selectionId).toBe(id);const v=readout(id,l,c.readLeaseScope)!;expect(v.lods).toHaveLength(3);expect(v.visual).toBe('HOLD');expect(v.physical).toBe('HOLD');expect(v.operation).toBe('HOLD');expect(v.normalPlacementEnabled).toBe(false);expect(v.downloadEnabled).toBe(false);expect(v.estimateEnabled).toBe(false);
   for(const lod of ['near','mid','far']as const){const b=c.viewerBytes(s,lod)!;expect(await verifyRoleGlb(id,lod,new Uint8Array(b))).not.toBeNull();const gltf=await new Promise<Awaited<ReturnType<GLTFLoader['loadAsync']>>>((resolve,reject)=>new GLTFLoader().parse(b,'',resolve,reject));expect(verifyDecoded(id,lod,gltf)).toBe(true);disposeReferenceScene(gltf.scene);expect(gltf.scene.children).toHaveLength(0);}
   now={...s,owner:{}};expect(c.leaseIsLive(l)).toBe(false);expect(c.viewerBytes(s,'far')).toBeNull();now=s;
  }
  const last=c.view(s).lease!;c.close(s);expect(c.leaseIsLive(last)).toBe(false);expect(c.viewerBytes(s)).toBeNull();expect(load).toHaveBeenCalledTimes(2);
 });
 it('stale request, wrong SKU, group close, owner replacement and cleanup never return bytes',async()=>{
  const s=scope();let now:ArchiveReadScope|null=s,release:(v:Uint8Array)=>void=()=>{};let signal:AbortSignal|undefined;
  const load=vi.fn((_id:EquipmentId,a:AbortSignal)=>{signal=a;return new Promise<Uint8Array>(r=>release=r)});const c=new ArchiveReferencePanelControllerCoreV3<EquipmentId,EquipmentLease>(vi.fn(),EQUIPMENT_PROVIDER_V3);c.bind(s,()=>now,load);c.toggle(s,true);
  const pending=c.select(s,ids[0]!,()=>true);c.close(s);expect(signal?.aborted).toBe(true);release(bytes(ids[0]!));await pending;expect(c.viewerBytes(s)).toBeNull();
  c.toggle(s,true);const wrong=c.select(s,ids[0]!,()=>true);release(bytes(ids[1]!));await wrong;expect(c.view(s).lease).toBeNull();expect(c.view(s).notice).toContain('HOLD');
  const stale=c.select(s,ids[1]!,()=>true);now=null;release(bytes(ids[1]!));await stale;expect(c.viewerBytes(s)).toBeNull();c.dispose();
 });
 it('generic lifecycle can inject existing V2 provider with same near-only outcomes, original class untouched',async()=>{
  const s=scope();const provider:PrivateReferenceProviderV3<V2.BaggingId,V2.BaggingLease>={ids:V2.ids,metadata:V2.metadata,openLease:V2.openLease,closeLease:V2.closeLease,leaseCurrent:V2.leaseCurrent,copyLod:(l,lod,read)=>lod==='near'?V2.copyNear(l,read):null};
  const old=new BaggingArchivePanelControllerV2(vi.fn()),neo=new ArchiveReferencePanelControllerCoreV3<V2.BaggingId,V2.BaggingLease>(vi.fn(),provider),loader=vi.fn(async(id:V2.BaggingId)=>bagBytes(id));old.bind(s,()=>s,loader);neo.bind(s,()=>s,loader);expect(loader).not.toHaveBeenCalled();old.toggle(s,true);neo.toggle(s,true);
  for(const id of V2.ids){await old.select(s,id,()=>true);await neo.select(s,id,()=>true);expect(old.view(s).lease?.metadata.selectionId).toBe(neo.view(s).lease?.metadata.selectionId);expect(Buffer.from(old.viewerBytes(s)!)).toEqual(Buffer.from(neo.viewerBytes(s)!));expect(neo.viewerBytes(s,'far')).toBeNull();}
  old.close(s);neo.close(s);expect(old.viewerBytes(s)).toBeNull();expect(neo.viewerBytes(s)).toBeNull();
 });
});
