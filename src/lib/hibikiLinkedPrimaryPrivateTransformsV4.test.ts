import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolveHibikiLinkedPrimaryPrivateBuildV4,HIBIKI_LINKED_PRIMARY_PRIVATE_FLAG_V4,HIBIKI_LINKED_PRIMARY_PRIVATE_OTHER_FLAGS_V4,transformHibikiLinkedPrimaryPrivateAppV4,transformHibikiLinkedPrimaryPrivatePanelV4,HIBIKI_LINKED_APP_EDITS_V4,HIBIKI_LINKED_PANEL_EDITS_V4,HIBIKI_LINKED_APP_TRANSFORMED_SHA_V4,HIBIKI_LINKED_PANEL_TRANSFORMED_SHA_V4} from './hibikiLinkedPrimaryPrivateAppTransformV4';
import {transformHibikiLinkedPrimaryPrivateAppV3,transformHibikiLinkedPrimaryPrivatePanelV3,HIBIKI_LINKED_APP_TRANSFORMED_SHA_V3,HIBIKI_LINKED_PANEL_TRANSFORMED_SHA_V3} from './hibikiLinkedPrimaryPrivateAppTransformV3';
const h=(s:string)=>createHash('sha256').update(s).digest('hex');
describe('private corrected V4 exact extension, historical V3 separate',()=>{
 it('exact V4 flag with 12 mutually exclusive existing flags',()=>{
  const k=HIBIKI_LINKED_PRIMARY_PRIVATE_FLAG_V4;
  for(const v of [undefined,'','0','true','01'])expect(resolveHibikiLinkedPrimaryPrivateBuildV4({[k]:v})).toBe(false);
  expect(resolveHibikiLinkedPrimaryPrivateBuildV4({[k]:'1'})).toBe(true);expect(HIBIKI_LINKED_PRIMARY_PRIVATE_OTHER_FLAGS_V4).toHaveLength(12);
  expect(()=>resolveHibikiLinkedPrimaryPrivateBuildV4({[k]:'1',VITE_FLOOR_POINT_PLACEMENT_PILOT:'1',VITE_FLOOR_POINT_EXTENDED_PRESETS_V2:'1'})).toThrow('cannot be combined');
  for(const other of HIBIKI_LINKED_PRIMARY_PRIVATE_OTHER_FLAGS_V4){expect(resolveHibikiLinkedPrimaryPrivateBuildV4({[other]:'1'})).toBe(false);expect(()=>resolveHibikiLinkedPrimaryPrivateBuildV4({[k]:'1',[other]:'1'})).toThrow('cannot be combined');}
 });
 it('App and panel V4 exact inverse to unchanged V3 private graph; both actions share existing lease',()=>{
  const files=[['src/App.tsx',transformHibikiLinkedPrimaryPrivateAppV3,transformHibikiLinkedPrimaryPrivateAppV4,HIBIKI_LINKED_APP_EDITS_V4,HIBIKI_LINKED_APP_TRANSFORMED_SHA_V3,HIBIKI_LINKED_APP_TRANSFORMED_SHA_V4],['src/components/ExportPanel.tsx',transformHibikiLinkedPrimaryPrivatePanelV3,transformHibikiLinkedPrimaryPrivatePanelV4,HIBIKI_LINKED_PANEL_EDITS_V4,HIBIKI_LINKED_PANEL_TRANSFORMED_SHA_V3,HIBIKI_LINKED_PANEL_TRANSFORMED_SHA_V4]]as const;
  const out=[];
  for(const [path,v3,v4,edits,oldPin,newPin]of files){const src=readFileSync(path,'utf8'),prior=v3(src,h(src)),next=v4(src,h(src));expect(h(prior)).toBe(oldPin);expect(h(next)).toBe(newPin);let inverse=next;for(const e of [...edits].reverse())inverse=inverse.split(e.after).join(e.before);expect(inverse).toBe(prior);expect(()=>v4(src+'\n',h(src+'\n'))).toThrow('source differs');out.push(next);}
  expect(out[0]).toContain('useHibikiContinuationDrawingReferenceAppActionV2');expect(out[0]).toContain('useHibikiLinkedPrimaryReferenceAppActionV4');expect(out[1]).toContain('hibikiContinuationBusyRef.current=true');expect(out[1]).toContain('HibikiLinkedPrimaryReferenceExportControlV4');expect(out[1]).not.toContain('HibikiLinkedPrimaryReferenceExportControlV3');
 });
});
