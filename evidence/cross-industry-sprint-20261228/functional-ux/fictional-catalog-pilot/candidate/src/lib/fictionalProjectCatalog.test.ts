import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {FICTIONAL_PROJECT_CHOICES,FICTIONAL_PROJECT_BASE_COUNT,FICTIONAL_PROJECT_VARIANT_COUNT,FICTIONAL_PROJECT_CG_COUNT,resolveFictionalProjectChoice,loadFictionalProject,inspectFictionalProjectNative} from './fictionalProjectCatalog';
import {BUSINESS_SAMPLE_CHOICES} from './businessSampleLibrary';
import {recoverySha} from './a3RecoveryCanonicalSource';
import {parseDocument} from './storage';
import original from '../../assets/samples/fictional-projects/yoru-original.floorplan.json?raw';
import b1 from '../../assets/samples/fictional-projects/yoru-b1.floorplan.json?raw';
describe('native fictional storefront catalog, not asset registration or import bypass',()=>{
 it('keeps original 27 built-in cases and 7 authored project rows, 5 separate native variants, 1 nonloadable CG reference',()=>{
  expect(BUSINESS_SAMPLE_CHOICES).toHaveLength(27);
  expect(FICTIONAL_PROJECT_CHOICES.filter(x=>x.group==='base')).toHaveLength(FICTIONAL_PROJECT_BASE_COUNT);
  expect(FICTIONAL_PROJECT_BASE_COUNT).toBe(7);
  expect(FICTIONAL_PROJECT_CHOICES.filter(x=>x.group==='variant')).toHaveLength(FICTIONAL_PROJECT_VARIANT_COUNT);
  expect(FICTIONAL_PROJECT_VARIANT_COUNT).toBe(5);
  expect(FICTIONAL_PROJECT_CG_COUNT).toBe(1);
  expect(FICTIONAL_PROJECT_CHOICES.filter(x=>x.group==='cg')).toHaveLength(1);
  expect(new Set([...FICTIONAL_PROJECT_CHOICES,...BUSINESS_SAMPLE_CHOICES].map(x=>x.id)).size).toBe(40);
  for(const x of FICTIONAL_PROJECT_CHOICES){expect(x.verification).not.toContain('施工認証');if(x.parentId)expect(resolveFictionalProjectChoice(x.parentId)?.kind).toBe('native');}
  const cg=resolveFictionalProjectChoice('atelier-l2-lighting-cg');const n=resolveFictionalProjectChoice('atelier-facility');expect(cg?.kind).toBe('cg-reference-only');
  if(cg?.kind==='cg-reference-only'&&n?.kind==='native')expect(cg.baseNativeSHA).toBe(n.rawSHA);
 });
 it('all selected native sources are exact admitted v4 and ordinary replacement callback receives untouched original raw',async()=>{
  for(const x of FICTIONAL_PROJECT_CHOICES){
   if(x.kind!=='native')continue;
   const text=readFileSync(new URL('../../assets/samples/fictional-projects/'+x.id+'.floorplan.json',import.meta.url),'utf8');
   expect(await recoverySha(text),x.id).toBe(x.rawSHA);
   const admission=await inspectFictionalProjectNative(x,text);expect(admission,x.id).toMatchObject({ok:true});
   const callback=vi.fn((raw:string)=>{expect(raw).toBe(text);const d=parseDocument(raw)!;expect(d.project.id).toBe(x.projectId);expect(d.fixtures).toHaveLength(x.fixtureCount);expect(d.assets).toHaveLength(x.assetCount);return false;});
   expect(await loadFictionalProject(x.id,false,callback)).toBe(false);expect(callback).toHaveBeenCalledTimes(1);
  }
 });
 it('original and B1 separate exact sources even though same project id and original reservation count',async()=>{
  const a=resolveFictionalProjectChoice('yoru-original'),b=resolveFictionalProjectChoice('yoru-b1');
  expect(a).toMatchObject({kind:'native',nativeLedgerCount:5,wallCount:1,openingCount:3});
  expect(b).toMatchObject({kind:'native',nativeLedgerCount:5,wallCount:2,openingCount:4});
  if(a?.kind!=='native'||b?.kind!=='native')throw Error('missing native');
  expect(a.projectId).toBe(b.projectId);expect(a.rawSHA).not.toBe(b.rawSHA);
  expect((await inspectFictionalProjectNative(a,b1)).ok).toBe(false);expect((await inspectFictionalProjectNative(b,original)).ok).toBe(false);
  const callback=vi.fn(async(raw:string)=>raw===b1);
  expect(await loadFictionalProject(b.id,false,callback)).toBe(true);expect(callback).toHaveBeenCalledExactlyOnceWith(b1);
 });
 it('rejects altered bytes, forged counts, CG-only, unknown and read-only before callback',async()=>{
  const c=resolveFictionalProjectChoice('yoru-original');if(c?.kind!=='native')throw Error('missing native');
  const altered=original.replace('"frontage":8','"frontage":7');expect(altered).not.toBe(original);
  expect(await inspectFictionalProjectNative(c,altered)).toEqual({ok:false,reason:'raw-sha'});
  expect(await inspectFictionalProjectNative({...c,fixtureCount:25},original)).toEqual({ok:false,reason:'catalog-shape'});
  const cb=vi.fn(()=>true);for(const [id,ro]of [['atelier-l2-lighting-cg',false],['unknown',false],['yoru-original',true]] as const)expect(await loadFictionalProject(id,ro,cb)).toBe(false);
  expect(cb).not.toHaveBeenCalled();
 });
 it('missing native planning ledger is null, not zero; trial purpose separate from capacity and asset additions',()=>{
  expect(resolveFictionalProjectChoice('mugi-original')).toMatchObject({nativeLedgerCount:null,fixtureCount:17,ceilingCount:0});
  expect(resolveFictionalProjectChoice('mugi-xfx-off')).toMatchObject({nativeLedgerCount:null,fixtureCount:29,assetCount:15,ceilingCount:1,parentId:'mugi-original'});
  expect(resolveFictionalProjectChoice('east-court')).toMatchObject({industry:'カフェ・別設計',fixtureCount:34,openingCount:10});
  expect(resolveFictionalProjectChoice('atelier-facility')).toMatchObject({tenant:true,wallCount:6,ceilingCount:1});
 });
});
