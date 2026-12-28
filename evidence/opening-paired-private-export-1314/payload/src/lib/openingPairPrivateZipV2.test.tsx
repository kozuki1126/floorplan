import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import JSZip from 'jszip';
import ceilingRaw from '../../assets/samples/fictional-projects/localmart-ceil1.floorplan.json?raw';
import ordinaryRaw from '../../assets/samples/fictional-projects/localmart-original.floorplan.json?raw';
import {parseDocument} from './storage';
import {buildPlanSvg} from './planSvg';
import {buildOpeningLocationPairedDrawingSetV2} from './openingLocationPairedDrawingSetV2';
import {OPENING_PAIR_PRIVATE_LABEL,openingPairPrivateScope,prepareOpeningPairPrivateZipV2,confirmOpeningPairPrivateRequest} from './openingPairPrivateZipV2';
import {OpeningPairPrivateDownload} from '../components/OpeningPairPrivateDownload';
const levelId='level_ground';
const options={levelId,drawingScaleMode:'jis' as const,respectLayerVisibility:false};
describe('private exact opening pair ZIP and compact source action',()=>{
 it('writes exactly the two validated SVGs and source manifest inside one deterministic independent ZIP',async()=>{
  const doc=parseDocument(ceilingRaw)!;const initial=JSON.stringify(doc),ordinary=buildPlanSvg(doc,options);
  expect(openingPairPrivateScope(doc,levelId)).toBe(true);
  const p=await buildOpeningLocationPairedDrawingSetV2(doc,levelId);if(!p.ok)throw Error(p.issue);
  const a=await prepareOpeningPairPrivateZipV2(doc,levelId,()=>true);expect(a.ok).toBe(true);if(!a.ok)throw Error(a.issue);
  const bytes=new Uint8Array(await a.blob.arrayBuffer());const zip=await JSZip.loadAsync(bytes,{checkCRC32:true});
  expect(Object.keys(zip.files)).toEqual(['FP-01.svg','FP-01-O01.svg','manifest.json']);
  expect(await zip.file('FP-01.svg')!.async('string')).toBe(p.primarySvg);
  expect(await zip.file('FP-01-O01.svg')!.async('string')).toBe(p.detailSvg);
  expect(await zip.file('manifest.json')!.async('string')).toBe(JSON.stringify(p.manifest,null,2)+'\n');
  expect(a.pairComplete).toBe(true);expect(a.wholeDrawingSetComplete).toBe(false);expect(a.blob.type).toBe('application/zip');
  const b=await prepareOpeningPairPrivateZipV2(doc,levelId,()=>true);if(!b.ok)throw Error(b.issue);
  expect(new Uint8Array(await b.blob.arrayBuffer())).toEqual(bytes);
  expect(JSON.stringify(doc)).toBe(initial);expect(buildPlanSvg(doc,options)).toBe(ordinary);
 });
 it('rejects unsupported/missing authored source and stale lease before or during generation with no archive object',async()=>{
  const ordinary=parseDocument(ordinaryRaw)!;expect(openingPairPrivateScope(ordinary,levelId)).toBe(false);
  for(const [doc,lease]of [[ordinary,()=>true],[parseDocument(ceilingRaw)!,()=>false]] as const){
   const r=await prepareOpeningPairPrivateZipV2(doc,levelId,lease);expect(r.ok).toBe(false);expect(Object.hasOwn(r,'blob')).toBe(false);
  }
  const doc=parseDocument(ceilingRaw)!;let current=true;
  const pending=prepareOpeningPairPrivateZipV2(doc,levelId,()=>current);current=false;
  const r=await pending;expect(r.ok).toBe(false);expect(Object.hasOwn(r,'blob')).toBe(false);
  if(!r.ok)expect(r.issue).toBe('stale-source');
 });
 it('requires one explicit confirmation and rechecks source after confirmation; cancellation has no output path',()=>{
  const doc=parseDocument(ceilingRaw)!;
  const cancel=vi.fn((message:string)=>{void message;return false;});expect(confirmOpeningPairPrivateRequest(doc,levelId,()=>true,cancel)).toBe('cancelled');expect(cancel).toHaveBeenCalledTimes(1);
  expect(cancel.mock.calls[0]![0]).toContain('SVG 2枚');expect(cancel.mock.calls[0]![0]).toContain('施工、申請未認証');
  let current=true;const stale=vi.fn(()=>{current=false;return true;});expect(confirmOpeningPairPrivateRequest(doc,levelId,()=>current,stale)).toBe('hold');expect(stale).toHaveBeenCalledTimes(1);
  expect(confirmOpeningPairPrivateRequest(doc,levelId,()=>true,()=>true)).toBe('confirmed');
  const absent=vi.fn(()=>true);expect(confirmOpeningPairPrivateRequest(parseDocument(ordinaryRaw)!,levelId,()=>true,absent)).toBe('hold');expect(absent).not.toHaveBeenCalled();
 });
 it('renders just one accessible 44px action for structurally eligible source, none for unsupported source; busy disables',()=>{
  const doc=parseDocument(ceilingRaw)!,run=()=>async()=>{},canStart=()=>true;
  const render=(document:typeof doc,busy:string|null)=>renderToStaticMarkup(<OpeningPairPrivateDownload document={document} activeLevelId={levelId} filenameStem="test" busy={busy} run={run} canStart={canStart}/>);
  const a=render(doc,null);expect(a.match(/<button /g)).toHaveLength(1);expect(a).toContain(OPENING_PAIR_PRIVATE_LABEL);expect(a).toContain('min-height:44px');expect(a).toContain('aria-describedby="opening-pair-private-warning"');expect(a).toContain('施工・申請不可');
  expect(render(doc,OPENING_PAIR_PRIVATE_LABEL)).toContain('aria-busy="true"');expect(render(doc,OPENING_PAIR_PRIVATE_LABEL)).toContain('disabled=""');
  expect(render(parseDocument(ordinaryRaw)!,null)).toBe('');
 });
});
