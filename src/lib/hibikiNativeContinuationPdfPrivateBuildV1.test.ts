import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolveHibikiNativeContinuationPdfBuildV1,HIBIKI_NATIVE_CONTINUATION_PDF_FLAG_V1,transformHibikiNativeContinuationPdfAppV1,transformHibikiNativeContinuationPdfPanelV1,HIBIKI_NATIVE_PDF_APP_SHA_V1,HIBIKI_NATIVE_PDF_PANEL_SHA_V1,HIBIKI_NATIVE_PDF_APP_EDITS_V1,HIBIKI_NATIVE_PDF_PANEL_EDITS_V1} from './hibikiNativeContinuationPdfPrivateBuildV1';
import {HIBIKI_LINKED_PRIMARY_PRIVATE_FLAG_V4,HIBIKI_LINKED_PRIMARY_PRIVATE_OTHER_FLAGS_V4,transformHibikiLinkedPrimaryPrivateAppV4,transformHibikiLinkedPrimaryPrivatePanelV4} from './hibikiLinkedPrimaryPrivateAppTransformV4';
import {ARCHIVE_GENERATED_PRIVATE_FLAG_V2} from './archiveGeneratedPrivateBuildTransformV2';
const h=(s:string)=>createHash('sha256').update(s).digest('hex');
describe('V4-required native continuation modifier only',()=>{
 it('requires exact paired V4 and rejects all unrelated pilots',()=>{
  const k=HIBIKI_NATIVE_CONTINUATION_PDF_FLAG_V1,v=HIBIKI_LINKED_PRIMARY_PRIVATE_FLAG_V4;
  expect(resolveHibikiNativeContinuationPdfBuildV1({[v]:'1'})).toBe(false);expect(()=>resolveHibikiNativeContinuationPdfBuildV1({[k]:'1'})).toThrow('requires HIBIKI V4');expect(resolveHibikiNativeContinuationPdfBuildV1({[v]:'1',[k]:'1'})).toBe(true);
  for(const other of [...HIBIKI_LINKED_PRIMARY_PRIVATE_OTHER_FLAGS_V4,ARCHIVE_GENERATED_PRIVATE_FLAG_V2])expect(()=>resolveHibikiNativeContinuationPdfBuildV1({[v]:'1',[k]:'1',[other]:'1'})).toThrow('cannot be combined');
 });
 it('exact modifier App/Panel inverse to untouched V4 with same shared lease',()=>{
  for(const [path,v4,next,edits,pin]of [['src/App.tsx',transformHibikiLinkedPrimaryPrivateAppV4,transformHibikiNativeContinuationPdfAppV1,HIBIKI_NATIVE_PDF_APP_EDITS_V1,HIBIKI_NATIVE_PDF_APP_SHA_V1],['src/components/ExportPanel.tsx',transformHibikiLinkedPrimaryPrivatePanelV4,transformHibikiNativeContinuationPdfPanelV1,HIBIKI_NATIVE_PDF_PANEL_EDITS_V1,HIBIKI_NATIVE_PDF_PANEL_SHA_V1]]as const){
   const s=readFileSync(path,'utf8'),old=v4(s,h(s)),out=next(s,h(s));expect(h(out)).toBe(pin);let inverse=out;for(const e of [...edits].reverse())inverse=inverse.split(e.after).join(e.before);expect(inverse).toBe(old);expect(out).toContain('HibikiNativeContinuationPdf');expect(out).not.toContain('useHibikiLinkedPrimaryReferenceAppActionV4');
  }
 });
});
