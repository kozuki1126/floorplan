import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import {ArchiveGeneratedReferencePanelV1,ArchiveGeneratedReferencePanelControllerV1} from './ArchiveGeneratedReferencePanelV1';
import type {ArchiveReadScope,ArchiveInput} from '../lib/archiveGeneratedReferenceSourceV1';
import type {ArchiveReservation} from '../lib/generatedArchiveReferenceCatalogV1.mjs';
const input=(id:ArchiveReservation):ArchiveInput=>({descriptor:Uint8Array.from(readFileSync(new URL('../lib/__fixtures__/archive-reference-'+id.toLowerCase()+'-descriptor.json',import.meta.url))),archive:Uint8Array.from(readFileSync(new URL('../../assets/pilots/'+(id==='BL031'?'sdrs-tsr-b090xb-rear-slide-closed-reference-v0.1.0-visual-HOLD.zip':'cleansui-mp02-2-external-reference-v0.1.2-visual-HOLD.zip'),import.meta.url)))});
const setup=()=>{let s:ArchiveReadScope={owner:{},present:{},levelId:'level_ground',replacementEpoch:1,levelGeneration:1,modeGeneration:1,mode:'viewing',enabled:true};const c=new ArchiveGeneratedReferencePanelControllerV1(()=>{}),read=()=>s,load=vi.fn(async(id:ArchiveReservation)=>input(id));c.bind(s,read,load);return{get scope(){return s},read,c,load,set:(v:ArchiveReadScope)=>{s=v;c.bind(s,read,load);}};};
describe('compact read-only archive reference selection',()=>{
 it('closed disclosure default, no source load or ordinary native/placement action',()=>{
  const x=setup(),s=x.scope,html=renderToStaticMarkup(<ArchiveGeneratedReferencePanelV1 scope={s} readScope={x.read} loadSource={x.load}/>);
  expect(html).toContain('未登録モデル原本参照（2件）');expect(html).not.toContain('原本を照合');expect(html).not.toContain('正本へ配置');expect(x.load).not.toHaveBeenCalled();
  expect(renderToStaticMarkup(<ArchiveGeneratedReferencePanelV1 scope={{...s,enabled:false}} readScope={()=>null} loadSource={x.load}/>)).toBe('');
 });
 it('explicit single SKU load, source/model uncertainty preserved, switch revokes old private reference',async()=>{
  const x=setup(),s=x.scope,c=x.c;
  await c.select(s,'BL031',()=>true);expect(x.load).not.toHaveBeenCalled();c.toggle(s,true);await c.select(s,'BL031',()=>true);
  expect(c.view(s).receipt).toMatchObject({reservation:'BL031',sourceWdhMm:[900,493,1000],placement:false,renderAdmission:false,modelDownloadEnabled:false});
  expect(c.viewerBytes(s)?.byteLength).toBe(98212);
  await c.select(s,'BL032',()=>true);expect(c.view(s).receipt).toMatchObject({reservation:'BL032',sourceWdhMm:[160,null,300],modelWdhMm:[160,160,300],placement:false,operation:false,visual:'HOLD'});
  expect(c.viewerBytes(s)?.byteLength).toBe(137388);expect(x.load).toHaveBeenCalledTimes(2);
  c.toggle(s,false);expect(c.viewerBytes(s)).toBeNull();expect(c.view(s).receipt).toBeNull();
 });
 it('pending replacement aborts old source, ignores late result, mode/owner change purges lease',async()=>{
  const x=setup(),s=x.scope,c=x.c;let release!:(value:ArchiveInput)=>void,firstSignal:{value:AbortSignal|null}={value:null};
  const load=vi.fn((id:ArchiveReservation,signal:AbortSignal)=>id==='BL031'?(firstSignal.value=signal,new Promise<ArchiveInput>(r=>{release=r;})):Promise.resolve(input(id)));
  c.bind(s,x.read,load);c.toggle(s,true);const first=c.select(s,'BL031',()=>true);expect(c.view(s).pending).toBe(true);await c.select(s,'BL032',()=>true);expect(firstSignal.value?.aborted).toBe(true);
  release(input('BL031'));await first;expect(c.view(s).receipt?.reservation).toBe('BL032');
  x.set({...s,mode:'editing',modeGeneration:2});expect(c.view(x.scope).receipt).toBeNull();expect(c.viewerBytes(x.scope)).toBeNull();
 });
 it('source failure retains HOLD and no viewer; no placement capability exposed',async()=>{
  const x=setup(),s=x.scope,c=x.c,bad=input('BL031');bad.archive[0]^=1;c.bind(s,x.read,async()=>bad);c.toggle(s,true);await c.select(s,'BL031',()=>true);
  expect(c.view(s)).toMatchObject({receipt:null,pending:false,notice:'原本一致を確認できません（HOLD）'});expect(c.viewerBytes(s)).toBeNull();expect(c.view(s)).not.toHaveProperty('placement');
 });
});
