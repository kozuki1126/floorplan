/** Run only after explicit post-MRS mount. Standalone new test; no old test edits. */
import {describe,it,expect}from 'vitest';
import {renderToStaticMarkup}from 'react-dom/server';
import {buildBusinessSampleDocument}from '../lib/businessSampleDocument';
import {blankReferenceDraft,entryFromDraft,pilotDraft,referenceVersionForEntries}from '../lib/dimensionReferenceWorkspaceState';
import {DimensionReferenceWorkspaceView}from './DimensionReferenceWorkspace';
import sampleText from '../../assets/samples/business-samples-linked.json?raw';
const val=<T,>(r:{ok:true;value:T}|{ok:false;reason:string})=>{if(!r.ok)throw Error(r.reason);return r.value;};
const noop=()=>{};
const callbacks={onDraft:noop,onSubmit:noop,onSelect:noop,onNew:noop,onUndo:noop,onDelete:noop,onClose:noop,onDiscardClose:noop,onStay:noop,onExport:noop,onImport:noop};
describe('post-MRS dimension workspace mounts one independent synthetic nominal pose disclosure',()=>{
 it('MRS current version and ordinary document/sidecar untouched by SSR, independent birch disclosure after existing cards',async()=>{
  const scenes=JSON.parse(sampleText).scenes,doc=buildBusinessSampleDocument(scenes.find((s:{id:string})=>s.id==='mini-super')).document,raw=JSON.stringify(doc),draft=pilotDraft(doc,'mrs180fwtr2')!,entry=val(entryFromDraft(draft,'ref:r1')),version=val(await referenceVersionForEntries(raw,doc,[entry])),snapshot=JSON.stringify(version.sidecar),draftBefore=JSON.stringify(draft);
  const html=renderToStaticMarkup(<DimensionReferenceWorkspaceView doc={doc} draft={draft} selectedId={entry.id} version={version} loading={false} stale={false} error="" canUndo={true} confirmClose={false} {...callbacks}/>);
  expect((html.match(/data-nominal-pose-reference=/g)||[])).toHaveLength(1);
  expect(html.indexOf('data-reference-result')).toBeLessThan(html.indexOf('data-nominal-pose-reference'));
  for(const text of ['MRS-180FWTR2','1,800×743.5×1,900','公称 1,800×650×1,900','開図D 1,262 mm（資料）','既存未配置要件 9件','参考図・1件','参照試験JSONを保存','NORDEN バーチ 804.238.83'])expect(html).toContain(text);
  expect((html.match(/data-reference-result=/g)||[])).toHaveLength(1);
  expect(JSON.stringify(doc)).toBe(raw);expect(doc.fixtures).toHaveLength(60);expect(JSON.stringify(version.sidecar)).toBe(snapshot);expect(JSON.stringify(draft)).toBe(draftBefore);
  expect(snapshot).not.toContain('norden-birch-80423883');expect(snapshot).not.toContain('synthetic-right');
 });
 it('no disclosure while stale/loading/confirm or without ready sidecar version',async()=>{
  const scenes=JSON.parse(sampleText).scenes,doc=buildBusinessSampleDocument(scenes.find((s:{id:string})=>s.id==='bakery')).document,raw=JSON.stringify(doc),version=val(await referenceVersionForEntries(raw,doc,[])),draft=blankReferenceDraft('level_ground'),base={doc,draft,version,loading:false,stale:false,error:'',canUndo:false,confirmClose:false,...callbacks};
  for(const patch of [{loading:true},{stale:true},{confirmClose:true},{version:undefined}])expect(renderToStaticMarkup(<DimensionReferenceWorkspaceView {...base} {...patch}/>)).not.toContain('data-nominal-pose-reference');
  const ready=renderToStaticMarkup(<DimensionReferenceWorkspaceView {...base}/>);expect(ready).toContain('data-nominal-pose-reference');expect(ready).toContain('参考図・0件');expect(ready).not.toContain('data-reference-result=');expect(JSON.stringify(doc)).toBe(raw);
 });
});
