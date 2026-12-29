import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {HIBIKI_FULL_NATIVE_PDF_FLAG_V2,HIBIKI_FULL_NATIVE_PDF_OTHER_FLAGS_V2,resolveHibikiFullNativePdfBuildV2,transformHibikiFullNativePdfAppV2,transformHibikiFullNativePdfPanelV2,HIBIKI_FULL_NATIVE_PDF_APP_SHA_V2,HIBIKI_FULL_NATIVE_PDF_PANEL_SHA_V2,HIBIKI_FULL_NATIVE_PDF_APP_EDITS_V2,HIBIKI_FULL_NATIVE_PDF_PANEL_EDITS_V2} from './hibikiFullNativePdfPrivateBuildV2';
import {HIBIKI_NATIVE_CONTINUATION_PDF_FLAG_V1,transformHibikiNativeContinuationPdfAppV1,transformHibikiNativeContinuationPdfPanelV1} from './hibikiNativeContinuationPdfPrivateBuildV1';
import {HIBIKI_LINKED_PRIMARY_PRIVATE_FLAG_V4} from './hibikiLinkedPrimaryPrivateAppTransformV4';
const h=(s:string)=>createHash('sha256').update(s).digest('hex');
describe('private explicit full native PDF V2 modifier only',()=>{
 it('requires exact V4 plus continuation V1, rejects all other pilot flags',()=>{
  const k=HIBIKI_FULL_NATIVE_PDF_FLAG_V2,v=HIBIKI_LINKED_PRIMARY_PRIVATE_FLAG_V4,n=HIBIKI_NATIVE_CONTINUATION_PDF_FLAG_V1;
  expect(resolveHibikiFullNativePdfBuildV2({[v]:'1',[n]:'1'})).toBe(false);
  for(const e of [{[k]:'1'},{[k]:'1',[v]:'1'},{[k]:'1',[n]:'1'}])expect(()=>resolveHibikiFullNativePdfBuildV2(e)).toThrow('requires HIBIKI V4 and native continuation V1');
  expect(resolveHibikiFullNativePdfBuildV2({[k]:'1',[v]:'1',[n]:'1'})).toBe(true);
  for(const other of HIBIKI_FULL_NATIVE_PDF_OTHER_FLAGS_V2)expect(()=>resolveHibikiFullNativePdfBuildV2({[k]:'1',[v]:'1',[n]:'1',[other]:'1'})).toThrow('cannot combine');
 });
 it('new private graph only; inverse exact to prior V1 App and Panel',()=>{
  for(const [path,v1,next,edits,pin]of [['src/App.tsx',transformHibikiNativeContinuationPdfAppV1,transformHibikiFullNativePdfAppV2,HIBIKI_FULL_NATIVE_PDF_APP_EDITS_V2,HIBIKI_FULL_NATIVE_PDF_APP_SHA_V2],['src/components/ExportPanel.tsx',transformHibikiNativeContinuationPdfPanelV1,transformHibikiFullNativePdfPanelV2,HIBIKI_FULL_NATIVE_PDF_PANEL_EDITS_V2,HIBIKI_FULL_NATIVE_PDF_PANEL_SHA_V2]]as const){
   const source=readFileSync(path,'utf8'),old=v1(source,h(source)),out=next(source,h(source));expect(h(out)).toBe(pin);let inverse=out;for(const e of [...edits].reverse())inverse=inverse.split(e.after).join(e.before);expect(inverse).toBe(old);expect(out).toContain('HibikiFullNativePdf');expect(out).not.toContain('useHibikiNativeContinuationPdfAppActionV1');
  }
 });
});
