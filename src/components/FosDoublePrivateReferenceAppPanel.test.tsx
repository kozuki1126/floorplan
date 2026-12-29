import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import exactNearSource from '../lib/__fixtures__/fos-double-9999-8181rk1512-unadopted-near.glb?inline';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from '../lib/storage';
import {FOS_DOUBLE_PRIVATE_TRIAL as C} from '../lib/fosDoublePrivateTrialDescriptor';
import {buildFosPrivateReferenceMap,fosPrivatePointFromScreen} from '../lib/fosPrivateReferenceMapV1';
import type {FosReferenceScope} from '../lib/fosDoublePrivateReferencePlacementIntentV1';
import {FosDoublePrivateReferencePlacementSessionController} from './FosDoublePrivateReferencePlacementSession';
import {decodeFosPrivateInlineSource,FosDoublePrivateReferenceAppPanel,FosDoublePrivateReferenceMap} from './FosDoublePrivateReferenceAppPanel';
const source=()=>readFileSync(new URL('../lib/__fixtures__/fos-double-9999-8181rk1512-unadopted-near.glb',import.meta.url));
const scope=():FosReferenceScope=>({document:makeDocument(createDefaultProject('retail'),[],[],[]),owner:{},present:{},replacementEpoch:1,levelGeneration:1,modeGeneration:1,levelId:'level_ground',enabled:true,readOnly:false});
describe('real private FOS source loader and source-ready map',()=>{
 it('original bundle data URI exact, fresh defensive copies and strict no network path',()=>{
  const b=decodeFosPrivateInlineSource(exactNearSource);expect(Buffer.from(b)).toEqual(source());expect(createHash('sha256').update(Buffer.from(b)).digest('hex')).toBe(C.lods.near.sha256);
  new Uint8Array(b).fill(0);expect(Buffer.from(decodeFosPrivateInlineSource(exactNearSource))).toEqual(source());
  for(const bad of ['https://example.invalid/model.glb','data:application/octet-stream;base64,'+source().toString('base64'),exactNearSource.slice(0,-1),exactNearSource+'\n'])expect(()=>decodeFosPrivateInlineSource(bad)).toThrow();
 });
 it('closed or disallowed actual app panel hides map, source controls and native actions',()=>{
  const s=scope(),before=JSON.stringify(s.document);
  const html=renderToStaticMarkup(<FosDoublePrivateReferenceAppPanel scope={s} readScope={()=>s}/>);
  expect(html).toContain('FOS 両面 W120（隔離参考）');expect(html).not.toContain('fos-private-reference-plan-svg');expect(html).not.toContain('原本を照合');
  expect(renderToStaticMarkup(<FosDoublePrivateReferenceAppPanel scope={{...s,readOnly:true}} readScope={()=>null}/>)).toBe('');
  expect(renderToStaticMarkup(<FosDoublePrivateReferenceAppPanel scope={{...s,enabled:false}} readScope={()=>null}/>)).toBe('');expect(JSON.stringify(s.document)).toBe(before);
 });
 it('verified actual bytes, pointer-derived plan point and genuine reference polygon render; no native write',async()=>{
  const s=scope(),before=JSON.stringify(s.document),read=()=>s,c=new FosDoublePrivateReferencePlacementSessionController(()=>{});
  const map=buildFosPrivateReferenceMap(s.document,s.levelId)!;expect(map).not.toBeNull();
  const pt=fosPrivatePointFromScreen(226.01,250.02,{a:100,b:0,c:0,d:100,e:0,f:0},map.bounds)!;expect(pt).toMatchObject({xDeciMm:22601,yDeciMm:25002});
  const html=(preview:ReturnType<typeof c.view>['preview'])=>renderToStaticMarkup(<FosDoublePrivateReferenceMap map={map} preview={preview} choosePoint={p=>c.choosePlanPoint(s,p)}/>);
  c.bind(s,read,async()=>decodeFosPrivateInlineSource(exactNearSource));c.toggle(s,true);
  c.choosePlanPoint(s,pt);expect(c.view(s).preview).toBeNull();expect(html(null)).not.toContain('fos-private-reference-ghost');
  await c.selectSource(s,()=>true);expect(c.view(s).sourceVerified).toBe(true);c.choosePlanPoint(s,pt);
  expect(c.view(s).preview).toMatchObject({nativeCommitted:false,point:pt,stockEffect:0,budgetEffectYen:0});
  expect(html(c.view(s).preview)).toContain('fos-private-reference-ghost');expect(html(c.view(s).preview)).toContain('preserveAspectRatio="xMidYMid meet"');
  c.rotate(s);expect(c.view(s).preview?.rotation).toBe(90);c.acknowledge(s);expect(c.view(s).acknowledged).toBe(true);
  c.toggle(s,false);expect(c.view(s).preview).toBeNull();expect(JSON.stringify(s.document)).toBe(before);
 });
});
